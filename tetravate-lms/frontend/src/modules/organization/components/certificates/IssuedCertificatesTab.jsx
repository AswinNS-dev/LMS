import React, { useState, useMemo } from 'react';
import { Eye, Download, ShieldCheck, Ban, RotateCcw, ArrowUpDown } from 'lucide-react';
import { SearchBar } from '../common/SearchBar';
import { Pagination } from '../common/Pagination';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';

export const IssuedCertificatesTab = ({
  issuedCertificates,
  onViewCertificate,
  onDownloadPdf,
  onVerifyCertificate,
  onRequestRevoke,
}) => {
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const courseOptions = useMemo(
    () => Array.from(new Set(issuedCertificates.map((c) => `${c.courseCode}::${c.courseTitle}`))),
    [issuedCertificates]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return issuedCertificates
      .filter((c) => {
        if (q) {
          const hay = `${c.certificateId} ${c.learnerName} ${c.learnerId} ${c.courseCode} ${c.courseTitle} ${c.batchName} ${c.templateName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (courseFilter !== 'ALL' && `${c.courseCode}::${c.courseTitle}` !== courseFilter) return false;
        if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
        if (dateFrom && (c.issueDate || '') < dateFrom) return false;
        if (dateTo && (c.issueDate || '') > dateTo) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date-asc') return (a.issueDate || '').localeCompare(b.issueDate || '');
        if (sortBy === 'learner-asc') return a.learnerName.localeCompare(b.learnerName);
        if (sortBy === 'id-asc') return a.certificateId.localeCompare(b.certificateId);
        return (b.issueDate || '').localeCompare(a.issueDate || '');
      });
  }, [issuedCertificates, search, courseFilter, statusFilter, dateFrom, dateTo, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const hasFilters =
    search !== '' || courseFilter !== 'ALL' || statusFilter !== 'ALL' || dateFrom !== '' || dateTo !== '';

  const resetFilters = () => {
    setSearch('');
    setCourseFilter('ALL');
    setStatusFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  return (
    <div className="space-y-4">
      {/* Search, Filters & Sort */}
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
              placeholder="Search certificate ID, learner, course, or template..."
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
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field h-9 text-[12.5px] font-medium cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="Issued">Issued</option>
            <option value="Revoked">Revoked</option>
          </select>

          <div className="cal-date-range-pair">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="input-field h-9 text-[12px] font-mono"
              aria-label="Issue date from"
            />
            <span className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="input-field h-9 text-[12px] font-mono"
              aria-label="Issue date to"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--color-text-muted)' }} />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-field h-9 text-[12.5px] font-medium cursor-pointer"
            >
              <option value="date-desc">Newest Issued</option>
              <option value="date-asc">Oldest Issued</option>
              <option value="learner-asc">Learner Name</option>
              <option value="id-asc">Certificate ID</option>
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

      {/* Issued Certificates Table */}
      <div className="org-card overflow-hidden">
        {pageRows.length === 0 ? (
          <EmptyState
            iconName="Award"
            title="No certificate records found"
            description="No issued or revoked certificates matched your filter selection."
            actionText="Reset Filters"
            onAction={resetFilters}
          />
        ) : (
          <div className="org-table-container">
            <table className="org-table">
              <thead>
                <tr>
                  <th>Certificate ID</th>
                  <th>Learner</th>
                  <th>Course</th>
                  <th>Batch</th>
                  <th>Issue Date</th>
                  <th>Template</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((cert) => {
                  const isRevoked = cert.status === 'Revoked';
                  return (
                    <tr key={cert.id}>
                      <td>
                        <button
                          type="button"
                          onClick={() => onViewCertificate(cert)}
                          className="font-mono font-bold text-[12.5px] hover:underline"
                          style={{ color: 'var(--color-primary)' }}
                        >
                          {cert.certificateId}
                        </button>
                      </td>
                      <td>
                        <div className="font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                          {cert.learnerName}
                        </div>
                        <div className="font-mono text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                          {cert.learnerId}
                        </div>
                      </td>
                      <td>
                        <div className="font-medium text-[12.5px]" style={{ color: 'var(--color-text-primary)' }}>
                          {cert.courseCode}
                        </div>
                        <div className="text-[11.5px]" style={{ color: 'var(--color-text-muted)' }}>
                          {cert.courseTitle}
                        </div>
                      </td>
                      <td>
                        <span className="text-[12.5px]" style={{ color: 'var(--color-text-body)' }}>
                          {cert.batchName}
                        </span>
                      </td>
                      <td>
                        <span className="font-mono text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
                          {cert.issueDate}
                        </span>
                      </td>
                      <td>
                        <span className="text-[12.5px]" style={{ color: 'var(--color-text-body)' }}>
                          {cert.templateName}
                        </span>
                      </td>
                      <td>
                        <StatusBadge
                          status={cert.status}
                          variant={isRevoked ? 'error' : 'success'}
                          size="sm"
                        />
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewCertificate(cert)}
                            className="btn-secondary h-8 px-2.5 rounded-lg text-[11.5px] flex items-center gap-1"
                            title="View Certificate"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onDownloadPdf(cert)}
                            className="btn-secondary h-8 px-2.5 rounded-lg text-[11.5px] flex items-center gap-1"
                            title="Download Certificate PDF"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>PDF</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onVerifyCertificate(cert)}
                            className="btn-secondary h-8 px-2.5 rounded-lg text-[11.5px] flex items-center gap-1"
                            title="Verify Certificate"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Verify</span>
                          </button>

                          {!isRevoked && (
                            <button
                              type="button"
                              onClick={() => onRequestRevoke(cert)}
                              className="btn-danger-outline h-8 px-2.5 text-[11.5px] flex items-center gap-1"
                              title="Revoke Certificate"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>Revoke</span>
                            </button>
                          )}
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
