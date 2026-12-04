const status = await (await fetch('https://status.supabase.com/api/v2/status.json')).json();
console.log('status:', status.status.description);
const inc = await (await fetch('https://status.supabase.com/api/v2/incidents/unresolved.json')).json();
console.log('unresolved incidents:', inc.incidents.length, inc.incidents.map((i) => i.name).join(' | '));
const comps = await (await fetch('https://status.supabase.com/api/v2/components.json')).json();
const db = (comps.components || []).filter((c) => /database|pooler|postgres/i.test(c.name + ' ' + (c.group_name || ''))).map((c) => c.name + '=' + c.status);
console.log('db components:', db.slice(0, 12).join(', '));