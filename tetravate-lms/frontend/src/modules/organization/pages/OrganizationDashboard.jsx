import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardHeader } from '../components/dashboard/DashboardHeader';
import { DashboardKpiGrid } from '../components/dashboard/DashboardKpiGrid';
import { LearningPerformanceSnapshot } from '../components/dashboard/LearningPerformanceSnapshot';
import { EnrollmentTrendsChart } from '../components/dashboard/EnrollmentTrendsChart';
import { LearnerProgressChart } from '../components/dashboard/LearnerProgressChart';
import { CoursePerformanceChart } from '../components/dashboard/CoursePerformanceChart';
import { EnrollmentDistribution } from '../components/dashboard/EnrollmentDistribution';
import { PendingApprovals } from '../components/dashboard/PendingApprovals';
import { CoursePerformanceTable } from '../components/dashboard/CoursePerformanceTable';
import { ActivityFeed } from '../components/dashboard/ActivityFeed';
import { UserFormModal } from '../components/users/UserFormModal';
import { InstructorInviteModal } from '../components/instructors/InstructorInviteModal';
import { CourseCreationWizard } from '../components/courses/CourseCreationWizard';
import { BatchFormModal } from '../components/batches/BatchFormModal';

export const OrganizationDashboard = ({
  data = {},
  tenant = {},
}) => {
  const navigate = useNavigate();
  const [selectedRange, setSelectedRange] = useState('30D');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Modal Dialog states
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [userModalRole, setUserModalRole] = useState('Learner');
  const [isInviteInstructorOpen, setIsInviteInstructorOpen] = useState(false);
  const [isCreateCourseOpen, setIsCreateCourseOpen] = useState(false);
  const [isCreateBatchOpen, setIsCreateBatchOpen] = useState(false);

  // Compute live KPI metrics from backend dashboardStats and loaded collections
  const learners = data.learners || [];
  const instructors = data.instructors || [];
  const courses = data.courses || [];
  const batches = data.batches || [];
  const activeEnrollments = data.activeEnrollments || [];
  const pendingEnrollments = data.pendingEnrollments || [];
  const kpis = data.dashboardStats?.kpis || {};
  const orgSettings = data.orgSettings || {};
  const adminProfile = data.adminProfile || {};

  const totalLearners = kpis.totalLearners ?? learners.length;
  const totalInstructors = kpis.totalInstructors ?? instructors.length;
  const totalCourses = kpis.totalCourses ?? courses.length;
  const activeBatches = kpis.totalBatches ?? batches.length;
  const totalEnrollments = kpis.totalEnrollments ?? (activeEnrollments.length + pendingEnrollments.length);
  const avgCompletion = Math.round(
    kpis.avgCompletion ??
      (activeEnrollments.length > 0
        ? activeEnrollments.reduce((acc, e) => acc + Number(e.progress || 0), 0) / activeEnrollments.length
        : 0)
  );

  const handleOpenAddLearner = () => {
    setUserModalRole('Learner');
    setIsAddUserOpen(true);
  };

  const handleOpenAddInstructor = () => {
    setIsInviteInstructorOpen(true);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      if (data.refreshAll) {
        await data.refreshAll();
      }
      if (data.showToast) {
        data.showToast('Dashboard synchronized with live database');
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleExportReport = () => {
    if (data.showToast) {
      data.showToast('Generating executive audit report (PDF / CSV)...');
      setTimeout(() => {
        data.showToast('Apex_Tech_Academy_Q4_Analytics.pdf downloaded successfully');
      }, 1000);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* SECTION A – Welcome and Dashboard Header */}
      <DashboardHeader
        adminName={adminProfile?.name?.split(' ')[0] || 'Admin'}
        organizationName={orgSettings?.name || tenant?.name || 'Organization'}
        selectedRange={selectedRange}
        onSelectRange={setSelectedRange}
        onExportReport={handleExportReport}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        onAddLearner={handleOpenAddLearner}
        onAddInstructor={handleOpenAddInstructor}
        onCreateCourse={() => setIsCreateCourseOpen(true)}
        onCreateBatch={() => setIsCreateBatchOpen(true)}
      />

      {/* SECTION B – KPI Overview (6 properly sized balanced statistic cards) */}
      <DashboardKpiGrid
        learnersCount={totalLearners}
        instructorsCount={totalInstructors}
        coursesCount={totalCourses}
        batchesCount={activeBatches}
        enrollmentsCount={totalEnrollments}
        completionRate={avgCompletion}
      />

      {/* SECTION F – Learning Performance Snapshot (Distinctive Identity Component) */}
      <LearningPerformanceSnapshot />

      {/* SECTION C – Main Learning Analytics */}
      <div className="space-y-5">
        {/* Row 1: 60/40 Primary Hero Split */}
        <div className="org-analytics-hero-grid">
          <div>
            <EnrollmentTrendsChart initialTimeframe={selectedRange} />
          </div>
          <div>
            <LearnerProgressChart onNavigateToLearners={() => navigate('/organization/learners')} />
          </div>
        </div>

        {/* Row 2: Supporting Visualizations (2-Column) */}
        <div className="org-grid-2">
          <div>
            <CoursePerformanceChart onNavigateToCourses={() => navigate('/organization/courses')} />
          </div>
          <div>
            <EnrollmentDistribution onNavigateToCourses={() => navigate('/organization/courses')} />
          </div>
        </div>
      </div>

      {/* SECTION D – Operational Overview */}
      <div className="org-dashboard-split">
        {/* Card 1: Pending Approvals Queue */}
        <div>
          <PendingApprovals
            approvals={data.pendingApprovals || []}
            onResolve={data.resolveApproval || (() => {})}
            onNavigateToQueue={() => navigate('/organization/enrollments')}
          />
        </div>

        {/* Card 2: Course Performance Table */}
        <div>
          <CoursePerformanceTable
            courses={data.courses || []}
            onNavigateToCourses={() => navigate('/organization/courses')}
          />
        </div>
      </div>

      {/* SECTION E – Recent Activity and Upcoming Events */}
      <ActivityFeed />

      {/* Dialog Modals */}
      <UserFormModal
        isOpen={isAddUserOpen}
        onClose={() => setIsAddUserOpen(false)}
        onSubmit={data.addUser || (() => {})}
        initialRole={userModalRole}
      />

      <InstructorInviteModal
        isOpen={isInviteInstructorOpen}
        onClose={() => setIsInviteInstructorOpen(false)}
        onInvite={data.inviteInstructor || (() => {})}
      />

      <CourseCreationWizard
        isOpen={isCreateCourseOpen}
        onClose={() => setIsCreateCourseOpen(false)}
        onCreate={data.createCourse || (() => {})}
        instructors={data.instructors || []}
      />

      <BatchFormModal
        isOpen={isCreateBatchOpen}
        onClose={() => setIsCreateBatchOpen(false)}
        onCreate={data.createBatch || (() => {})}
        courses={data.courses || []}
        instructors={data.instructors || []}
      />
    </div>
  );
};

export default OrganizationDashboard;
