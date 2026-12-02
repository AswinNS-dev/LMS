const BASE='http://localhost:5000/api/v1';
const l=await fetch(BASE+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'learner1a@tetravate.local',password:'Learner@2026'})}).then(r=>r.json());
const r=await fetch(BASE+'/learner/courses',{headers:{Authorization:'Bearer '+l.data.token}});
const j=await r.json(); console.log(JSON.stringify(j).slice(0,500));
console.log('data keys', Object.keys(j.data||{}));