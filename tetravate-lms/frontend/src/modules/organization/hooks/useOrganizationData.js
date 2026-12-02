import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import {
  INITIAL_ORG_SETTINGS,
  INITIAL_ADMIN_PROFILE,
  INITIAL_USERS,
  INITIAL_INSTRUCTORS,
  INITIAL_LEARNERS,
  INITIAL_COURSES,
  INITIAL_BATCHES,
  INITIAL_PENDING_APPROVALS,
  INITIAL_PENDING_ENROLLMENTS,
  INITIAL_ACTIVE_ENROLLMENTS,
  INITIAL_ANNOUNCEMENTS,
} from '../services/mockData';
import { organizationApi } from '../services/organizationApi';

export function useOrganizationData() {
  const auth = useAuth();
  const activeOrganizationId = auth?.organization?.id || auth?.user?.organizationId || '11111111-1111-1111-1111-111111111111';
  const activeAuthorName = auth?.user
    ? `${auth.user.firstName || ''} ${auth.user.lastName || ''}`.trim() || auth.user.email
    : null;

  const [users, setUsers] = useState(INITIAL_USERS);
  const [instructors, setInstructors] = useState(INITIAL_INSTRUCTORS);
  const [learners, setLearners] = useState(INITIAL_LEARNERS);
  const [courses, setCourses] = useState(INITIAL_COURSES);
  const [batches, setBatches] = useState(INITIAL_BATCHES);
  const [pendingApprovals, setPendingApprovals] = useState(INITIAL_PENDING_APPROVALS);
  const [pendingEnrollments, setPendingEnrollments] = useState(INITIAL_PENDING_ENROLLMENTS);
  const [activeEnrollments, setActiveEnrollments] = useState(INITIAL_ACTIVE_ENROLLMENTS);
  const [announcements, setAnnouncements] = useState(INITIAL_ANNOUNCEMENTS);
  const [orgSettings, setOrgSettings] = useState(INITIAL_ORG_SETTINGS);
  const [adminProfile, setAdminProfile] = useState(INITIAL_ADMIN_PROFILE);

  // Toast feedback state
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  const hideToast = useCallback(() => {
    setToast(null);
  }, []);

  // Fetch verified courses from backend if available
  useEffect(() => {
    let isMounted = true;
    organizationApi.getCourses().then(res => {
      if (isMounted && res && res.success && res.data && res.data.courses && res.data.courses.length > 0) {
        // Map backend courses to module format
        const backendCourses = res.data.courses.map((c, i) => ({
          id: c.id || `c-back-${i}`,
          code: c.code || `CS-${400 + i}`,
          title: c.title,
          description: c.description || '',
          category: c.category || 'Software Engineering',
          instructor: c.instructor || 'Tetravate Engineering',
          duration: c.duration || '4 Weeks',
          level: c.level || 'Intermediate',
          visibility: 'Org-Wide',
          prereq: 'None',
          enrolled: 120 + i * 15,
          completion: 75 + i * 5,
          status: c.status === 'PUBLISHED' ? 'Published' : c.status === 'ARCHIVED' ? 'Archived' : 'Draft',
          modulesCount: 4,
        }));
        // Merge without losing any client-created courses
        setCourses(prev => {
          const clientOnly = prev.filter(p => !backendCourses.some(b => b.id === p.id || b.title === p.title));
          return [...backendCourses, ...clientOnly];
        });
      }
    });
    return () => { isMounted = false; };
  }, []);

  // --- USER MUTATIONS ---
  const addUser = useCallback((userData) => {
    const newUser = {
      id: `u-${Date.now()}`,
      name: userData.name,
      email: userData.email,
      phone: userData.phone || '+1 (555) 000-0000',
      role: userData.role || 'Learner',
      dept: userData.dept || 'Administration',
      status: 'Active',
      registeredAt: new Date().toISOString().split('T')[0],
      lastActive: 'Just added',
      coursesCount: 0,
      progressAvg: userData.role === 'Learner' ? '0%' : '—',
    };
    setUsers(prev => [newUser, ...prev]);

    // Also reflect in dedicated learner or instructor lists if applicable
    if (newUser.role === 'Instructor') {
      setInstructors(prev => [{
        id: `inst-${Date.now()}`,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        dept: newUser.dept,
        spec: 'General Curriculum',
        qualifications: 'Certified Professional Instructor',
        courses: [],
        workload: 15,
        rating: 'New Faculty',
        status: 'Active',
        assignedLearners: 0,
      }, ...prev]);
    } else if (newUser.role === 'Learner') {
      setLearners(prev => [{
        id: `lrn-${Date.now()}`,
        learnerId: `AT-LRN-${Math.floor(1000 + Math.random() * 9000)}`,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        dept: newUser.dept,
        status: 'Active',
        registeredAt: newUser.registeredAt,
        coursesCount: 0,
        progressAvg: 0,
        certificatesCount: 0,
        enrolledCourses: [],
        assessmentHistory: [],
      }, ...prev]);
    }

    showToast(`Added ${newUser.name} as ${newUser.role}`);
    return newUser;
  }, [showToast]);

  const updateUserRole = useCallback((userId, newRole) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
    showToast(`Role updated to ${newRole}`);
  }, [showToast]);

  const toggleUserStatus = useCallback((userId) => {
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        const nextStatus = u.status === 'Active' ? 'Inactive' : 'Active';
        showToast(`${u.name} status updated to ${nextStatus}`);
        return { ...u, status: nextStatus };
      }
      return u;
    }));
  }, [showToast]);

  const deleteUser = useCallback((userId) => {
    setUsers(prev => prev.filter(u => u.id !== userId));
    setLearners(prev => prev.filter(l => l.id !== userId));
    setInstructors(prev => prev.filter(i => i.id !== userId));
    showToast('User record permanently deleted');
  }, [showToast]);

  const updateUser = useCallback((userId, updatedData) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, ...updatedData } : u));
    showToast('User record updated successfully');
  }, [showToast]);

  const bulkActivateUsers = useCallback((userIds) => {
    setUsers(prev => prev.map(u => userIds.includes(u.id) ? { ...u, status: 'Active' } : u));
    showToast(`Activated ${userIds.length} user accounts`);
  }, [showToast]);

  const bulkDeactivateUsers = useCallback((userIds) => {
    setUsers(prev => prev.map(u => userIds.includes(u.id) ? { ...u, status: 'Inactive' } : u));
    showToast(`Deactivated ${userIds.length} user accounts`);
  }, [showToast]);

  const bulkDeleteUsers = useCallback((userIds) => {
    setUsers(prev => prev.filter(u => !userIds.includes(u.id)));
    showToast(`Deleted ${userIds.length} user accounts`);
  }, [showToast]);

  const bulkImportUsers = useCallback((importedUsers) => {
    const formatted = importedUsers.map((item, idx) => ({
      id: `u-bulk-${Date.now()}-${idx}`,
      name: item.name,
      email: item.email,
      phone: item.phone || '+1 (555) 123-4567',
      role: item.role || 'Learner',
      dept: item.dept || 'Cloud Engineering',
      status: 'Active',
      registeredAt: new Date().toISOString().split('T')[0],
      lastActive: 'Imported via CSV',
      coursesCount: 0,
      progressAvg: item.role === 'Learner' ? '0%' : '—',
    }));
    setUsers(prev => [...formatted, ...prev]);
    showToast(`Successfully imported ${formatted.length} users from CSV batch`);
  }, [showToast]);

  // --- INSTRUCTOR MUTATIONS ---
  const inviteInstructor = useCallback((instData) => {
    const newInst = {
      id: `inst-${Date.now()}`,
      name: instData.name,
      email: instData.email,
      phone: instData.phone || '+1 (555) 777-8888',
      dept: instData.dept || 'Cloud & AI',
      spec: instData.spec || 'Enterprise Systems',
      qualifications: instData.qualifications || 'Senior Technical Specialist',
      courses: instData.initialCourse ? [instData.initialCourse] : [],
      workload: 20,
      rating: 'New Faculty',
      status: 'Active',
      assignedLearners: 0,
    };
    setInstructors(prev => [newInst, ...prev]);
    // Also add to user directory
    setUsers(prev => [{
      id: `u-${Date.now()}`,
      name: newInst.name,
      email: newInst.email,
      phone: newInst.phone,
      role: 'Instructor',
      dept: newInst.dept,
      status: 'Active',
      registeredAt: new Date().toISOString().split('T')[0],
      lastActive: 'Invited recently',
      coursesCount: newInst.courses.length,
      progressAvg: '—',
    }, ...prev]);
    showToast(`Faculty invitation sent to ${newInst.name}`);
  }, [showToast]);

  const updateInstructor = useCallback((instructorId, updatedData) => {
    setInstructors(prev => prev.map(inst => {
      if (inst.id === instructorId) {
        const updated = { ...inst, ...updatedData };
        return updated;
      }
      return inst;
    }));
    // Sync to user directory
    setUsers(prev => prev.map(u => {
      if (u.id === instructorId || (updatedData.email && u.email === updatedData.email) || u.name === updatedData.name) {
        return {
          ...u,
          name: updatedData.name || u.name,
          email: updatedData.email || u.email,
          phone: updatedData.phone || u.phone,
          dept: updatedData.dept || u.dept,
          status: updatedData.status || u.status,
        };
      }
      return u;
    }));
    showToast('Instructor profile updated successfully');
  }, [showToast]);

  const removeInstructor = useCallback((instructorId) => {
    let removedName = 'Faculty member';
    setInstructors(prev => {
      const target = prev.find(i => i.id === instructorId);
      if (target) removedName = target.name;
      return prev.filter(i => i.id !== instructorId);
    });
    // Remove or detach from users
    setUsers(prev => prev.filter(u => u.id !== instructorId && u.email !== (instructors.find(i => i.id === instructorId)?.email)));
    showToast(`Removed "${removedName}" from faculty roster`);
  }, [instructors, showToast]);

  const assignCourseToInstructor = useCallback((instructorId, courseCodeOrCodes) => {
    const codes = Array.isArray(courseCodeOrCodes) ? courseCodeOrCodes : [courseCodeOrCodes];
    if (!codes || codes.length === 0) return;

    setInstructors(prev => prev.map(inst => {
      if (inst.id === instructorId) {
        const currentCourses = inst.courses || [];
        const newCourses = [...new Set([...currentCourses, ...codes])];
        const addedCount = newCourses.length - currentCourses.length;
        const nextWorkload = Math.min(100, Math.max(15, (inst.workload || 40) + addedCount * 15));
        const courseLabels = codes.join(', ');
        showToast(`Assigned ${courseLabels} to ${inst.name}`);
        return { ...inst, courses: newCourses, workload: nextWorkload };
      }
      return inst;
    }));
  }, [showToast]);

  const unassignCourseFromInstructor = useCallback((instructorId, courseCode) => {
    setInstructors(prev => prev.map(inst => {
      if (inst.id === instructorId) {
        const nextCourses = (inst.courses || []).filter(c => c !== courseCode);
        const nextWorkload = Math.max(10, (inst.workload || 40) - 15);
        showToast(`Unassigned ${courseCode} from ${inst.name}`);
        return { ...inst, courses: nextCourses, workload: nextWorkload };
      }
      return inst;
    }));
  }, [showToast]);

  const toggleInstructorStatus = useCallback((instructorId) => {
    setInstructors(prev => prev.map(i => {
      if (i.id === instructorId) {
        const nextStatus = i.status === 'Active' ? 'Inactive' : 'Active';
        showToast(`${i.name} marked as ${nextStatus}`);
        return { ...i, status: nextStatus };
      }
      return i;
    }));
    // Sync to user directory
    setUsers(prev => prev.map(u => {
      if (u.id === instructorId) {
        return { ...u, status: u.status === 'Active' ? 'Inactive' : 'Active' };
      }
      return u;
    }));
  }, [showToast]);

  // --- LEARNER MUTATIONS ---
  const addLearner = useCallback((lrnData) => {
    const newLrn = {
      id: `lrn-${Date.now()}`,
      learnerId: lrnData.learnerId || `AT-LRN-${Math.floor(1000 + Math.random() * 9000)}`,
      name: lrnData.name,
      email: lrnData.email,
      phone: lrnData.phone || '+1 (555) 888-9999',
      dept: lrnData.dept || 'Cloud Engineering',
      status: lrnData.status || 'Active',
      registeredAt: new Date().toISOString().split('T')[0],
      coursesCount: 0,
      progressAvg: 0,
      certificatesCount: 0,
      enrolledCourses: [],
      assessmentHistory: [],
    };
    setLearners(prev => [newLrn, ...prev]);
    setUsers(prev => [{
      id: `u-${Date.now()}`,
      name: newLrn.name,
      email: newLrn.email,
      phone: newLrn.phone,
      role: 'Learner',
      dept: newLrn.dept,
      status: newLrn.status,
      registeredAt: newLrn.registeredAt,
      lastActive: 'Just registered',
      coursesCount: 0,
      progressAvg: '0%',
    }, ...prev]);
    showToast(`Learner ${newLrn.name} added successfully`);
  }, [showToast]);

  const updateLearner = useCallback((learnerId, updatedData) => {
    setLearners(prev => prev.map(lrn => {
      if (lrn.id === learnerId) {
        return { ...lrn, ...updatedData };
      }
      return lrn;
    }));
    // Sync to user directory
    setUsers(prev => prev.map(u => {
      if (u.id === learnerId || (updatedData.email && u.email === updatedData.email) || u.name === updatedData.name) {
        return {
          ...u,
          name: updatedData.name || u.name,
          email: updatedData.email || u.email,
          phone: updatedData.phone || u.phone,
          dept: updatedData.dept || u.dept,
          status: updatedData.status || u.status,
        };
      }
      return u;
    }));
    showToast('Learner profile updated successfully');
  }, [showToast]);

  const deleteLearner = useCallback((learnerId) => {
    let removedName = 'Learner';
    setLearners(prev => {
      const target = prev.find(l => l.id === learnerId);
      if (target) removedName = target.name;
      return prev.filter(l => l.id !== learnerId);
    });
    // Detach from users directory
    setUsers(prev => prev.filter(u => u.id !== learnerId && u.email !== (learners.find(l => l.id === learnerId)?.email)));
    showToast(`Deleted learner account "${removedName}"`);
  }, [learners, showToast]);

  const toggleLearnerStatus = useCallback((learnerId) => {
    let nextStatus = 'Active';
    setLearners(prev => prev.map(l => {
      if (l.id === learnerId) {
        nextStatus = l.status === 'Active' ? 'Inactive' : 'Active';
        showToast(`${l.name} marked as ${nextStatus}`);
        return { ...l, status: nextStatus };
      }
      return l;
    }));
    // Sync to user directory
    setUsers(prev => prev.map(u => {
      if (u.id === learnerId || (learners.find(l => l.id === learnerId)?.email && u.email === learners.find(l => l.id === learnerId)?.email)) {
        return { ...u, status: u.status === 'Active' ? 'Inactive' : 'Active' };
      }
      return u;
    }));
  }, [learners, showToast]);

  const bulkActivateLearners = useCallback((learnerIds) => {
    setLearners(prev => prev.map(l => learnerIds.includes(l.id) ? { ...l, status: 'Active' } : l));
    setUsers(prev => prev.map(u => learnerIds.includes(u.id) ? { ...u, status: 'Active' } : u));
    showToast(`Activated ${learnerIds.length} learner accounts`);
  }, [showToast]);

  const bulkDeactivateLearners = useCallback((learnerIds) => {
    setLearners(prev => prev.map(l => learnerIds.includes(l.id) ? { ...l, status: 'Inactive' } : l));
    setUsers(prev => prev.map(u => learnerIds.includes(u.id) ? { ...u, status: 'Inactive' } : u));
    showToast(`Deactivated ${learnerIds.length} learner accounts`);
  }, [showToast]);

  const bulkDeleteLearners = useCallback((learnerIds) => {
    setLearners(prev => prev.filter(l => !learnerIds.includes(l.id)));
    setUsers(prev => prev.filter(u => !learnerIds.includes(u.id)));
    showToast(`Deleted ${learnerIds.length} learner accounts`);
  }, [showToast]);

  // --- COURSE MUTATIONS ---
  const createCourse = useCallback((courseData) => {
    const newCourse = {
      id: `c-${Date.now()}`,
      code: courseData.code || `CS-${Math.floor(400 + Math.random() * 99)}`,
      title: courseData.title,
      description: courseData.description || '',
      category: courseData.category || 'Cloud & AI',
      instructor: courseData.instructor || 'Dr. Vikram Sethi',
      duration: courseData.duration || '6 Weeks',
      level: courseData.level || 'Intermediate',
      visibility: courseData.visibility || 'Org-Wide',
      prereq: courseData.prereq || 'None',
      enrolled: 0,
      completion: 0,
      status: courseData.status || 'Draft',
      modulesCount: 1,
    };
    setCourses(prev => [newCourse, ...prev]);
    showToast(`Course "${newCourse.title}" created (${newCourse.status})`);
    return newCourse;
  }, [showToast]);

  const toggleCoursePublish = useCallback((courseId) => {
    setCourses(prev => prev.map(c => {
      if (c.id === courseId) {
        const nextStatus = c.status === 'Published' ? 'Draft' : 'Published';
        showToast(`${c.code} is now ${nextStatus}`);
        return { ...c, status: nextStatus };
      }
      return c;
    }));
  }, [showToast]);

  const archiveCourse = useCallback((courseId) => {
    setCourses(prev => prev.map(c => {
      if (c.id === courseId) {
        showToast(`Course ${c.code} archived`);
        return { ...c, status: 'Archived' };
      }
      return c;
    }));
  }, [showToast]);

  const deleteCourse = useCallback((courseId) => {
    setCourses(prev => prev.filter(c => c.id !== courseId));
    showToast('Course permanently removed');
  }, [showToast]);

  // --- BATCH MUTATIONS ---
  const createBatch = useCallback((batchData) => {
    const year = new Date().getFullYear();
    const randomCode = Math.floor(100 + Math.random() * 900);
    const generatedBatchId = batchData.batchId || `B-${year}-${randomCode}`;
    const initialCapacity = parseInt(batchData.capacity, 10) || 50;

    const newBatch = {
      id: `b-${Date.now()}`,
      batchId: generatedBatchId,
      name: batchData.name,
      description: batchData.description || 'Specialized training cohort established for curriculum instruction.',
      courseCode: batchData.courseCode || 'CS-402',
      courseTitle: batchData.courseTitle || 'Distributed Cloud & AI Systems',
      instructor: batchData.instructor || 'Dr. Vikram Sethi',
      instructorId: batchData.instructorId || 'inst-001',
      learnersCount: 0,
      capacity: initialCapacity,
      startDate: batchData.startDate || new Date().toISOString().split('T')[0],
      endDate: batchData.endDate || new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
      schedule: batchData.schedule || 'Mon, Wed 10:00 AM – 12:00 PM EST',
      days: batchData.days || ['Monday', 'Wednesday'],
      timeSlot: batchData.timeSlot || '10:00 AM – 12:00 PM',
      timezone: batchData.timezone || 'America/New_York (EST)',
      location: batchData.location || 'Virtual Lab Sandbox',
      status: batchData.status || 'Upcoming',
      completionRate: 0,
      enrolledLearners: [],
      activityLog: [
        {
          id: `act-${Date.now()}`,
          event: 'Cohort Created & Configured',
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
          actor: 'Rohan Kapoor (Org Admin)',
        },
      ],
    };
    setBatches(prev => [newBatch, ...prev]);
    showToast(`Batch "${newBatch.name}" created successfully`);
    return newBatch;
  }, [showToast]);

  const updateBatch = useCallback((batchId, updatedData) => {
    setBatches(prev => prev.map(b => {
      if (b.id !== batchId && b.batchId !== batchId) return b;
      const updatedCapacity = updatedData.capacity !== undefined ? parseInt(updatedData.capacity, 10) : b.capacity;
      const currentLearners = b.enrolledLearners ? b.enrolledLearners.length : (b.learnersCount || 0);

      const updated = {
        ...b,
        ...updatedData,
        capacity: Math.max(updatedCapacity, currentLearners),
        activityLog: [
          {
            id: `act-${Date.now()}`,
            event: 'Batch Configuration Updated',
            timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
            actor: 'Rohan Kapoor (Org Admin)',
          },
          ...(b.activityLog || []),
        ],
      };
      return updated;
    }));
    showToast('Batch details updated');
  }, [showToast]);

  const updateBatchStatus = useCallback((batchId, newStatus) => {
    setBatches(prev => prev.map(b => {
      if (b.id !== batchId && b.batchId !== batchId) return b;
      return {
        ...b,
        status: newStatus,
        activityLog: [
          {
            id: `act-${Date.now()}`,
            event: `Status Transitioned to ${newStatus}`,
            timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
            actor: 'Rohan Kapoor (Org Admin)',
          },
          ...(b.activityLog || []),
        ],
      };
    }));
    showToast(`Batch status set to ${newStatus}`);
  }, [showToast]);

  const assignBatchInstructor = useCallback((batchId, instructorName, instructorId) => {
    setBatches(prev => prev.map(b => {
      if (b.id !== batchId && b.batchId !== batchId) return b;
      return {
        ...b,
        instructor: instructorName,
        instructorId: instructorId || b.instructorId,
        activityLog: [
          {
            id: `act-${Date.now()}`,
            event: `Lead Instructor Assigned: ${instructorName}`,
            timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
            actor: 'Rohan Kapoor (Org Admin)',
          },
          ...(b.activityLog || []),
        ],
      };
    }));
    showToast(`Assigned ${instructorName} as lead instructor`);
  }, [showToast]);

  const enrollLearnerInBatch = useCallback((batchId, learnerId) => {
    const targetLearner = learners.find(l => l.id === learnerId || l.learnerId === learnerId);
    if (!targetLearner) {
      showToast('Learner record not found', 'error');
      return false;
    }

    let success = false;
    setBatches(prev => prev.map(b => {
      if (b.id !== batchId && b.batchId !== batchId) return b;

      const currentEnrolled = b.enrolledLearners || [];
      const currentCount = b.learnersCount || currentEnrolled.length;

      if (currentCount >= b.capacity) {
        showToast(`Cannot enroll: batch has reached maximum capacity (${b.capacity})`, 'warning');
        return b;
      }

      if (currentEnrolled.some(l => l.id === targetLearner.id || l.learnerId === targetLearner.learnerId)) {
        showToast(`${targetLearner.name} is already enrolled in this cohort`, 'warning');
        return b;
      }

      const newEnrolledItem = {
        id: targetLearner.id,
        learnerId: targetLearner.learnerId || targetLearner.id,
        name: targetLearner.name,
        email: targetLearner.email,
        enrolledDate: new Date().toISOString().split('T')[0],
        progress: 0,
        status: 'Active',
      };

      success = true;
      return {
        ...b,
        learnersCount: currentCount + 1,
        enrolledLearners: [newEnrolledItem, ...currentEnrolled],
        activityLog: [
          {
            id: `act-${Date.now()}`,
            event: `Enrolled Learner: ${targetLearner.name}`,
            timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
            actor: 'Rohan Kapoor (Org Admin)',
          },
          ...(b.activityLog || []),
        ],
      };
    }));

    if (success) {
      showToast(`Enrolled ${targetLearner.name} into batch`);
    }
    return success;
  }, [learners, showToast]);

  const removeLearnerFromBatch = useCallback((batchId, learnerId) => {
    setBatches(prev => prev.map(b => {
      if (b.id !== batchId && b.batchId !== batchId) return b;

      const currentEnrolled = b.enrolledLearners || [];
      const updatedEnrolled = currentEnrolled.filter(l => l.id !== learnerId && l.learnerId !== learnerId);
      const targetLearner = currentEnrolled.find(l => l.id === learnerId || l.learnerId === learnerId);
      const newCount = Math.max(0, (b.learnersCount || currentEnrolled.length) - 1);

      return {
        ...b,
        learnersCount: newCount,
        enrolledLearners: updatedEnrolled,
        activityLog: [
          {
            id: `act-${Date.now()}`,
            event: `Removed Learner: ${targetLearner?.name || learnerId} from Cohort`,
            timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
            actor: 'Rohan Kapoor (Org Admin)',
          },
          ...(b.activityLog || []),
        ],
      };
    }));
    showToast('Learner removed from cohort (account preserved)');
  }, [showToast]);

  const deleteBatch = useCallback((batchId) => {
    setBatches(prev => prev.filter(b => b.id !== batchId && b.batchId !== batchId));
    showToast('Batch removed successfully');
  }, [showToast]);

  // --- APPROVALS & ENROLLMENT MUTATIONS ---
  const resolveApproval = useCallback((approvalId, approved) => {
    const item = pendingApprovals.find(a => a.id === approvalId);
    setPendingApprovals(prev => prev.filter(a => a.id !== approvalId));
    if (approved && item) {
      setActiveEnrollments(prev => [{
        id: `ae-${Date.now()}`,
        target: item.learner,
        email: `${item.learner.toLowerCase().replace(/\s+/g, '.')}@apextech.edu`,
        course: item.course,
        batch: 'Active Cohort',
        enrolledOn: new Date().toISOString().split('T')[0],
        deadline: 'Dec 30, 2026',
        progress: 0,
        status: 'Active',
      }, ...prev]);
      showToast(`Approved: ${item.subject}`);
    } else {
      showToast('Approval request declined', 'warning');
    }
  }, [pendingApprovals, showToast]);

  const decideEnrollmentRequest = useCallback((reqId, approved) => {
    const req = pendingEnrollments.find(r => r.id === reqId);
    setPendingEnrollments(prev => prev.filter(r => r.id !== reqId));
    if (approved && req) {
      setActiveEnrollments(prev => [{
        id: `ae-${Date.now()}`,
        target: req.learner,
        email: req.email || `${req.learner.toLowerCase().replace(/\s+/g, '.')}@apextech.edu`,
        course: req.course,
        batch: req.batch || 'General Cohort',
        enrolledOn: new Date().toISOString().split('T')[0],
        deadline: 'Dec 30, 2026',
        progress: 0,
        status: 'Active',
      }, ...prev]);
      showToast(`Enrolled ${req.learner} into ${req.course}`);
    } else {
      showToast('Enrollment request rejected', 'warning');
    }
  }, [pendingEnrollments, showToast]);

  const createEnrollment = useCallback((enrollmentData) => {
    const newEnroll = {
      id: `ae-${Date.now()}`,
      target: enrollmentData.target,
      email: enrollmentData.email || 'learner@apextech.edu',
      course: enrollmentData.course,
      batch: enrollmentData.batch || 'Self-Paced',
      enrolledOn: new Date().toISOString().split('T')[0],
      deadline: enrollmentData.deadline || 'Dec 31, 2026',
      progress: 0,
      status: 'Active',
    };
    setActiveEnrollments(prev => [newEnroll, ...prev]);
    showToast(`Learner enrolled into ${newEnroll.course}`);
  }, [showToast]);

  const cancelEnrollment = useCallback((enrollmentId) => {
    setActiveEnrollments(prev => prev.filter(e => e.id !== enrollmentId));
    showToast('Enrollment cancelled');
  }, [showToast]);

  // --- ANNOUNCEMENT MUTATIONS ---
  const formatScheduleLabel = (scheduledDate, scheduledTime) => {
    if (!scheduledDate) return 'Scheduled';
    try {
      const dt = new Date(`${scheduledDate}T${scheduledTime || '09:00'}`);
      const dateStr = dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
      const timeStr = scheduledTime || '09:00';
      return `Scheduled: ${dateStr} • ${timeStr}`;
    } catch {
      return `Scheduled: ${scheduledDate}${scheduledTime ? ` • ${scheduledTime}` : ''}`;
    }
  };

  const scopedAnnouncements = useMemo(() => {
    return announcements.filter(
      (a) => !a.organizationId || a.organizationId === activeOrganizationId
    );
  }, [announcements, activeOrganizationId]);

  const broadcastAnnouncement = useCallback((announcementData) => {
    const status =
      announcementData.status ||
      (announcementData.publishOption === 'draft'
        ? 'Draft'
        : announcementData.publishOption === 'scheduled'
          ? 'Scheduled'
          : 'Published');

    const nowIso = new Date().toISOString();
    const authorLabel = activeAuthorName
      ? `${activeAuthorName} (Org Admin)`
      : `${adminProfile.name} (Org Admin)`;

    let sentAt = 'Just now';
    let publishedAt = null;
    if (status === 'Published') {
      sentAt = 'Just now';
      publishedAt = new Date().toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } else if (status === 'Scheduled') {
      sentAt = formatScheduleLabel(announcementData.scheduledDate, announcementData.scheduledTime);
    } else if (status === 'Draft') {
      sentAt = 'Draft (Just saved)';
    }

    const newAnn = {
      id: `ann-${Date.now()}`,
      organizationId: activeOrganizationId,
      subject: announcementData.subject.trim(),
      message: announcementData.message.trim(),
      audience: announcementData.audience || 'All Organization Users',
      type: announcementData.type || 'System Notice',
      priority: announcementData.priority || 'Normal',
      status,
      scheduledDate: status === 'Scheduled' ? announcementData.scheduledDate || '' : '',
      scheduledTime: status === 'Scheduled' ? announcementData.scheduledTime || '' : '',
      createdAt: nowIso,
      publishedAt,
      sentAt,
      sortTimestamp: Date.now(),
      author: authorLabel,
    };

    organizationApi.sendAnnouncement(newAnn);
    setAnnouncements(prev => [newAnn, ...prev]);

    if (status === 'Draft') {
      showToast('Announcement saved as draft');
    } else if (status === 'Scheduled') {
      showToast(`Announcement scheduled (${formatScheduleLabel(newAnn.scheduledDate, newAnn.scheduledTime).replace('Scheduled: ', '')})`);
    } else {
      showToast('Announcement published to selected audience');
    }
    return newAnn;
  }, [activeAuthorName, activeOrganizationId, adminProfile.name, showToast]);

  const updateAnnouncement = useCallback((id, updates) => {
    let updatedItem = null;
    setAnnouncements(prev =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (item.organizationId && item.organizationId !== activeOrganizationId) return item;

        const nextStatus =
          updates.status ||
          (updates.publishOption === 'draft'
            ? 'Draft'
            : updates.publishOption === 'scheduled'
              ? 'Scheduled'
              : updates.publishOption === 'immediately'
                ? 'Published'
                : item.status);

        let sentAt = item.sentAt;
        let publishedAt = item.publishedAt || null;
        const scheduledDate = nextStatus === 'Scheduled' ? (updates.scheduledDate ?? item.scheduledDate ?? '') : '';
        const scheduledTime = nextStatus === 'Scheduled' ? (updates.scheduledTime ?? item.scheduledTime ?? '') : '';

        if (nextStatus === 'Published') {
          sentAt = item.status === 'Published' ? item.sentAt : 'Just now';
          publishedAt =
            item.publishedAt ||
            new Date().toLocaleString('en-US', {
              month: 'short',
              day: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
        } else if (nextStatus === 'Scheduled') {
          sentAt = formatScheduleLabel(scheduledDate, scheduledTime);
          publishedAt = null;
        } else if (nextStatus === 'Draft') {
          sentAt = 'Draft (Just updated)';
          publishedAt = null;
        }

        updatedItem = {
          ...item,
          ...updates,
          subject: (updates.subject !== undefined ? updates.subject : item.subject).trim(),
          message: (updates.message !== undefined ? updates.message : item.message).trim(),
          status: nextStatus,
          priority: updates.priority ?? item.priority ?? 'Normal',
          scheduledDate,
          scheduledTime,
          publishedAt,
          sentAt,
          updatedAt: new Date().toISOString(),
        };
        return updatedItem;
      })
    );

    if (updatedItem) {
      organizationApi.updateAnnouncement(id, updatedItem);
      const toastLabel =
        updatedItem.status === 'Published'
          ? 'Announcement published to selected audience'
          : updatedItem.status === 'Scheduled'
            ? 'Announcement schedule updated'
            : 'Draft announcement updated';
      showToast(toastLabel);
    }
    return updatedItem;
  }, [activeOrganizationId, showToast]);

  const publishAnnouncement = useCallback((id) => {
    return updateAnnouncement(id, { status: 'Published', publishOption: 'immediately' });
  }, [updateAnnouncement]);

  const scheduleAnnouncement = useCallback((id, scheduledDate, scheduledTime) => {
    return updateAnnouncement(id, {
      status: 'Scheduled',
      publishOption: 'scheduled',
      scheduledDate,
      scheduledTime,
    });
  }, [updateAnnouncement]);

  const cancelScheduledAnnouncement = useCallback((id) => {
    setAnnouncements(prev =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (item.organizationId && item.organizationId !== activeOrganizationId) return item;
        return {
          ...item,
          status: 'Draft',
          scheduledDate: '',
          scheduledTime: '',
          publishedAt: null,
          sentAt: 'Draft (Schedule cancelled)',
          updatedAt: new Date().toISOString(),
        };
      })
    );
    showToast('Scheduled announcement moved back to drafts', 'info');
  }, [activeOrganizationId, showToast]);

  const deleteAnnouncement = useCallback((id) => {
    setAnnouncements(prev =>
      prev.filter(a => !(a.id === id && (!a.organizationId || a.organizationId === activeOrganizationId)))
    );
    showToast('Announcement deleted from history');
  }, [activeOrganizationId, showToast]);

  // --- SETTINGS MUTATIONS ---
  const updateOrgSettings = useCallback((newSettings) => {
    setOrgSettings(prev => ({ ...prev, ...newSettings }));
    showToast('Organization settings updated successfully');
  }, [showToast]);

  const updateAdminProfile = useCallback((newProfile) => {
    setAdminProfile(prev => ({ ...prev, ...newProfile }));
    showToast('Admin profile saved');
  }, [showToast]);

  return {
    users,
    instructors,
    learners,
    courses,
    batches,
    pendingApprovals,
    pendingEnrollments,
    activeEnrollments,
    announcements: scopedAnnouncements,
    activeOrganizationId,
    orgSettings,
    adminProfile,
    toast,
    showToast,
    hideToast,
    // Actions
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
