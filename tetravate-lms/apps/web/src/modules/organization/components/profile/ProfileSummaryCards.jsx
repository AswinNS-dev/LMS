import React from 'react';
import {
  BookOpen,
  TrendingUp,
  CheckCircle,
  Award,
  Users,
  Clock,
  Star,
  ShieldCheck,
  Building,
  UserCheck,
} from 'lucide-react';

export const ProfileSummaryCards = ({ type = 'learner', stats = {} }) => {
  let cards = [];

  if (type === 'learner') {
    cards = [
      {
        id: 'enrolled',
        title: 'Enrolled Courses',
        value: stats.enrolledCount ?? 0,
        subtext: `${stats.activeCount ?? stats.enrolledCount ?? 0} in progress`,
        icon: BookOpen,
        iconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
        progressBar: false,
      },
      {
        id: 'progress',
        title: 'Curriculum Progress',
        value: `${stats.progressAvg ?? 0}%`,
        subtext: 'Average completion rate',
        icon: TrendingUp,
        iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
        progressBar: true,
        progressVal: stats.progressAvg ?? 0,
      },
      {
        id: 'completed',
        title: 'Completed Modules',
        value: stats.completedCount ?? 0,
        subtext: stats.completionRate ? `${stats.completionRate}% completion rate` : 'Finished curriculum',
        icon: CheckCircle,
        iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400',
        progressBar: false,
      },
      {
        id: 'certificates',
        title: 'Certificates Earned',
        value: stats.certificatesCount ?? 0,
        subtext: 'Verified credentials',
        icon: Award,
        iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
        progressBar: false,
      },
    ];
  } else if (type === 'instructor') {
    cards = [
      {
        id: 'courses',
        title: 'Assigned Courses',
        value: stats.assignedCount ?? 0,
        subtext: 'Active curriculum load',
        icon: BookOpen,
        iconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
        progressBar: false,
      },
      {
        id: 'learners',
        title: 'Active Learners',
        value: stats.learnersCount ?? 0,
        subtext: 'Across all cohorts',
        icon: Users,
        iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400',
        progressBar: false,
      },
      {
        id: 'workload',
        title: 'Teaching Workload',
        value: `${stats.workload ?? 0}%`,
        subtext: stats.workloadTier || (stats.workload > 80 ? 'High capacity' : 'Optimal capacity'),
        icon: Clock,
        iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
        progressBar: true,
        progressVal: stats.workload ?? 0,
      },
      {
        id: 'rating',
        title: 'Faculty Rating',
        value: stats.rating
          ? String(stats.rating).includes('/ 5.0')
            ? stats.rating
            : `${stats.rating} / 5.0`
          : '4.9 / 5.0',
        subtext: `${stats.reviewsCount || 48} student reviews`,
        icon: Star,
        iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
        progressBar: false,
      },
    ];
  } else {
    // General user
    cards = [
      {
        id: 'status',
        title: 'Account Status',
        value: stats.status || 'Active',
        subtext: 'Access privileges active',
        icon: UserCheck,
        iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
        progressBar: false,
      },
      {
        id: 'role',
        title: 'Permission Tier',
        value: stats.role || 'Member',
        subtext: stats.permissionLevel || 'Standard RBAC Scope',
        icon: ShieldCheck,
        iconBg: 'bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400',
        progressBar: false,
      },
      {
        id: 'department',
        title: 'Department / Unit',
        value: stats.department || 'General',
        subtext: 'Organization Division',
        icon: Building,
        iconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
        progressBar: false,
      },
      {
        id: 'activity',
        title: 'Last Active Session',
        value: stats.lastActive || 'Today',
        subtext: stats.loginCount ? `${stats.loginCount} logins this month` : 'Verified session',
        icon: Clock,
        iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
        progressBar: false,
      },
    ];
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            className="surface-card p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-all duration-150 hover:shadow-sm"
          >
            <div className="flex items-center justify-between gap-3 mb-2">
              <span className="text-[12.5px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                {card.title}
              </span>
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="my-1">
              <div className="font-display font-bold text-[24px] tracking-tight text-slate-900 dark:text-slate-100 truncate">
                {card.value}
              </div>

              {card.progressBar && (
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 mt-2.5 overflow-hidden">
                  <div
                    className="bg-blue-600 dark:bg-blue-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, card.progressVal))}%` }}
                  />
                </div>
              )}
            </div>

            <div className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 mt-2 truncate">
              {card.subtext}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ProfileSummaryCards;
