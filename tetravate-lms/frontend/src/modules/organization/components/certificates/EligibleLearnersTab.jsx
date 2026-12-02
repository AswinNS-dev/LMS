import React, { useState, useMemo } from 'react';
import { Eye, Award, User, ArrowUpDown, RotateCcw, Info } from 'lucide-react';
import { SearchBar } from '../common/SearchBar';
import { Pagination } from '../common/Pagination';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';

export const EligibleLearnersTab = ({
  eligibleLearners,
  templates,
  onSelectTemplate,
  onViewLearner,
  onPreviewCandidate,
  onIssueCandidate,
}) => {
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('date-desc');
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const courseOptions = useMemo(
    () => Array.from(new Set(eligibleLearners.map((r) => `${r.courseCode}::${r.courseTitle}`))),
    [eligibleLearners]
  );
  const batchOptions = useMemo(
    () => Array.from(new Set(eligibleLearners.map((r) => r.batchName).filter(Boolean))),
    [eligibleLearners]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return eligibleLearners
      .filter((r) => {
        if (q) {
          const hay = `${r.learnerName} ${r.learnerId} ${r.courseCode} ${r.courseTitle} ${r.batchName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (courseFilter !== 'ALL' && `${r.courseCode}::${r.courseTitle}` !== courseFilter) return false;
        if (batchFilter !== 'ALL' && r.batchName !== batchFilter) return false;
        if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name-asc') return a.learnerName.localeCompare(b.learnerName);
        if (sortBy === 'score-desc') return (b.finalScore || 0) - (a.finalScore || 0);
        if (sortBy === 'date-asc') return (a.completionDate || '').localeCompare(b.completionDate || '');
        return (b.completionDate || '').localeCompare(a.completionDate || '');
      });
  }, [eligibleLearners, search, courseFilter, batchFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const hasFilters =
    search !== '' || courseFilter !== 'ALL' || batchFilter !== 'ALL' || statusFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setCourseFilter('ALL');
    setBatchFilter('ALL');
    setStatusFilter('ALL');
    setPage(1);
  };

  return (
    <div className="space-y-4">
      {/* Simulated Eligibility Rules Notice */}
      <div className="cert-sim-banner">
        <Info className="w-4 h-4 shrink-0" style={{ color: 'var(--color-primary)' }} />
        <span>
          <strong>Frontend Simulation Rule:</strong> Eligibility is evaluated from demonstration records where course progress is ≥ 85% and final score is ≥ 75% (not backend-verified).
        </span>
      </div>

      {/* Filters & Sorting */}
      <div className="org-card p-4">
        <div className="cal-filter-grid">
          <div className="cal-filter-search">
            <SearchBar
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              onClear={() => {
                setSearch('');
                setPage(1);
              }}
              placeholder="Search learner name, ID, course, or batch..."
              width="100%"
            />
          </div>

          <select
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setPage(1);
            }}
            className="input-field h-9 text-[12.5px] font-medium cursor-pointer"
          >
            <option value="ALL">All Courses</option>
            {courseOptions.map((item) => {
              const [code, title] = item.split('::');
              return (
                <option key={item} value={item}>
                  {code}: {title}
                </option>
              );
            })}
          </select>

          <select
            value={batchFilter}
            onChange={(e) => {
              setBatchFilter(e.target.value);
              setPage(1);
            }}
            className="input-field h-9 text-[12.5px] font-medium cursor-pointer"
          >
            <option value="ALL">All Batches</option>
            {batchOptions.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field h-9 text-[12.5px] font-medium cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="Eligible">Eligible</option>
            <option value="Issued">Issued</option>
            <option value="Pending Evaluation">Pending Evaluation</option>
          </select>

          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--color-text-muted)' }} />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-field h-9 text-[12.5px] font-medium cursor-pointer"
            >
              <option value="date-desc">Newest Completion</option>
              <option value="date-asc">Oldest Completion</option>
              <option value="score-desc">Highest Score</option>
              <option value="name-asc">Learner Name A–Z</option>
            </select>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            disabled={!hasFilters}
            className="btn-secondary h-9 px-3 rounded-xl text-[12px] flex items-center justify-center gap-1.5 disabled:opacity-45"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="org-card overflow-hidden">
        {pageRows.length === 0 ? (
          <EmptyState
            iconName="UserCheck"
            title="No eligible learner records match"
            description="Adjust your search term or filter dropdowns to see candidates."
            actionText="Reset Filters"
            onAction={resetFilters}
          />
        ) : (
          <div className="org-table-container">
            <table className="org-table">
              <thead>
                <tr>
                  <th>Learner Name</th>
                  <th>Learner ID</th>
                  <th>Course</th>
                  <th>Batch</th>
                  <th>Completion Date</th>
                  <th>Final Score</th>
                  <th>Certificate Template</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row) => {
                  const selectedTpl =
                    templates.find((t) => t.id === row.templateId) || templates[0];
                  const isIssued = row.status === 'Issued';
                  const isEligible = row.status === 'Eligible';

                  return (
                    <tr key={row.id}>
                      <td>
                        <div className="font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                          {row.learnerName}
                        </div>
                      </td>
                      <td>
                        <span className="font-mono text-[12px] whitespace-nowrap" style={{ color: 'var(--color-text-muted)' }}>
                          {row.learnerId}
                        </span>
                      </td>
                      <td>
                        <div className="font-medium text-[12.5px] whitespace-nowrap" style={{ color: 'var(--color-text-primary)' }}>
                          {row.courseCode}
                        </div>
                        <div className="text-[11.5px]" style={{ color: 'var(--color-text-muted)' }}>
                          {row.courseTitle}
                        </div>
                      </td>
                      <td>
                        <span className="text-[12.5px]" style={{ color: 'var(--color-text-body)' }}>
                          {row.batchName}
                        </span>
                      </td>
                      <td>
                        <span className="font-mono text-[12px] whitespace-nowrap" style={{ color: 'var(--color-text-muted)' }}>
                          {row.completionDate}
                        </span>
                      </td>
                      <td>
                        <span className="font-mono font-semibold text-[12.5px]" style={{ color: 'var(--color-text-primary)' }}>
                          {row.finalScore}%
                        </span>
                      </td>
                      <td>
                        <select
                          value={selectedTpl?.id || ''}
                          onChange={(e) => onSelectTemplate(row.id, e.target.value)}
                          disabled={isIssued}
                          className="input-field h-8 text-[12px] py-0 px-2"
                          style={{ minWidth: '165px' }}
                          aria-label={`Select certificate template for ${row.learnerName}`}
                        >
                          {templates.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}{!t.isActive ? ' (Inactive)' : ''}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <StatusBadge
                          status={row.status}
                          variant={
                            isIssued ? 'success' : isEligible ? 'primary' : 'warning'
                          }
                          size="sm"
                        />
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewLearner(row)}
                            className="btn-secondary h-8 px-2.5 rounded-lg text-[11.5px] flex items-center gap-1"
                            title="View Learner Profile"
                          >
                            <User className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onPreviewCandidate(row, selectedTpl)}
                            className="btn-secondary h-8 px-2.5 rounded-lg text-[11.5px] flex items-center gap-1"
                            title="Preview Certificate"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Preview</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onIssueCandidate(row, selectedTpl)}
                            disabled={!isEligible}
                            className="btn-primary h-8 px-2.5 rounded-lg text-[11.5px] flex items-center gap-1 disabled:opacity-45 disabled:pointer-events-none"
                          >
                            <Award className="w-3.5 h-3.5" />
                            <span>{isIssued ? 'Issued' : 'Issue Certificate'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-4 pb-4">
          <Pagination
            currentPage={safePage}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </div>
      </div>
    </div>
  );
};
