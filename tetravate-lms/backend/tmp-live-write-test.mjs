const BASE = 'http://localhost:5000/api/v1';
const login = await fetch(BASE + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'learner1a@tetravate.local', password: 'Learner@2026' }) }).then(r => r.json());
const token = login.data.token;
const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
const results = [];
async function call(method, path, body) {
 const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) throw new Error(path + ' -> ' + res.status + ' ' + (data.message || JSON.stringify(data)));
 return data.data;
}
function ok(name, detail) { results.push('PASS ' + name + (detail ? ' :: ' + detail : '')); }
const created = {};
try {
 const courseId = 'c1000000-0000-0000-0000-000000000001';
 const oldThreads = await call('GET', '/learner/experience/discussions?courseId=' + courseId);
 for (const old of oldThreads || []) { if (old.title === 'Live verification thread') await call('DELETE', '/learner/experience/discussions/' + old.id); }
 const lessonId = 'l1000000-0000-0000-0000-000000000001';
 const note = await call('POST', '/learner/experience/notes', { title: 'Live test note', content: 'Created by the live verification run.', courseId, tags: ['test'] });
 created.note = note.id; ok('note create', note.id);
 const note2 = await call('PATCH', '/learner/experience/notes/' + note.id, { title: 'Live test note updated' });
 if (note2.title !== 'Live test note updated') throw new Error('note update title mismatch'); ok('note update');
 const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
 const session = await call('POST', '/learner/experience/planner/sessions', { title: 'Live verification session', objective: 'Smoke test', studyDate: tomorrow, startTime: '07:15', endTime: '07:35', courseId, reminderMinutes: 15 });
 created.session = session.session.id; ok('planner create', created.session);
 await call('POST', '/learner/experience/planner/sessions/' + created.session + '/complete'); ok('planner complete');
 const bookmark = await call('POST', '/learner/experience/bookmarks', { bookmarkType: 'COURSE', courseId, note: 'live test' });
 created.bookmark = bookmark.id; ok('bookmark create');
 const video = await call('POST', '/learner/experience/lessons/' + lessonId + '/video-bookmarks', { timestampSeconds: 12, label: 'Live test mark' });
 created.video = video.id; ok('video bookmark create');
 await call('DELETE', '/learner/experience/lessons/' + lessonId + '/video-bookmarks/' + video.id); created.video = null; ok('video bookmark delete');
 const flash = await call('GET', '/learner/experience/flashcards');
 if (!flash.decks.length) throw new Error('expected a seeded flashcard deck');
 const queue = await call('GET', '/learner/experience/flashcards/' + flash.decks[0].id + '/queue');
 if (!queue.cards.length) throw new Error('expected due flashcard cards');
 await call('POST', '/learner/experience/flashcards/cards/' + queue.cards[0].id + '/review', { rating: 'GOOD' }); ok('flashcard review', flash.decks.length + ' deck(s)');
 const practice = await call('POST', '/learner/experience/practice/sessions', { mode: 'QUICK', courseId, questionCount: 5 });
 const practiceState = await call('GET', '/learner/experience/practice/sessions/' + practice.id);
 for (const question of practiceState.questions.slice(0, 5)) { await call('POST', '/learner/experience/practice/sessions/' + practice.id + '/answer', { questionId: question.id, selectedOptionIndex: 0 }); }
 const completed = await call('POST', '/learner/experience/practice/sessions/' + practice.id + '/complete'); ok('practice run', completed.session.questionCount + ' questions, score ' + completed.session.score);
 const thread = await call('POST', '/learner/experience/discussions', { courseId, title: 'Live verification thread', body: 'Checking that posting works end to end.' });
 created.thread = thread.thread.id; ok('discussion create', created.thread);
 const reply = await call('POST', '/learner/experience/discussions/' + created.thread + '/replies', { body: 'Reply from the live verification run.' }); ok('discussion reply', reply.id);
 const feedback = await call('POST', '/learner/experience/feedback', { courseId, courseRating: 5, experienceRating: 4, contentRating: 4, instructorRating: 5, comments: 'Live verification feedback.' }); ok('feedback submit', feedback.id);
 const saved = await call('PUT', '/learner/experience/accessibility', { fontScale: 105, reducedMotion: true });
 if (saved.fontScale !== 105) throw new Error('accessibility save mismatch'); ok('accessibility save');
 await call('PUT', '/learner/experience/accessibility', { fontScale: 100, reducedMotion: false });
 const payload = Buffer.from('TETRAVATE live document test').toString('base64');
 const doc = await call('POST', '/learner/experience/documents', { title: 'Live test document', fileName: 'live-test.txt', mimeType: 'text/plain', data: 'data:text/plain;base64,' + payload, category: 'Test' });
 created.document = doc.id; ok('document upload', doc.id);
 const dl = await fetch(BASE + '/learner/experience/documents/' + doc.id + '/download', { headers: { Authorization: 'Bearer ' + token } });
 if (!dl.ok || (await dl.arrayBuffer()).byteLength === 0) throw new Error('document download failed'); ok('document download');
 const search = await call('GET', '/learner/experience/search?q=tenant'); ok('global search', (search.results || []).length + ' results');
} catch (error) {
 results.push('FAIL ' + error.message);
} finally {
 for (const [key, path] of [['note', '/learner/experience/notes/'], ['session', '/learner/experience/planner/sessions/'], ['bookmark', '/learner/experience/bookmarks/'], ['thread', '/learner/experience/discussions/'], ['document', '/learner/experience/documents/']]) {
  if (!created[key]) continue;
  try { await call('DELETE', path + created[key]); results.push('CLEAN ' + key); } catch (error) { results.push('CLEAN FAIL ' + key + ' :: ' + error.message); }
 }
 if (created.video) { try { await call('DELETE', '/learner/experience/lessons/l1000000-0000-0000-0000-000000000001/video-bookmarks/' + created.video); } catch {} }
 console.log(results.join('\n'));
}