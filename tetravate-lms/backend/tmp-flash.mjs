const BASE = 'http://localhost:5000/api/v1';
const login = await fetch(BASE + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'learner1a@tetravate.local', password: 'Learner@2026' }) }).then(r => r.json());
console.log('user', login.data.user.id, login.data.user.organizationId);
const res = await fetch(BASE + '/learner/experience/flashcards', { headers: { Authorization: 'Bearer ' + login.data.token } });
console.log('status', res.status);
console.log(JSON.stringify(await res.json()));