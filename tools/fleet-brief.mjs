// Aggregate-only projection. Never interpolate imported prose, identifiers or paths.
const modes = new Map([
  ['daily', ['Ostatnie 24 godziny', 'Last 24 hours', 1]],
  ['weekly', ['Ostatnie 7 dni', 'Last 7 days', 7]],
  ['monthly', ['Ostatnie 30 dni', 'Last 30 days', 30]],
  ['executive', ['Podsumowanie dla zarządu', 'Executive summary']],
  ['technical', ['Raport techniczny', 'Technical report']],
  ['backup', ['Kopie zapasowe', 'Backup health']],
  ['events', ['Zdarzenia', 'Security events']],
  ['comparison', ['Porównanie tygodni', 'Week over week', 7]]
]);
const sources = new Map([
  ['wazuh', 'Wazuh'], ['restic', 'Restic'], ['clamav', 'ClamAV'],
  ['adguard', 'AdGuard Home'], ['updates', 'Updates']
]);
const day = 86400000;
const count = (rows, predicate) => rows.filter(predicate).length;

export function brief(data, lang = 'pl', mode = 'executive', now = Date.now()) {
  if (!modes.has(mode) || !['pl', 'en'].includes(lang)) throw new Error('Invalid report options');
  const t = (pl, en) => lang === 'pl' ? pl : en;
  const [pl, en, days] = modes.get(mode);
  const scope = new Set(data.assets.map(a => a.id));
  const selected = mode === 'backup' ? 'restic' : mode === 'events' ? 'wazuh' : null;
  const rows = data.records.filter(r => scope.has(r.asset) && sources.has(r.source)
    && (!selected || selected === r.source));
  const stamp = r => typeof r.at === 'string' ? Date.parse(r.at) : NaN;
  const dated = rows.filter(r => stamp(r) <= now);
  const start = days ? now - days * day : -Infinity;
  const current = dated.filter(r => stamp(r) > start);
  const previous = days ? dated.filter(r => stamp(r) > start - days * day && stamp(r) <= start) : [];
  const lines = [
    '# AI Evolution Polska · ' + (data.demo ? 'DEMO · ' : '') + t(pl, en),
    '', (days ? new Date(start).toISOString() + ' → ' : t('Do ', 'Through ')) + new Date(now).toISOString(),
    '', t('Zasoby w zakresie', 'Assets in scope') + ': ' + scope.size,
    '', t('Zasoby z danymi w okresie', 'Assets with evidence in period') + ': ' + new Set(current.map(r => r.asset)).size,
    '', t('Pominięte rekordy bez poprawnej daty lub z przyszłości', 'Undated, invalid or future records omitted') + ': ' + (rows.length - dated.length),
    '', '## ' + t('Dowody historyczne', 'Historical evidence'), ''
  ];
  for (const [key, name] of sources) {
    if (selected && key !== selected) continue;
    const matches = r => r.source === key;
    const group = current.filter(matches);
    const latest = group.reduce((v, r) => Math.max(v, stamp(r)), -Infinity);
    lines.push('- ' + name + ' · ' + t('rekordy', 'records') + ': ' +
      (days ? count(previous, matches) + ' → ' : '') + group.length +
      (group.length ? ' · ' + new Date(latest).toISOString() : ''));
  }
  if (days) lines.push('', t('Poprzedni okres → bieżący. Liczba wpisów zależy od importów.',
    'Previous period → current. Counts depend on imports.'));
  if (!selected && !days) {
    const scores = data.scores.filter(s => scope.has(s.asset));
    lines.push('', '## ' + t('Bieżące średnie dla ocenionych zasobów', 'Current averages across assessed assets'), '');
    for (const [key, label] of [['score', t('Ocena', 'Posture')], ['coverage', t('Pokrycie', 'Coverage')], ['freshness', t('Aktualność', 'Freshness')]]) {
      const values = scores.map(s => s[key]).filter(n => Number.isInteger(n) && n >= 0 && n <= 100);
      const value = values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) + '%' : t('brak danych', 'unknown');
      lines.push('- ' + label + ': ' + value + ' (' + values.length + '/' + scope.size + ')');
    }
    if (mode === 'technical') {
      for (const name of ['events', 'malware', 'backup', 'updates']) {
        const status = s => s.checks?.find(c => c.name === name)?.status;
        const totals = ['pass', 'fail', 'stale'].map(k => count(scores, s => status(s) === k));
        totals.push(scope.size - totals.reduce((a, b) => a + b, 0));
        lines.push('- ' + name + t(' (OK / problem / stare / brak): ', ' (pass / fail / stale / unknown): ') + totals.join(' / '));
      }
    }
  }
  lines.push('', '## ' + t('Lista weryfikacyjna', 'Verification checklist'), '');
  const item = (name, n, action) => lines.push('- [ ] ' + name + ' · ' + n + ' · ' + action);
  if (!selected || selected === 'wazuh') {
    const open = r => r.source === 'wazuh' && !['resolved', 'false-positive'].includes(r.status);
    item('Wazuh', count(current, open), t('Otwarte zdarzenia. Zweryfikuj priorytet i udokumentuj decyzję.', 'Open events. Review severity and document disposition.'));
    lines.push('  - ' + t('W tym wysokie i krytyczne', 'Of which high or critical') + ': ' +
      count(current, r => open(r) && ['high', 'critical'].includes(r.severity)));
  }
  if (!selected || selected === 'restic') {
    const backups = current.filter(r => r.source === 'restic');
    item('Restic', count(backups, r => r.status === 'failed'),
      t('Nieudane kopie. Sprawdź logi i wynik próbnego odtworzenia.', 'Failed backups. Check logs and restore test evidence.'));
    lines.push('  - ' + t('Ukończone / niepełne', 'Completed / incomplete') + ': ' +
      count(backups, r => r.status === 'completed') + ' / ' + count(backups, r => r.status === 'incomplete'));
    lines.push('  - ' + t('Integralność i odtwarzanie pozostają niepotwierdzone.', 'Integrity and recovery remain unverified.'));
  }
  if (!selected) {
    item('ClamAV', count(current, r => r.source === 'clamav' && r.detections > 0),
      t('Skany z wykryciami. Zweryfikuj wyniki w źródle.', 'Scans with detections. Verify results at the source.'));
    const dns = current.filter(r => r.source === 'adguard' && Number.isSafeInteger(r.blocked));
    if (dns.length) item('AdGuard Home', dns.reduce((n, r) => Math.max(n, r.blocked), 0),
      t('Maksimum blokad w jednym raporcie. Sprawdź okresy pomiaru.', 'Peak blocks in one report. Check measurement windows.'));
  }
  lines.push('', t('Raport lokalny bez AI. Brak wpisów nie potwierdza bezpieczeństwa. Dane historyczne nie opisują ochrony na żywo.',
    'Local report without AI. Zero records do not establish safety. Historical evidence does not indicate live protection.'), '');
  return lines.join('\n');
}
