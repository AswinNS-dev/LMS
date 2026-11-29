import React, { useState, useMemo } from 'react';
import { SearchBar } from '../components/common/SearchBar';
import { FilterDropdown } from '../components/common/FilterDropdown';
import { StatusBadge } from '../components/common/StatusBadge';
import { StatCard } from '../components/common/StatCard';
import { EmptyState } from '../components/common/EmptyState';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { CourseCreationWizard } from '../components/courses/CourseCreationWizard';
import { CourseDetailModal } from '../components/courses/CourseDetailModal';
import { exportToCsv } from '../utils/exportCsv';
import { BookPlus, Download, LayoutGrid, Table, BookOpen, CheckCircle, Clock, Archive, MoreVertical, Eye, Edit, Trash2 } from 'lucide-react';
import { COURSE_CATEGORIES, COURSE_STATUS } from '../constants/organizationConstants';

export const CourseManagement = ({ data }) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'

  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [overviewCourse, setOverviewCourse] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null);

  const courses = data.courses || [];

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      const q = search.toLowerCase();
      const matchSearch =
        !search.trim() ||
        c.title.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.instructor.toLowerCase().includes(q);

      const matchCat = categoryFilter === 'ALL' || c.category === categoryFilter;
      const matchStatus = statusFilter === 'ALL' || c.status === statusFilter;

      return matchSearch && matchCat && matchStatus;
    });
  }, [courses, search, categoryFilter, statusFilter]);

  const handleExportCatalog = () => {
    const exportData = filteredCourses.map(c => ({
      Code: c.code,
      Title: c.title,
      Category: c.category,
      Instructor: c.instructor,
      Duration: c.duration,
      Level: c.level || 'Intermediate',
      Enrolled: c.enrolled,
      CompletionPercent: `${c.completion}%`,
      Status: c.status,
    }));
    exportToCsv(exportData, 'courses_catalog_export');
  };

  const publishedCount = courses.filter(c => c.status === 'Published').length;
  const draftCount = courses.filter(c => c.status === 'Draft').length;
  const archivedCount = courses.filter(c => c.status === 'Archived').length;

  return (
    <div className="space-y-5 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-[24px] tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
            Course Management
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--color-text-muted)' }}>
            Author, publish, and structure organization learning curricula and syllabus modules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCatalog}
            className="btn-secondary h-9 px-3 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
          >
            <Download style={{ width: '15px', height: '15px', color: 'var(--color-primary)' }} />
            <span>Export Catalog</span>
          </button>

          <button
            type="button"
            onClick={() => setIsWizardOpen(true)}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
          >
            <BookPlus style={{ width: '15px', height: '15px', color: '#FFFFFF' }} />
            <span>+ Create Course (5-Step Wizard)</span>
          </button>
        </div>
      </div>

      {/* 4 Course KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Courses"
          value={courses.length}
          trend="Curriculum catalog"
          trendType="neutral"
          iconName="BookOpen"
        />
        <StatCard
          title="Published Courses"
          value={publishedCount}
          trend="Live & enrolled"
          trendType="positive"
          iconName="CheckCircle"
        />
        <StatCard
          title="Draft Courses"
          value={draftCount}
          trend="Under development"
          trendType="neutral"
          iconName="Clock"
        />
        <StatCard
          title="Archived Courses"
          value={archivedCount}
          trend="Historical records"
          trendType="neutral"
          iconName="Archive"
        />
      </div>

      {/* Search & Filters & View Mode */}
      <div className="surface-card p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by course code, title, or lead faculty..."
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <FilterDropdown
            label="Category"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { value: 'ALL', label: 'All Categories' },
              ...COURSE_CATEGORIES.map(c => ({ value: c, label: c })),
            ]}
          />

          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'ALL', label: 'All Status' },
              { value: COURSE_STATUS.PUBLISHED, label: 'Published' },
              { value: COURSE_STATUS.DRAFT, label: 'Draft' },
              { value: COURSE_STATUS.ARCHIVED, label: 'Archived' },
            ]}
          />

          {/* Table / Card View Toggle */}
          <div className="flex items-center border rounded-lg overflow-hidden" style={{ borderColor: 'var(--color-border)' }}>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className="p-2 cursor-pointer transition-colors"
              style={{
                backgroundColor: viewMode === 'cards' ? 'var(--color-primary-soft)' : 'transparent',
                color: viewMode === 'cards' ? 'var(--color-primary)' : 'var(--color-text-muted)',
              }}
              title="Card View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className="p-2 cursor-pointer transition-colors"
              style={{
                backgroundColor: viewMode === 'table' ? 'var(--color-primary-soft)' : 'transparent',
                color: viewMode === 'table' ? 'var(--color-primary)' : 'var(--color-text-muted)',
              }}
              title="Table View"
            >
              <Table className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Course Listing */}
      {filteredCourses.length === 0 ? (
        <div className="surface-card rounded-2xl p-6">
          <EmptyState
            iconName="BookOpen"
            title="No courses found"
            description="Create your first organization course or clear active filters."
            actionText="Launch Course Wizard"
            onAction={() => setIsWizardOpen(true)}
          />
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCourses.map((course) => (
            <div key={course.id} className="surface-card rounded-2xl overflow-hidden flex flex-col justify-between hover:shadow-card-hover transition-all">
              {/* Card Banner / Thumbnail */}
              <div
                className="h-32 p-4 flex flex-col justify-between text-white relative"
                style={{
                  background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-black/25 backdrop-blur-xs">
                    {course.code}
                  </span>
                  <StatusBadge status={course.status} />
                </div>
                <div>
                  <span className="text-[11px] font-medium opacity-85 block">
                    {course.category}
                  </span>
                  <h3 className="font-display font-bold text-[16px] truncate leading-tight">
                    {course.title}
                  </h3>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-3 flex-1 flex flex-col justify-between text-[12.5px]">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <span style={{ color: 'var(--color-text-muted)' }}>Instructor:</span>
                    <span className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{course.instructor}</span>
                  </div>
                  <div className="flex items-center justify-between text-[12px]">
                    <span style={{ color: 'var(--color-text-muted)' }}>Duration:</span>
                    <span className="font-semibold">{course.duration}</span>
                  </div>
                  <div className="flex items-center justify-between text-[12px]">
                    <span style={{ color: 'var(--color-text-muted)' }}>Enrolled Learners:</span>
                    <span className="font-mono font-semibold tabular-nums">{course.enrolled}</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div>
                  <div className="flex items-center justify-between text-[11.5px] mb-1">
                    <span style={{ color: 'var(--color-text-muted)' }}>Avg. Completion</span>
                    <span className="font-mono font-semibold" style={{ color: 'var(--color-primary)' }}>{course.completion}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-bg-subtle)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${course.completion}%`,
                        backgroundColor: course.completion >= 80 ? 'var(--color-success)' : 'var(--color-primary)',
                      }}
                    />
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="pt-2 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--color-border)' }}>
                  <button
                    type="button"
                    onClick={() => setOverviewCourse(course)}
                    className="btn-secondary flex-1 h-8 text-[12px] rounded-lg"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => data.toggleCourseStatus(course.id)}
                    className="btn-secondary h-8 px-2.5 text-[11.5px] rounded-lg"
                  >
                    {course.status === 'Published' ? 'Unpublish' : 'Publish'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="org-table-container">
          <table className="org-table">
            <thead>
              <tr>
                <th>Course Code & Title</th>
                <th>Category</th>
                <th>Lead Faculty</th>
                <th>Duration & Level</th>
                <th>Enrolled</th>
                <th>Avg. Completion</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCourses.map((c) => (
                <tr key={c.id}>
                  <td>
                    <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                      {c.title}
                    </p>
                    <span className="font-mono text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                      {c.code}
                    </span>
                  </td>
                  <td>
                    <span className="pill-badge pill-navy text-[11px] font-medium">
                      {c.category}
                    </span>
                  </td>
                  <td className="font-medium">{c.instructor}</td>
                  <td>
                    <span>{c.duration}</span>
                    <span className="block text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                      {c.level || 'Intermediate'}
                    </span>
                  </td>
                  <td className="font-mono tabular-nums font-semibold">
                    {c.enrolled}
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-bg-subtle)' }}>
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${c.completion}%`,
                            backgroundColor: c.completion >= 80 ? 'var(--color-success)' : 'var(--color-primary)',
                          }}
                        />
                      </div>
                      <span className="font-mono text-[11px] tabular-nums font-semibold">
                        {c.completion}%
                      </span>
                    </div>
                  </td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setOverviewCourse(c)}
                        className="btn-secondary h-8 px-2.5 rounded-lg text-[11.5px] cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => data.toggleCourseStatus(c.id)}
                        className="btn-secondary h-8 px-2 rounded-lg text-[11px] cursor-pointer"
                        title={c.status === 'Published' ? 'Unpublish Course' : 'Publish Course'}
                      >
                        {c.status === 'Published' ? 'Unpublish' : 'Publish'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Course Detail Modal */}
      <CourseDetailModal
        isOpen={!!overviewCourse}
        onClose={() => setOverviewCourse(null)}
        course={overviewCourse}
        onPublishToggle={(id) => {
          data.toggleCourseStatus(id);
          setOverviewCourse(null);
        }}
      />

      {/* 5-Step Course Creation Wizard */}
      <CourseCreationWizard
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onCreate={(newCourse) => {
          data.createCourse(newCourse);
          setIsWizardOpen(false);
        }}
        instructors={data.instructors}
      />
    </div>
  );
};

export default CourseManagement;
