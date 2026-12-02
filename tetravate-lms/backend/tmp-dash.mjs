process.env.DEMO_DB_MODE='2';
const { learnerModel } = await import('./models/learnerModel.js');
await learnerModel.syncInstructorLessons('10000000-0000-0000-0000-000000000004','11111111-1111-1111-1111-111111111111');
console.log('lesson mirror ok');
const courses = await learnerModel.listCourses('10000000-0000-0000-0000-000000000004','11111111-1111-1111-1111-111111111111');
console.log('courses', courses.length);