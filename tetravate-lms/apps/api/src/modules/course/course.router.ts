import { Router } from 'express';
import { courseController } from './course.controller';

const router = Router();

router.get('/', courseController.list);
router.get('/:id', courseController.getById);

export default router;
