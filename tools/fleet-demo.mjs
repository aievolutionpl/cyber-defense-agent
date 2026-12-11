// Construct a new, independent fixture on every launch. No store or reader.
export function demo(now = Date.now()) {
  if (!Number.isSafeInteger(now)) throw new TypeError('Expected epoch milliseconds');
  const assets = [];
  const records = [];
  function register(category, names, os = '') {
    return names.map((name, i) => {
      const id = 'demo-' + category + '-' + (i + 1);
      assets.push({ id, name: 'DEMO · ' + name, category, os, project: 'Juniper Studio', notes: 'Synthetic / Symulacja' });
      return id;
    });
  }
  const hosts = [
    ...register('desktop', Array.from({ length: 9 }, (_, i) => 'Design ' + (i + 1)), 'Windows 11'),
    ...register('laptop', Array.from({ length: 6 }, (_, i) => 'Sales ' + (i + 1)), 'macOS'),
    ...register('server', ['Files', 'Build', 'DNS'], 'Ubuntu LTS')
  ];
  register('website', ['juniper.example', 'shop.juniper.example']);
  register('project', ['Booking', 'Catalog', 'Checkout', 'Invoicing']);
  const [primary, archive] = register('backup', ['Studio NAS', 'Remote archive']);
  register('agent', ['Brief assistant', 'Content editor', 'Support assistant']);

  function add(age, asset, source, facts) {
    const at = new Date(now - age * 86400000).toISOString();
    const ref = ['demo', source, asset, at].join('/');
    records.push({ asset, source, at, ref, ...facts });
  }
  for (let age = 29; age >= 0; age--) {
    const day = 29 - age;
    add(age, hosts[17], 'adguard', {
      requests: 16400 + (day * 711) % 7200, blocked: 740 + (day * 81) % 260,
      phishing: day % 7, parental: null
    });
    // Missing archive evidence is intentional. No restore or integrity assertion.
    for (const asset of [primary, archive]) {
      if (asset === archive && age < 11) continue;
      const failed = (asset === primary && age === 18) || (asset === archive && age === 11);
      add(age, asset, 'restic', {
        status: failed ? 'failed' : 'completed', files: failed ? null : 42000 + day * 47,
        snapshot: failed ? null : asset + '-' + day
      });
    }
    if (![29, 21, 14, 7, 0].includes(age)) continue;
    hosts.forEach((asset, i) => {
      add(age, asset, 'updates', { status: i < 1 + Math.floor(age / 3) ? 'fail' : 'pass' });
      add(age, asset, 'clamav', {
        files: 18800 + i * 472 + day * 11, detections: Number(i === 2 && age === 21),
        errors: 0, completed: true, databaseVersion: 27000 + day
      });
    });
  }
  for (const [age, index, level, severity, status, notes] of [
    [21, 2, 12, 'high', 'resolved', 'Review complete. Follow-up scan recorded.'],
    [16, 15, 5, 'medium', 'false-positive', 'Scheduled maintenance confirmed.'],
    [5, 8, 4, 'low', 'acknowledged', 'Review assigned.'],
    [2, 11, 8, 'medium', 'review', 'Awaiting operator confirmation.'],
    [0, 0, 12, 'high', 'new', 'Pending software update.']
  ]) {
    add(age, hosts[index], 'wazuh', { id: 'demo-event-' + age, rule: String(100100 + index), level, severity, status, notes });
  }
  records.sort((a, b) => b.at.localeCompare(a.at));
  return { demo: true, assets, records };
}
