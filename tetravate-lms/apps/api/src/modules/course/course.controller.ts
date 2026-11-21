import { Request, Response } from 'express';
import { sendResponse } from '../../utils/response';

// Seed demo courses for initial development verification
const demoCourses = [
  {
    id: 'course-001',
    title: 'Introduction to Full Stack Architecture',
    description: 'Learn modern monorepo patterns with React, Node.js, and TypeScript.',
    instructor: 'Tetravate Engineering',
    category: 'Software Engineering',
    duration: '4 Weeks',
    level: 'Intermediate',
    status: 'PUBLISHED',
  },
  {
    id: 'course-002',
    title: 'Multi-Tenant Systems & Data Isolation',
    description: 'Architecting secure multi-tenant SaaS platforms with organization partitioning.',
    instructor: 'System Architecture Team',
    category: 'Cloud & Systems',
    duration: '6 Weeks',
    level: 'Advanced',
    status: 'PUBLISHED',
  },
  {
    id: 'course-003',
    title: 'Modern Learning Experience Design',
    description: 'Pedagogical design principles for digital corporate training platforms.',
    instructor: 'LMS UX Specialist',
    category: 'Instructional Design',
    duration: '3 Weeks',
    level: 'Beginner',
    status: 'DRAFT',
  },
];

export const courseController = {
  list: async (_req: Request, res: Response) => {
    return sendResponse({
      res,
      statusCode: 200,
      message: 'Courses retrieved successfully',
      data: {
        courses: demoCourses,
        total: demoCourses.length,
      },
    });
  },

  getById: async (req: Request, res: Response) => {
    const { id } = req.params;
    const course = demoCourses.find((c) => c.id === id);

    if (!course) {
      return sendResponse({
        res,
        statusCode: 404,
        message: `Course with id ${id} not found`,
        error: {
          code: 'COURSE_NOT_FOUND',
        },
      });
    }

    return sendResponse({
      res,
      statusCode: 200,
      message: 'Course found',
      data: course,
    });
  },
};
