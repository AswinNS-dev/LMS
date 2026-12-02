import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpen,
  Bot,
  ClipboardList,
  LayoutDashboard,
  Settings,
  Sparkles,
  TrendingUp,
  UserRound,
} from 'lucide-react';
import {
 Bookmark,
 CalendarDays,
 CalendarRange,
 FileText,
 FolderOpen,
 Layers,
 Medal,
 MessageSquare,
 Target,
 Trophy,
} from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';

const LEARNING_NAV = [
  { to: '/learner/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/learner/courses', label: 'My Courses', icon: BookOpen },
  { to: '/learner/assessments', label: 'Assessments', icon: ClipboardList },
  { to: '/learner/progress', label: 'Progress', icon: TrendingUp },
  { to: '/learner/recommendations', label: 'Recommendations', icon: Sparkles },
  { to: '/learner/ai-assistant', label: 'AI Assistant', icon: Bot },
  { to: '/learner/certificates', label: 'Certificates', icon: Award },
];

const STUDY_NAV = [
 { to: '/learner/study-planner', label: 'Study Planner', icon: CalendarDays },
 { to: '/learner/calendar', label: 'Calendar', icon: CalendarRange },
 { to: '/learner/notes', label: 'My Notes', icon: FileText },
 { to: '/learner/bookmarks', label: 'Bookmarks', icon: Bookmark },
 { to: '/learner/flashcards', label: 'Flashcards', icon: Layers },
 { to: '/learner/practice', label: 'Practice Zone', icon: Target },
 { to: '/learner/discussions', label: 'Discussions', icon: MessageSquare },
 { to: '/learner/achievements', label: 'Achievements', icon: Medal },
 { to: '/learner/leaderboard', label: 'Leaderboard', icon: Trophy },
 { to: '/learner/documents', label: 'Documents', icon: FolderOpen },
];

const ACCOUNT_NAV = [
  { to: '/learner/notifications', label: 'Notifications', icon: Bell, badge: true },
  { to: '/learner/profile', label: 'Profile', icon: UserRound },
  { to: '/learner/settings', label: 'Settings', icon: Settings },
];

function NavItem({ item, onNavigate, collapsed, unreadCount }) {
  const Icon = item.icon;
  const location = useLocation();
  const showBadge = item.badge && unreadCount > 0;
  const quizSectionActive =
    item.to === '/learner/assessments' && location.pathname.startsWith('/learner/quizzes');

  return (
    <li>
      <NavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        className={({ isActive }) =>
          'lr-nav__link' + (isActive || quizSectionActive ? ' is-active' : '')
        }
        title={collapsed ? item.label : undefined}
      >
        <span className="lr-nav__icon" aria-hidden="true">
          <Icon size={19} strokeWidth={1.9} />
        </span>
        <span className="lr-nav__label">{item.label}</span>
        {showBadge ? (
          <span className="lr-nav__badge" aria-label={unreadCount + ' unread notifications'}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </NavLink>
    </li>
  );
}

export function Sidebar({ collapsed, mobileOpen, onNavigate, unreadCount }) {
  const { user, organization } = useAuth();

  return (
    <>
      <div
        className={'lr-sidebar-scrim' + (mobileOpen ? ' is-visible' : '')}
        onClick={onNavigate}
        aria-hidden="true"
      />
      <aside
        className={'lr-sidebar' + (collapsed ? ' is-collapsed' : '') + (mobileOpen ? ' is-mobile-open' : '')}
        aria-label="Learner navigation"
      >
        <NavLink to="/learner/dashboard" className="lr-brand" onClick={onNavigate}>
          <span className="lr-brand__mark" aria-hidden="true">T</span>
          <span className="lr-brand__text">
            <span className="lr-brand__name">TETRAVATE</span>
            <span className="lr-brand__sub">Learner Portal</span>
          </span>
        </NavLink>

        <nav className="lr-nav" aria-label="Learning">
          <p className="lr-nav__section">Learning</p>
          <ul className="lr-nav__list">
            {LEARNING_NAV.map((item) => (
              <NavItem
                key={item.to}
                item={item}
                onNavigate={onNavigate}
                collapsed={collapsed}
                unreadCount={unreadCount}
              />
            ))}
          </ul>

          <p className="lr-nav__section">Study tools</p>
 <ul className="lr-nav__list">
 {STUDY_NAV.map((item) => (
 <NavItem
 key={item.to}
 item={item}
 onNavigate={onNavigate}
 collapsed={collapsed}
 unreadCount={unreadCount}
 />
 ))}
 </ul>

 <p className="lr-nav__section">Account</p>
          <ul className="lr-nav__list">
            {ACCOUNT_NAV.map((item) => (
              <NavItem
                key={item.to}
                item={item}
                onNavigate={onNavigate}
                collapsed={collapsed}
                unreadCount={unreadCount}
              />
            ))}
          </ul>
        </nav>

        <div className="lr-sidebar__footer">
          <div className="lr-org-card">
            <span className="lr-org-card__badge" aria-hidden="true">
              {(organization?.name || 'T').charAt(0).toUpperCase()}
            </span>
            <div className="lr-org-card__text">
              <span className="lr-org-card__name">{organization?.name || 'Your organization'}</span>
              <span className="lr-org-card__role">{user?.role === 'LEARNER' ? 'Learner' : user?.role}</span>
            </div>
          </div>
          <p className="lr-sidebar__version">TETRAVATE LMS · V1.0</p>
        </div>
      </aside>
    </>
  );
}
