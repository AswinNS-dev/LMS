import React from 'react';

export const ProfileTabs = ({ tabs = [], activeTab, onTabChange }) => {
  return (
    <div className="border-b border-slate-200 dark:border-slate-800 -mb-px">
      <nav
        className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar py-1"
        aria-label="Profile navigation tabs"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              style={{
                background: isActive ? undefined : 'transparent',
                borderTop: 'none',
                borderLeft: 'none',
                borderRight: 'none',
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-[13px] font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap rounded-t-xl border-b-2 ${
                isActive
                  ? 'border-blue-600 dark:border-blue-500 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              {Icon && (
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
              )}
              <span>{tab.label}</span>

              {tab.count !== undefined && tab.count !== null && (
                <span
                  className={`ml-0.5 px-2 py-0.5 text-[10.5px] font-bold rounded-full transition-colors ${
                    isActive
                      ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default ProfileTabs;
