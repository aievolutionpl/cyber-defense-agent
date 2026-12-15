import { createHash } from 'node:crypto';

// Accept text already obtained through the caller's consent boundary. Never open paths.
export const MAX_REPORT_BYTES = 1024 * 1024;
const limit = 2048;
function requireValid(ok) {
  if (!ok) throw new Error('Invalid evidence');
}
function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function count(value) {
  requireValid(Number.isSafeInteger(value) && value >= 0);
  return value;
}
function optional(value) {
  return value === undefined ? null : count(value);
}
function digest(value) {
  return createHash('sha256').update(value).digest('hex');
}
function time(value) {
  requireValid(typeof value === 'string' &&
    /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,9})?(?:Z|[+-](?:[01]\d|2[0-3]):?[0-5]\d)$/.test(value));
  const date = value.slice(0, 10);
  requireValid(new Date(date).toISOString().slice(0, 10) === date);
  const instant = Date.parse(value);
  requireValid(instant <= Date.now());
  return new Date(instant).toISOString();
}
function decode(text) {
  try { return JSON.parse(text); } catch {
    const lines = text.split(/\r?\n/, limit + 1);
    requireValid(lines.length > 1 && lines.length <= limit);
    return lines.map(line => JSON.parse(line));
  }
}
function wazuh(rows) {
  const seen = new Map();
  for (const row of rows) {
    const alert = Object.hasOwn(row, '_source') ? row._source : row;
    requireValid(object(alert) && object(alert.rule));
    const at = time(alert.timestamp);
    const level = count(alert.rule.level);
    const rule = alert.rule.id;
    requireValid(level <= 16 && typeof rule === 'string' && /^\d{1,10}$/.test(rule));
    requireValid(typeof alert.id === 'string' && /^[\w.:-]{1,128}$/.test(alert.id));
    const manager = alert.manager?.name ?? '';
    requireValid(typeof manager === 'string' && manager.length <= 256);
    const id = digest(JSON.stringify([manager, alert.id, at]));
    const severity = level >= 15 ? 'critical' : level >= 12 ? 'high' : level >= 7 ? 'medium' : 'low';
    const prev = seen.get(id);
    requireValid(!prev || (prev.rule === rule && prev.level === level));
    seen.set(id, { source: 'wazuh', at, id, rule, level, severity });
  }
  return [...seen.values()];
}
function clamav(text, at) {
  requireValid(typeof text === 'string');
  const sections = text.split(/^-+ SCAN SUMMARY -+\r?$/m);
  requireValid(sections.length === 2);
  const lines = sections[1].split(/\r?\n/).map(line => line.trim());
  requireValid(lines.length <= 100);
  function field(label, fallback) {
    const matches = lines.filter(line => line.startsWith(label + ':'));
    if (!matches.length && fallback !== undefined) return fallback;
    requireValid(matches.length === 1);
    const value = matches[0].slice(label.length + 1).trim();
    requireValid(/^\d+$/.test(value));
    return count(Number(value));
  }
  const files = field('Scanned files');
  const detections = field('Infected files');
  const errors = field('Total errors', 0);
  requireValid(detections <= files);
  // Native clamscan times have no offset. Only the envelope supplies a trusted zone.
  const ends = lines.filter(line => line.startsWith('End Date:'));
  const match = /^End Date: +(\d{4}([:-])\d\d\2\d\d) (?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.exec(ends[0]);
  const day = match?.[1].replaceAll(':', '-');
  const completed = errors === 0 && ends.length === 1 && Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day;
  return [{ source: 'clamav', at, files, detections, errors, completed, databaseVersion: field('Database version', null) }];
}
function restic(rows, at) {
  // One invocation per import. A summary can follow a partial read failure.
  let summary;
  let failed = false;
  for (const row of rows) {
    switch (row.message_type) {
      case 'status': case 'verbose_status':
        if (optional(row.error_count) > 0) failed = true;
        break;
      case 'error': case 'exit_error': failed = true; break;
      case 'summary':
        requireValid(!summary && !Object.hasOwn(row, 'num_errors'));
        summary = row;
        break;
      default: throw new Error('Unknown backup message');
    }
  }
  requireValid(summary || failed);
  const files = summary ? count(summary.total_files_processed) : null;
  const raw = summary?.snapshot_id;
  requireValid(raw === undefined || (typeof raw === 'string' && /^[a-f0-9]{8,64}$/i.test(raw)));
  const snapshot = raw ? digest(raw.toLowerCase()) : null;
  const end = summary?.backup_end === undefined ? at : time(summary.backup_end);
  if (summary?.backup_start !== undefined) {
    const start = time(summary.backup_start);
    requireValid(!end || start <= end);
  }
  const status = failed ? 'failed' : snapshot ? 'completed' : 'incomplete';
  return [{ source: 'restic', at: end, snapshot, files, status }];
}
function adguard(row, at) {
  const requests = count(row.num_dns_queries);
  const blocked = count(row.num_blocked_filtering);
  const phishing = optional(row.num_replaced_safebrowsing);
  const parental = optional(row.num_replaced_parental);
  requireValid([blocked, phishing, parental].every(value => value === null || value <= requests));
  return [{ source: 'adguard', at, requests, blocked, phishing, parental }];
}
export function parseReport(source, text) {
  requireValid(typeof text === 'string' && text.length <= MAX_REPORT_BYTES && Buffer.byteLength(text) <= MAX_REPORT_BYTES);
  try {
    const input = text.trim();
    requireValid(input && !input.includes('\0'));
    let body = source === 'clamav' && !input.startsWith('{') ? input : decode(input);
    let at = null;
    if (object(body) && Object.hasOwn(body, 'report') && Object.hasOwn(body, 'at')) {
      at = time(body.at);
      body = body.report;
    }
    if (source === 'clamav') return clamav(body, at);
    const rows = Array.isArray(body) ? body : [body];
    requireValid(rows.length > 0 && rows.length <= limit && rows.every(object));
    if (source === 'wazuh') return wazuh(rows);
    if (source === 'restic') return restic(rows, at);
    if (source === 'adguard' && rows.length === 1) return adguard(rows[0], at);
    throw new Error('Unsupported source');
  } catch {
    // JSON.parse may include raw evidence in its error message.
    throw new Error('Invalid or unsupported evidence');
  }
}
