import React from 'react';
import { Calendar, Activity, CheckCircle, AlertTriangle, BookOpen, Layers } from 'lucide-react';

export const ActivityFeed = () => {
  return (
    <div className="org-grid-2">
      {/* Recent Activities */}
      <div className="surface-card rounded-2xl p-5 flex flex-col justify-between h-full">
        <div>
          <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
            <div className="flex items-center gap-2">
              <Activity style={{ width: '16px', height: '16px', color: 'var(--color-primary)' }} />
              <div>
                <h3 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
                  Recent Platform Activity
                </h3>
                <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
                  Real-time operational event stream
                </p>
              </div>
            </div>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded pill-primary font-semibold">
              Live
            </span>
          </div>

          <div className="space-y-3 mt-4 text-[12.5px]">
            <div className="flex items-start gap-3 pb-2.5 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 pill-primary mt-0.5">
                <BookOpen style={{ width: '14px', height: '14px', color: 'var(--color-primary)' }} />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                  Dr. Vikram Sethi published Module 02 curriculum slides
                </p>
                <span className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                  CS-402 • 18 mins ago
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3 pb-2.5 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 pill-success mt-0.5">
                <CheckCircle style={{ width: '14px', height: '14px', color: 'var(--color-success)' }} />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                  Meera Krishnan completed SE-218 Zero-Trust Architecture
                </p>
                <span className="text-[11px] font-semibold" style={{ color: 'var(--color-success)' }}>
                  Score: 94% • Certificate Issued • 2 hrs ago
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3 pb-2.5 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 pill-error mt-0.5">
                <AlertTriangle style={{ width: '14px', height: '14px', color: 'var(--color-error)' }} />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                  14 learners flagged for 14-day cohort inactivity
                </p>
                <span className="text-[11px] font-semibold" style={{ color: 'var(--color-error)' }}>
                  Progress Alert • Automated re-engagement notification dispatched
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 pill-warning mt-0.5">
                <Layers style={{ width: '14px', height: '14px', color: 'var(--color-warning)' }} />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                  Cohort 2026-Q1 synced to Sandbox Cluster Lab
                </p>
                <span className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                  Infrastructure • 4 hrs ago
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 mt-3 border-t flex items-center justify-between text-[11.5px]" style={{ borderColor: 'var(--color-border)' }}>
          <span style={{ color: 'var(--color-text-muted)' }}>
            Real-Time Audit Trail • Enterprise Log Level 1
          </span>
          <span className="text-[11.5px] font-semibold" style={{ color: 'var(--color-primary)' }}>
            Event Log Active
          </span>
        </div>
      </div>

      {/* Upcoming Activities & Deadlines */}
      <div className="surface-card rounded-2xl p-5 flex flex-col justify-between h-full">
        <div>
          <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
            <div className="flex items-center gap-2">
              <Calendar style={{ width: '16px', height: '16px', color: 'var(--color-warning)' }} />
              <div>
                <h3 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
                  Upcoming Milestones & Deadlines
                </h3>
                <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
                  Scheduled term exams, cutoff dates, and reviews
                </p>
              </div>
            </div>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded pill-warning font-semibold">
              4 Upcoming
            </span>
          </div>

          <div className="space-y-3 mt-4 text-[12.5px]">
            <div className="flex items-start justify-between pb-2.5 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <div className="min-w-0 pr-3">
                <p className="font-medium text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                  CS-402 Mid-Term Consensus Exam
                </p>
                <span className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                  Course: Distributed Cloud & AI Systems
                </span>
              </div>
              <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded pill-warning shrink-0">
                Nov 25, 2026
              </span>
            </div>

            <div className="flex items-start justify-between pb-2.5 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <div className="min-w-0 pr-3">
                <p className="font-medium text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                  SE-218 Zero-Trust Policy Quiz Window
                </p>
                <span className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                  Course: Zero-Trust Security Architecture
                </span>
              </div>
              <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded pill-warning shrink-0">
                Nov 28, 2026
              </span>
            </div>

            <div className="flex items-start justify-between pb-2.5 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <div className="min-w-0 pr-3">
                <p className="font-medium text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                  Autumn Cohort Final Completion Cutoff
                </p>
                <span className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                  48 learners assigned across 2 tracks
                </span>
              </div>
              <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded pill-primary shrink-0">
                Dec 15, 2026
              </span>
            </div>

            <div className="flex items-start justify-between">
              <div className="min-w-0 pr-3">
                <p className="font-medium text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                  Winter Enrollment Final Registration Cutoff
                </p>
                <span className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                  Organization-wide cohort admission lock
                </span>
              </div>
              <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded pill-primary shrink-0">
                Dec 22, 2026
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 mt-3 border-t flex items-center justify-between text-[11.5px]" style={{ borderColor: 'var(--color-border)' }}>
          <span style={{ color: 'var(--color-text-muted)' }}>
            4 Deadlines scheduled in next 30 days
          </span>
          <span className="text-[11.5px] font-semibold" style={{ color: 'var(--color-primary)' }}>
            Academic Calendar
          </span>
        </div>
      </div>
    </div>
  );
};

export default ActivityFeed;
