const BASE = 'http://localhost:5000/api/v1';
const login = await fetch(BASE + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'learner1a@tetravate.local', password: 'Learner@2026' }) }).then(r => r.json());
const h = { Authorization: 'Bearer ' + login.data.token };
async function get(path) { const r = await fetch(BASE + path, { headers: h }); const j = await r.json(); return [r.status, j]; }
for (const p of ['/learner/experience/notes', '/learner/experience/bookmarks', '/learner/experience/planner/sessions', '/learner/experience/flashcards', '/learner/experience/flashcards/f1000000-0000-0000-0000-000000000001']) {
 const [status, body] = await get(p); const d = body.data;
 console.log(p, status, JSON.stringify({ note: d?.notes?.length, bookmark: d?.bookmarks?.length, sessions: d?.sessions?.length, decks: d?.decks?.length, cards: d?.cards?.length, title: d?.title, error: body.error }));
}