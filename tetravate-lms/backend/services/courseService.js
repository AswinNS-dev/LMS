import { courseModel } from '../models/courseModel.js';
import { logger } from '../utils/logger.js';

// Fallback demo courses when unauthenticated or before PostgreSQL is initialized
const demoCourses = [
  {
    id: 'course-001',
    title: 'Introduction to Full Stack Architecture',
    description: 'Learn modern client-server patterns with React, Node.js, Express, and PostgreSQL.',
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

export const courseService = {
  async listCourses(organizationId) {
    if (!organizationId) {
      return demoCourses;
    }

    try {
      const courses = await courseModel.findAllByOrganization(organizationId);
      return courses;
    } catch (err) {
      logger.warn('Database unavailable for courses query, returning demo data:', err.message);
      return demoCourses;
    }
  },

  async getCourseById(id, organizationId) {
    if (!organizationId) {
      return demoCourses.find((c) => c.id === id) || null;
    }

    try {
      return await courseModel.findByIdAndOrganization(id, organizationId);
    } catch (err) {
      logger.warn('Database unavailable for course lookup:', err.message);
      return demoCourses.find((c) => c.id === id) || null;
    }
  },

  async createCourse({ title, description, category, duration, level, status, organizationId, instructorId }) {
    return courseModel.create({
      title,
      description,
      category,
      duration,
      level,
      status,
      organizationId,
      instructorId,
    });
  },

  async updateCourseStatus(id, organizationId, status) {
    return courseModel.updateStatus(id, organizationId, status);
  },

  async deleteCourse(id, organizationId) {
    return courseModel.remove(id, organizationId);
  },
};
