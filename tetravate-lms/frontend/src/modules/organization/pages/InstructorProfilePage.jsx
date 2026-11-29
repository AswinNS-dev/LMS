import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Users,
  Clock,
  Star,
  LayoutDashboard,
  Calendar,
  ArrowLeft,
  GraduationCap,
} from 'lucide-react';
import { ProfileHeader } from '../components/profile/ProfileHeader';
import { ProfileSummaryCards } from '../components/profile/ProfileSummaryCards';
import { ProfileTabs } from '../components/profile/ProfileTabs';
import { InstructorProfileView } from '../components/profile/InstructorProfileView';
import { InstructorInviteModal } from '../components/instructors/InstructorInviteModal';
import { AssignCourseModal } from '../components/instructors/AssignCourseModal';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';

export const InstructorProfilePage = ({ data }) => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState(() => {
    try {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (['overview', 'courses', 'learners', 'teaching', 'performance', 'activity'].includes(tabParam)) {
        return tabParam;
      }
    } catch {
      // fallback
    }
    return 'overview';
  });
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isToggleModalOpen, setIsToggleModalOpen] = useState(false);

  const instructors = data?.instructors || [];
  const instructor = instructors.find((inst) => String(inst.id) === String(id));

  if (!instructor) {
    return (
      <div className="surface-card p-12 text-center rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs max-w-lg mx-auto my-12">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-4">
          <GraduationCap className="w-6 h-6" />
        </div>
        <h3 className="font-display font-bold text-[18px] text-slate-900 dark:text-slate-100">
          Faculty Member Not Found
        </h3>
        <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
          The requested instructor ID &quot;{id}&quot; does not match any registered faculty members in this organization.
        </p>
        <button
          type="button"
          onClick={() => navigate('/organization/instructors')}
          className="btn-primary h-9 px-4 rounded-xl text-[12.5px] mt-6 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Instructor Directory</span>
        </button>
      </div>
    );
  }

  const assignedCourseCodes = instructor.courses || instructor.assignedCourses || [];
  const workload = instructor.workload ?? 65;
  const learners = data?.learners || [];
  const courses = data?.courses || [];

  const instructorLearners = learners.filter((lrn) => {
    if (lrn.enrolledCourses && lrn.enrolledCourses.some((c) => assignedCourseCodes.includes(c.code))) {
      return true;
    }
    return lrn.dept === instructor.dept;
  });

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'courses',
      label: 'Assigned Courses',
      icon: BookOpen,
      count: assignedCourseCodes.length,
    },
    {
      id: 'learners',
      label: 'Enrolled Learners',
      icon: Users,
      count: instructorLearners.length,
    },
    { id: 'teaching', label: 'Teaching Schedule', icon: Calendar },
    { id: 'performance', label: 'Quality & Ratings', icon: Star },
    { id: 'activity', label: 'Account Audit', icon: Clock },
  ];

  const handleToggleStatus = () => {
    data.toggleInstructorStatus(instructor.id);
    const nextStatus = instructor.status === 'Active' ? 'Inactive' : 'Active';
    data.showToast?.(`Instructor status changed to ${nextStatus}`);
  };

  const handleDelete = () => {
    data.removeInstructor(instructor.id);
    data.showToast?.(`Instructor ${instructor.name} was successfully removed`);
    navigate('/organization/instructors');
  };

  const handleUpdate = (updatedInstructor) => {
    data.updateInstructor(updatedInstructor);
    data.showToast?.(`Instructor profile for ${updatedInstructor.name} updated successfully`);
    setIsEditModalOpen(false);
  };

  const handleAssignCourse = (courseCode) => {
    data.assignCourseToInstructor(instructor.id, courseCode);
    data.showToast?.(`Assigned course ${courseCode} to ${instructor.name}`);
    setIsAssignModalOpen(false);
  };

  const handleUnassignCourse = (instructorId, courseCode) => {
    data.unassignCourseFromInstructor(instructorId, courseCode);
    data.showToast?.(`Unassigned course ${courseCode} from ${instructor.name}`);
  };

  const instructorView = InstructorProfileView({
    instructor,
    courses,
    learners,
    onAssignCourse: () => setIsAssignModalOpen(true),
    onUnassignCourse: handleUnassignCourse,
    onNavigateToLearner: (learnerId) => navigate(`/organization/learners/${learnerId}`),
  });

  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <ProfileHeader
        name={instructor.name}
        role="Instructor"
        idBadge={`AT-FAC-${instructor.id}`}
        status={instructor.status}
        email={instructor.email}
        phone={instructor.phone || '+1 (555) 789-2341'}
        department={instructor.dept}
        registeredAt={instructor.registeredAt || '2025-08-15'}
        lastActive={instructor.lastActive || 'Today, 11:30'}
        backUrl="/organization/instructors"
        backLabel="Back to Instructors"
        onEdit={() => setIsEditModalOpen(true)}
        onToggleStatus={() => setIsToggleModalOpen(true)}
        onDelete={() => setIsDeleteModalOpen(true)}
        onAssignCourse={() => setIsAssignModalOpen(true)}
      />

      {/* KPI Summary Cards */}
      <ProfileSummaryCards
        type="instructor"
        stats={{
          assignedCount: assignedCourseCodes.length,
          learnersCount: instructorLearners.length,
          workload,
          rating: instructor.rating || '4.9',
          reviewsCount: 48,
        }}
      />

      {/* Tabs */}
      <ProfileTabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Tab Content */}
      <div className="pt-1">
        {activeTab === 'overview' && instructorView.renderOverview()}
        {activeTab === 'courses' && instructorView.renderCourses()}
        {activeTab === 'learners' && instructorView.renderLearners()}
        {activeTab === 'teaching' && instructorView.renderTeaching()}
        {activeTab === 'performance' && instructorView.renderPerformance()}
        {activeTab === 'activity' && instructorView.renderActivity()}
      </div>

      {/* Modals & Dialogs */}
      {isEditModalOpen && (
        <InstructorInviteModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onUpdate={handleUpdate}
          initialData={instructor}
        />
      )}

      {isAssignModalOpen && (
        <AssignCourseModal
          isOpen={isAssignModalOpen}
          onClose={() => setIsAssignModalOpen(false)}
          instructor={instructor}
          courses={courses}
          onAssign={handleAssignCourse}
        />
      )}

      {isDeleteModalOpen && (
        <ConfirmationDialog
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={handleDelete}
          title="Remove Faculty Member"
          message={`Are you sure you want to remove ${instructor.name} from the faculty roster? All active course assignments and student mentoring ties will be unlinked.`}
          confirmText="Remove Instructor"
          isDestructive={true}
        />
      )}

      {isToggleModalOpen && (
        <ConfirmationDialog
          isOpen={isToggleModalOpen}
          onClose={() => setIsToggleModalOpen(false)}
          onConfirm={handleToggleStatus}
          title={instructor.status === 'Active' ? 'Deactivate Instructor' : 'Activate Instructor'}
          message={`Are you sure you want to ${
            instructor.status === 'Active' ? 'deactivate' : 'activate'
          } ${instructor.name}? ${
            instructor.status === 'Active'
              ? 'The instructor will not be able to log in or grade assignments until reactivated.'
              : 'The instructor will regain access to their portal.'
          }`}
          confirmText={instructor.status === 'Active' ? 'Deactivate' : 'Activate'}
          isDestructive={instructor.status === 'Active'}
        />
      )}
    </div>
  );
};

export default InstructorProfilePage;
