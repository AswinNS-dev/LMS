import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { organizationApi } from '../services/organizationApi';

const ROLE_LABEL = {
  ORG_ADMIN: 'Org Admin',
  INSTRUCTOR: 'Instructor',
  LEARNER: 'Learner',
  PLATFORM_ADMIN: 'Platform Admin',
};

const ROLE_FROM_LABEL = {
  'Org Admin': 'ORG_ADMIN',
  ORG_ADMIN: 'ORG_ADMIN',
  Instructor: 'INSTRUCTOR',
  INSTRUCTOR: 'INSTRUCTOR',
  Learner: 'LEARNER',
  LEARNER: 'LEARNER',
};

function formatEnrollmentDate(raw) {
  if (!raw) return '—';
  const iso = String(raw).split('T')[0];
  const parts = iso.split('-').map(Number);
  const dt =
    parts.length === 3 && !parts.some(Number.isNaN)
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date(raw);
  if (Number.isNaN(dt.getTime())) return String(raw);
  return dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

function resolveEnrollmentDeadline(enrolledRaw, batch, course) {
  if (batch?.endDate) {
    return formatEnrollmentDate(batch.endDate);
  }
  const baseDate = enrolledRaw ? new Date(enrolledRaw) : new Date();
  if (Number.isNaN(baseDate.getTime())) return '—';
  const weeksMatch = String(course?.duration || '').match(/(\d+)\s*week/i);
  const days = (weeksMatch ? Number(weeksMatch[1]) : 8) * 7;
  const due = new Date(baseDate);
  due.setDate(due.getDate() + days);
  return formatEnrollmentDate(due.toISOString());
}

function splitName(fullName = '') {
  const parts = fullName.trim().split(/\s+/);
  const firstName = parts[0] || 'User';
  const lastName = parts.slice(1).join(' ') || 'Member';
  return { firstName, lastName };
}

function mapUserRow(u) {
  const name = `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email;
  const status = u.isActive === false || u.status === 'INACTIVE' ? 'Inactive' : u.status === 'SUSPENDED' ? 'Suspended' : 'Active';
  return {
    id: u.id,
    name,
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    phone: u.phone || '—',
    role: ROLE_LABEL[u.role] || u.role,
    rawRole: u.role,
    dept: 'General',
    status,
    registeredAt: u.createdAt ? String(u.createdAt).split('T')[0] : '',
    lastActive: 'Active',
    coursesCount: 0,
    progressAvg: u.role === 'LEARNER' ? '0%' : '—',
  };
}

function mapCourseRow(c) {
  return {
    id: c.id,
    code: c.courseCode || `CRS-${String(c.id).slice(0, 4).toUpperCase()}`,
    title: c.title,
    description: c.description || '',
    category: c.category || 'General',
    instructor: c.instructor || 'Unassigned',
    instructorId: c.instructorId || '',
    duration: c.duration || '4 Weeks',
    level: c.level || 'Beginner',
    visibility: 'Org-Wide',
    prereq: 'None',
    enrolled: Number(c.enrolled || 0),
    completion: Number(c.completion || 0),
    status: c.status === 'PUBLISHED' ? 'Published' : c.status === 'ARCHIVED' ? 'Archived' : 'Draft',
    modulesCount: Number(c.modulesCount || 0),
  };
}

function mapBatchRow(b) {
  const statusMap = { UPCOMING: 'Upcoming', ACTIVE: 'Active', COMPLETED: 'Completed', ARCHIVED: 'Archived' };
  return {
    id: b.id,
    batchId: b.code || `B-${String(b.id).slice(0, 6).toUpperCase()}`,
    name: b.name,
    courseId: b.courseId || '',
    course: b.courseTitle || 'Unassigned Course',
    instructorId: b.instructorId || '',
    instructor: b.instructorName || 'Unassigned',
    startDate: b.startDate ? String(b.startDate).split('T')[0] : '',
    endDate: b.endDate ? String(b.endDate).split('T')[0] : '',
    maxLearners: Number(b.maxLearners || 50),
    learnersCount: Number(b.enrolledCount || 0),
    completionRate: 0,
    status: statusMap[b.status] || b.status || 'Upcoming',
  };
}

function mapAnnouncementRow(a, orgId, authorName) {
  const statusMap = { PUBLISHED: 'Published', DRAFT: 'Draft', ARCHIVED: 'Archived', SCHEDULED: 'Scheduled' };
  return {
    id: a.id,
    organizationId: orgId,
    title: a.title,
    message: a.content || a.message || '',
    content: a.content || a.message || '',
    priority: a.priority || 'NORMAL',
    status: statusMap[a.status] || a.status || 'Published',
    audience: a.courseTitle ? `Course: ${a.courseTitle}` : 'All Organization Members',
    courseId: a.courseId || '',
    authorName: authorName || 'Organization Admin',
    publishedAt: a.publishedAt || a.createdAt,
    sentAt: a.publishedAt ? String(a.publishedAt).split('T')[0] : 'Draft',
    createdAt: a.createdAt,
  };
}

export function useOrganizationData() {
  const auth = useAuth();
  const activeOrganizationId = auth?.organization?.id || auth?.user?.organizationId || '';
  const activeAuthorName = auth?.user
    ? `${auth.user.firstName || ''} ${auth.user.lastName || ''}`.trim() || auth.user.email
    : 'Organization Admin';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [orgSettings, setOrgSettings] = useState({
    name: auth?.organization?.name || 'Organization',
    slug: auth?.organization?.slug || '',
    domain: auth?.organization?.domain || '',
    contactEmail: '',
    contactPerson: '',
    contactNumber: '',
    website: '',
    address: '',
    country: '',
    state: '',
    city: '',
    description: '',
    brandTheme: 'apex',
  });
  const [adminProfile, setAdminProfile] = useState({
    name: activeAuthorName,
    email: auth?.user?.email || '',
    role: ROLE_LABEL[auth?.user?.role] || 'Org Admin',
    phone: '',
  });
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  const hideToast = useCallback(() => {
    setToast(null);
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [orgRes, dashRes, membersRes, coursesRes, batchesRes, enrollRes, annRes] = await Promise.all([
        organizationApi.getCurrentOrganization(),
        organizationApi.getDashboard(),
        organizationApi.getOrganizationMembers(),
        organizationApi.getCourses(),
        organizationApi.getBatches(),
        organizationApi.getEnrollments(),
        organizationApi.getAnnouncements(),
      ]);

      if (orgRes.success && orgRes.data) {
        setOrgSettings((prev) => ({ ...prev, ...orgRes.data }));
      }
      if (dashRes.success && dashRes.data) {
        setDashboardStats(dashRes.data);
      }
      if (membersRes.success && membersRes.data?.users) {
        setUsers(membersRes.data.users.map(mapUserRow));
      }
      if (coursesRes.success && coursesRes.data?.courses) {
        setCourses(coursesRes.data.courses.map(mapCourseRow));
      }
      if (batchesRes.success && batchesRes.data?.batches) {
        setBatches(batchesRes.data.batches.map(mapBatchRow));
      }
      if (enrollRes.success && enrollRes.data?.enrollments) {
        setEnrollments(enrollRes.data.enrollments);
      }
      if (annRes.success && annRes.data?.announcements) {
        setAnnouncements(
          annRes.data.announcements.map((a) => mapAnnouncementRow(a, activeOrganizationId, activeAuthorName))
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load organization data');
    } finally {
      setLoading(false);
    }
  }, [activeOrganizationId, activeAuthorName]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Derived role-specific lists from real users
  const instructors = useMemo(
    () =>
      users
        .filter((u) => u.rawRole === 'INSTRUCTOR' || u.role === 'Instructor')
        .map((u) => {
          const assignedCourses = courses.filter((c) => c.instructorId === u.id);
          return {
            ...u,
            spec: 'Course Instruction',
            qualifications: 'Verified Faculty',
            courses: assignedCourses.map((c) => c.title),
            workload: Math.min(100, assignedCourses.length * 25),
            rating: '—',
            assignedLearners: assignedCourses.reduce((acc, c) => acc + (c.enrolled || 0), 0),
          };
        }),
    [users, courses]
  );

  const learners = useMemo(
    () =>
      users
        .filter((u) => u.rawRole === 'LEARNER' || u.role === 'Learner')
        .map((u) => {
          const userEnrollments = enrollments.filter((e) => e.userId === u.id);
          const avgProg =
            userEnrollments.length > 0
              ? Math.round(userEnrollments.reduce((s, e) => s + Number(e.progress || 0), 0) / userEnrollments.length)
              : 0;
          return {
            ...u,
            learnerId: `LRN-${String(u.id).slice(0, 6).toUpperCase()}`,
            coursesCount: userEnrollments.length,
            progressAvg: `${avgProg}%`,
          };
        }),
    [users, enrollments]
  );

  const pendingEnrollments = useMemo(
    () =>
      enrollments
        .filter((e) => e.status === 'PENDING')
        .map((e) => {
          const matchingBatch = batches.find((b) => b.courseId === e.courseId);
          return {
            id: e.id,
            learnerId: e.userId,
            learner: e.learnerName,
            learnerName: e.learnerName,
            email: e.learnerEmail,
            learnerEmail: e.learnerEmail,
            courseId: e.courseId,
            course: e.courseTitle,
            courseTitle: e.courseTitle,
            batch: matchingBatch?.name || 'General Cohort',
            date: formatEnrollmentDate(e.enrolledAt),
            requestedAt: e.enrolledAt ? String(e.enrolledAt).split('T')[0] : '',
            status: 'Pending',
          };
        }),
    [enrollments, batches]
  );

  const activeEnrollments = useMemo(
    () =>
      enrollments
        .filter((e) => e.status !== 'PENDING' && e.status !== 'REMOVED')
        .map((e) => {
          const matchingBatch = batches.find((b) => b.courseId === e.courseId);
          const matchingCourse = courses.find((c) => c.id === e.courseId);
          const enrolledIso = e.enrolledAt ? String(e.enrolledAt).split('T')[0] : '';
          return {
            id: e.id,
            learnerId: e.userId,
            target: e.learnerName,
            learnerName: e.learnerName,
            email: e.learnerEmail,
            learnerEmail: e.learnerEmail,
            courseId: e.courseId,
            course: e.courseTitle,
            courseTitle: e.courseTitle,
            batch: matchingBatch?.name || 'General Cohort',
            progress: Number(e.progress || 0),
            enrolledAt: enrolledIso,
            enrolledOn: formatEnrollmentDate(e.enrolledAt),
            deadline: resolveEnrollmentDeadline(e.enrolledAt, matchingBatch, matchingCourse),
            status: e.status === 'COMPLETED' ? 'Completed' : 'Active',
          };
        }),
    [enrollments, batches, courses]
  );

  // --- USER MUTATIONS ---
  const addUser = useCallback(
    async (userData) => {
      const { firstName, lastName } = splitName(userData.name);
      const role = ROLE_FROM_LABEL[userData.role] || 'LEARNER';
      const res = await organizationApi.createUser({
        firstName: userData.firstName || firstName,
        lastName: userData.lastName || lastName,
        email: userData.email,
        password: userData.password || 'Tetravate@123',
        role,
        phone: userData.phone,
      });
      if (!res.success) {
        showToast(res.message || 'Failed to create user', 'error');
        return null;
      }
      await refreshAll();
      showToast(`${userData.name} added successfully`);
      return res.data;
    },
    [refreshAll, showToast]
  );

  const updateUser = useCallback(
    async (id, updates) => {
      const payload = { ...updates };
      if (updates.name && !updates.firstName) {
        const { firstName, lastName } = splitName(updates.name);
        payload.firstName = firstName;
        payload.lastName = lastName;
      }
      if (updates.role) {
        payload.role = ROLE_FROM_LABEL[updates.role] || updates.role;
      }
      const res = await organizationApi.updateUser(id, payload);
      if (!res.success) {
        showToast(res.message || 'Failed to update user', 'error');
        return null;
      }
      await refreshAll();
      showToast('User updated successfully');
      return res.data;
    },
    [refreshAll, showToast]
  );

  const updateUserRole = useCallback(
    async (id, newRole) => {
      return updateUser(id, { role: newRole });
    },
    [updateUser]
  );

  const toggleUserStatus = useCallback(
    async (id) => {
      const target = users.find((u) => u.id === id);
      if (!target) return;
      const nextActive = target.status !== 'Active';
      const res = await organizationApi.updateUser(id, {
        isActive: nextActive,
        status: nextActive ? 'ACTIVE' : 'INACTIVE',
      });
      if (!res.success) {
        showToast(res.message || 'Failed to update status', 'error');
        return;
      }
      await refreshAll();
      showToast(`User ${nextActive ? 'activated' : 'deactivated'}`);
    },
    [users, refreshAll, showToast]
  );

  const deleteUser = useCallback(
    async (id) => {
      const res = await organizationApi.deleteUser(id);
      if (!res.success) {
        showToast(res.message || 'Failed to delete user', 'error');
        return;
      }
      await refreshAll();
      showToast('User removed successfully');
    },
    [refreshAll, showToast]
  );

  const bulkActivateUsers = useCallback(
    async (ids) => {
      await Promise.all(ids.map((id) => organizationApi.updateUser(id, { isActive: true, status: 'ACTIVE' })));
      await refreshAll();
      showToast(`${ids.length} user(s) activated`);
    },
    [refreshAll, showToast]
  );

  const bulkDeactivateUsers = useCallback(
    async (ids) => {
      await Promise.all(ids.map((id) => organizationApi.updateUser(id, { isActive: false, status: 'INACTIVE' })));
      await refreshAll();
      showToast(`${ids.length} user(s) deactivated`);
    },
    [refreshAll, showToast]
  );

  const bulkDeleteUsers = useCallback(
    async (ids) => {
      await Promise.all(ids.map((id) => organizationApi.deleteUser(id)));
      await refreshAll();
      showToast(`${ids.length} user(s) deleted`);
    },
    [refreshAll, showToast]
  );

  const bulkImportUsers = useCallback(
    async (rows) => {
      let created = 0;
      for (const row of rows) {
        const res = await addUser(row);
        if (res) created += 1;
      }
      showToast(`Imported ${created} user(s)`);
    },
    [addUser, showToast]
  );

  // Instructor & Learner aliases backed by same real user API
  const inviteInstructor = useCallback(
    (data) => addUser({ ...data, role: 'INSTRUCTOR' }),
    [addUser]
  );
  const updateInstructor = updateUser;
  const removeInstructor = deleteUser;
  const toggleInstructorStatus = toggleUserStatus;

  const assignCourseToInstructor = useCallback(
    async (instructorId, courseIdOrIds) => {
      const ids = Array.isArray(courseIdOrIds) ? courseIdOrIds : [courseIdOrIds];
      await Promise.all(ids.map((courseId) => organizationApi.updateCourse(courseId, { instructorId })));
      await refreshAll();
      showToast('Course assignment updated');
    },
    [refreshAll, showToast]
  );

  const unassignCourseFromInstructor = useCallback(
    async (_instructorId, courseId) => {
      await organizationApi.updateCourse(courseId, { instructorId: auth?.user?.id });
      await refreshAll();
      showToast('Course unassigned');
    },
    [auth?.user?.id, refreshAll, showToast]
  );

  const addLearner = useCallback((data) => addUser({ ...data, role: 'LEARNER' }), [addUser]);
  const updateLearner = updateUser;
  const deleteLearner = deleteUser;
  const toggleLearnerStatus = toggleUserStatus;
  const bulkActivateLearners = bulkActivateUsers;
  const bulkDeactivateLearners = bulkDeactivateUsers;
  const bulkDeleteLearners = bulkDeleteUsers;

  // --- COURSE MUTATIONS ---
  const createCourse = useCallback(
    async (courseData) => {
      const statusMap = { Published: 'PUBLISHED', Draft: 'DRAFT', Archived: 'ARCHIVED' };
      const res = await organizationApi.createCourse({
        title: courseData.title,
        description: courseData.description,
        category: courseData.category,
        duration: courseData.duration,
        level: courseData.level,
        status: statusMap[courseData.status] || courseData.status || 'DRAFT',
        instructorId: courseData.instructorId || undefined,
        courseCode: courseData.code,
      });
      if (!res.success) {
        showToast(res.message || 'Failed to create course', 'error');
        return null;
      }
      await refreshAll();
      showToast(`Course "${courseData.title}" created`);
      return res.data;
    },
    [refreshAll, showToast]
  );

  const toggleCoursePublish = useCallback(
    async (id) => {
      const target = courses.find((c) => c.id === id);
      if (!target) return;
      const nextStatus = target.status === 'Published' ? 'DRAFT' : 'PUBLISHED';
      const res = await organizationApi.updateCourse(id, { status: nextStatus });
      if (!res.success) {
        showToast(res.message || 'Failed to update course status', 'error');
        return;
      }
      await refreshAll();
      showToast(`Course ${nextStatus === 'PUBLISHED' ? 'published' : 'moved to draft'}`);
    },
    [courses, refreshAll, showToast]
  );

  const archiveCourse = useCallback(
    async (id) => {
      const res = await organizationApi.updateCourse(id, { status: 'ARCHIVED' });
      if (!res.success) {
        showToast(res.message || 'Failed to archive course', 'error');
        return;
      }
      await refreshAll();
      showToast('Course archived');
    },
    [refreshAll, showToast]
  );

  const deleteCourse = useCallback(
    async (id) => {
      const res = await organizationApi.deleteCourse(id);
      if (!res.success) {
        showToast(res.message || 'Failed to delete course', 'error');
        return;
      }
      await refreshAll();
      showToast('Course deleted');
    },
    [refreshAll, showToast]
  );

  // --- BATCH MUTATIONS ---
  const createBatch = useCallback(
    async (batchData) => {
      const res = await organizationApi.createBatch(batchData);
      if (!res.success) {
        showToast(res.message || 'Failed to create batch', 'error');
        return null;
      }
      await refreshAll();
      showToast(`Batch "${batchData.name}" created`);
      return res.data;
    },
    [refreshAll, showToast]
  );

  const updateBatch = useCallback(
    async (id, updates) => {
      const res = await organizationApi.updateBatch(id, updates);
      if (!res.success) {
        showToast(res.message || 'Failed to update batch', 'error');
        return null;
      }
      await refreshAll();
      showToast('Batch updated');
      return res.data;
    },
    [refreshAll, showToast]
  );

  const updateBatchStatus = useCallback(
    (id, status) => updateBatch(id, { status: status.toUpperCase() }),
    [updateBatch]
  );

  const assignBatchInstructor = useCallback(
    (batchId, instructorId) => updateBatch(batchId, { instructorId }),
    [updateBatch]
  );

  const enrollLearnerInBatch = useCallback(
    async (batchId, userId) => {
      const res = await organizationApi.addBatchMember(batchId, userId);
      if (!res.success) {
        showToast(res.message || 'Failed to add learner to batch', 'error');
        return;
      }
      await refreshAll();
      showToast('Learner added to batch');
    },
    [refreshAll, showToast]
  );

  const removeLearnerFromBatch = useCallback(
    async (batchId, userId) => {
      const res = await organizationApi.removeBatchMember(batchId, userId);
      if (!res.success) {
        showToast(res.message || 'Failed to remove learner from batch', 'error');
        return;
      }
      await refreshAll();
      showToast('Learner removed from batch');
    },
    [refreshAll, showToast]
  );

  const deleteBatch = useCallback(
    async (id) => {
      const res = await organizationApi.deleteBatch(id);
      if (!res.success) {
        showToast(res.message || 'Failed to delete batch', 'error');
        return;
      }
      await refreshAll();
      showToast('Batch deleted');
    },
    [refreshAll, showToast]
  );

  // --- ENROLLMENT MUTATIONS ---
  const createEnrollment = useCallback(
    async ({ userId, learnerId, courseId, status = 'ACTIVE' }) => {
      const res = await organizationApi.createEnrollment({
        userId: userId || learnerId,
        courseId,
        status,
      });
      if (!res.success) {
        showToast(res.message || 'Failed to create enrollment', 'error');
        return null;
      }
      await refreshAll();
      showToast('Learner enrolled in course');
      return res.data;
    },
    [refreshAll, showToast]
  );

  const decideEnrollmentRequest = useCallback(
    async (id, decision) => {
      const nextStatus = decision === 'approve' || decision === 'ACTIVE' ? 'ACTIVE' : 'REMOVED';
      const res = await organizationApi.updateEnrollmentStatus(id, nextStatus);
      if (!res.success) {
        showToast(res.message || 'Failed to update enrollment', 'error');
        return;
      }
      await refreshAll();
      showToast(`Enrollment ${nextStatus === 'ACTIVE' ? 'approved' : 'declined'}`);
    },
    [refreshAll, showToast]
  );

  const resolveApproval = decideEnrollmentRequest;

  const cancelEnrollment = useCallback(
    async (id) => {
      const res = await organizationApi.updateEnrollmentStatus(id, 'REMOVED');
      if (!res.success) {
        showToast(res.message || 'Failed to remove enrollment', 'error');
        return;
      }
      await refreshAll();
      showToast('Enrollment removed');
    },
    [refreshAll, showToast]
  );

  // --- ANNOUNCEMENT MUTATIONS ---
  const broadcastAnnouncement = useCallback(
    async (data) => {
      const res = await organizationApi.sendAnnouncement({
        title: data.title,
        content: data.message || data.content,
        priority: (data.priority || 'NORMAL').toUpperCase(),
        status: (data.status || 'PUBLISHED').toUpperCase(),
        courseId: data.courseId || null,
      });
      if (!res.success) {
        showToast(res.message || 'Failed to publish announcement', 'error');
        return null;
      }
      await refreshAll();
      showToast('Announcement saved');
      return res.data;
    },
    [refreshAll, showToast]
  );

  const updateAnnouncement = useCallback(
    async (id, data) => {
      const res = await organizationApi.updateAnnouncement(id, {
        title: data.title,
        content: data.message || data.content,
        priority: data.priority ? data.priority.toUpperCase() : undefined,
        status: data.status ? data.status.toUpperCase() : undefined,
      });
      if (!res.success) {
        showToast(res.message || 'Failed to update announcement', 'error');
        return null;
      }
      await refreshAll();
      showToast('Announcement updated');
      return res.data;
    },
    [refreshAll, showToast]
  );

  const publishAnnouncement = useCallback(
    (id) => updateAnnouncement(id, { status: 'PUBLISHED' }),
    [updateAnnouncement]
  );

  const scheduleAnnouncement = useCallback(
    (id) => updateAnnouncement(id, { status: 'DRAFT' }),
    [updateAnnouncement]
  );

  const cancelScheduledAnnouncement = useCallback(
    (id) => updateAnnouncement(id, { status: 'DRAFT' }),
    [updateAnnouncement]
  );

  const deleteAnnouncement = useCallback(
    async (id) => {
      const res = await organizationApi.deleteAnnouncement(id);
      if (!res.success) {
        showToast(res.message || 'Failed to delete announcement', 'error');
        return;
      }
      await refreshAll();
      showToast('Announcement deleted');
    },
    [refreshAll, showToast]
  );

  // --- SETTINGS MUTATIONS ---
  const updateOrgSettings = useCallback(
    async (newSettings) => {
      const res = await organizationApi.updateSettings(newSettings);
      if (!res.success) {
        showToast(res.message || 'Failed to update organization settings', 'error');
        return null;
      }
      setOrgSettings((prev) => ({ ...prev, ...(res.data || newSettings) }));
      if (auth?.refreshUser) await auth.refreshUser();
      showToast('Organization settings saved');
      return res.data;
    },
    [auth, showToast]
  );

  const updateAdminProfile = useCallback(
    async (newProfile) => {
      if (!auth?.user?.id) return null;
      const { firstName, lastName } = splitName(newProfile.name || activeAuthorName);
      const res = await organizationApi.updateUser(auth.user.id, {
        firstName: newProfile.firstName || firstName,
        lastName: newProfile.lastName || lastName,
        phone: newProfile.phone,
      });
      if (!res.success) {
        showToast(res.message || 'Failed to update profile', 'error');
        return null;
      }
      setAdminProfile((prev) => ({ ...prev, ...newProfile }));
      if (auth?.refreshUser) await auth.refreshUser();
      showToast('Profile saved');
      return res.data;
    },
    [auth, activeAuthorName, showToast]
  );

  return {
    loading,
    error,
    dashboardStats,
    refreshAll,
    users,
    instructors,
    learners,
    courses,
    batches,
    pendingApprovals: pendingEnrollments,
    pendingEnrollments,
    activeEnrollments,
    announcements,
    activeOrganizationId,
    orgSettings,
    adminProfile,
    toast,
    showToast,
    hideToast,
    addUser,
    updateUser,
    updateUserRole,
    toggleUserStatus,
    deleteUser,
    bulkActivateUsers,
    bulkDeactivateUsers,
    bulkDeleteUsers,
    bulkImportUsers,
    inviteInstructor,
    updateInstructor,
    removeInstructor,
    assignCourseToInstructor,
    assignCoursesToInstructor: assignCourseToInstructor,
    unassignCourseFromInstructor,
    toggleInstructorStatus,
    addLearner,
    updateLearner,
    deleteLearner,
    toggleLearnerStatus,
    bulkActivateLearners,
    bulkDeactivateLearners,
    bulkDeleteLearners,
    createCourse,
    toggleCoursePublish,
    archiveCourse,
    deleteCourse,
    createBatch,
    updateBatch,
    updateBatchStatus,
    assignBatchInstructor,
    enrollLearnerInBatch,
    removeLearnerFromBatch,
    deleteBatch,
    resolveApproval,
    decideEnrollmentRequest,
    createEnrollment,
    cancelEnrollment,
    broadcastAnnouncement,
    updateAnnouncement,
    publishAnnouncement,
    scheduleAnnouncement,
    cancelScheduledAnnouncement,
    deleteAnnouncement,
    updateOrgSettings,
    updateAdminProfile,
  };
}
