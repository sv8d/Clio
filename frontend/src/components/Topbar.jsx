import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CalendarDays, ChevronDown, ChevronRight, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAcademic } from '../context/AcademicContext';
import { Avatar } from './ui';
import NotificationBell from './NotificationBell';

const LABELS = {
  admin: 'Administration',
  faculty: 'Faculty',
  student: 'Student',
  users: 'User Management',
  courses: 'Courses',
  schedules: 'Class Schedules',
  'lab-schedules': 'Laboratory Schedules',
  attendance: 'Attendance',
  announcements: 'Announcements',
  notifications: 'Notifications',
  settings: 'Settings',
  schedule: 'My Schedule',
};

function useBreadcrumb() {
  const { pathname } = useLocation();
  const segments = pathname.split('/').filter(Boolean);
  const crumbs = segments.map((s) => LABELS[s] || s.replace(/-/g, ' '));
  if (!crumbs.length) return ['Overview'];
  if (crumbs.length === 1) return [crumbs[0], 'Overview'];
  return crumbs;
}

export default function Topbar({ onMenuClick }) {
  const crumbs = useBreadcrumb();
  const { user, logout } = useAuth();
  const { period } = useAcademic();
  const navigate = useNavigate();
  const menuRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menuOpen]);

  const signOut = () => {
    setMenuOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-white px-4 sm:px-6">
      <button type="button" onClick={onMenuClick} aria-label="Open navigation" className="btn-icon lg:hidden">
        <Menu className="h-[18px] w-[18px]" />
      </button>

      <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-sm sm:flex">
        <span className="font-display tracking-[0.12em] text-charcoal">CLIO</span>
        {crumbs.map((crumb, i) => (
          <React.Fragment key={`${crumb}-${i}`}>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-stone/60" />
            <span className={`truncate ${i === crumbs.length - 1 ? 'font-semibold text-charcoal' : 'text-stone'}`}>
              {crumb}
            </span>
          </React.Fragment>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <div className="hidden items-center gap-2 rounded-md border border-line bg-limestone/60 px-3 py-1.5 text-xs font-medium text-stone md:flex" title="Academic context derived from your schedule records">
          <CalendarDays className="h-3.5 w-3.5 text-bronze-dark" strokeWidth={1.7} />
          <span>{period.label}</span>
        </div>

        <NotificationBell />

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label="Open profile menu"
            className="flex items-center gap-2 rounded-md p-1 transition-colors hover:bg-limestone"
          >
            <Avatar firstName={user?.firstName} lastName={user?.lastName} size={32} />
            <span className="hidden text-sm font-semibold text-charcoal lg:block">{user?.firstName}</span>
            <ChevronDown className={`hidden h-3.5 w-3.5 text-stone transition-transform duration-150 lg:block ${menuOpen ? 'rotate-180' : ''}`} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-[calc(100%+12px)] z-50 w-64 overflow-hidden rounded-lg border border-line bg-white shadow-raised">
              <div className="border-b border-line px-4 py-3.5">
                <p className="truncate text-sm font-semibold text-charcoal">{user?.firstName} {user?.lastName}</p>
                <p className="mt-0.5 truncate text-xs text-stone">{user?.email}</p>
                <p className="mt-2 inline-flex rounded bg-sand px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-bronze-dark">
                  {user?.isSuperAdmin ? 'Super Administrator' : user?.role || 'Member'}
                </p>
              </div>
              <button
                type="button"
                onClick={signOut}
                className="flex w-full items-center gap-2.5 px-4 py-3 text-sm font-medium text-stone transition-colors hover:bg-limestone hover:text-terracotta-ink"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.7} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
