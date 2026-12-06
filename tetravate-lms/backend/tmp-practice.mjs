const BASE = 'http://localhost:5000/api/v1';
const l = await fetch(BASE + '/auth/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({email:'learner1a@tetravate.local',password:'Learner@2026'}) }).then(r=>r.json());
const h = {Authorization:'Bearer '+l.data.token};
for (const p of ['/learner/experience/practice/overview','/learner/experience/ai/practice-sets']) {
 const r = await fetch(BASE+p,{headers:h}); const j = await r.json(); console.log(p,r.status,JSON.stringify(j).slice(0,900));
}