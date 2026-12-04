import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Settings,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ClioMonogram, ClioWordmark } from './Brand';
import { Avatar } from './ui';

const ADMIN_NAV = [
  {
    label: 'Workspace',
    items: [{ label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Management',
    items: [{ label: 'User Management', to: '/admin/users', icon: Users, permission: 'users' }],
    group: {
      label: 'Academics',
      icon: BookOpen,
      items: [
        { label: 'Courses', to: '/admin/courses', icon: BookOpen, permission: 'courses' },
        { label: 'Class Schedules', to: '/admin/schedules', icon: CalendarDays, permission: 'schedules' },
        { label: 'Lab Schedules', to: '/admin/lab-schedules', icon: FlaskConical, permission: 'lab-schedules' },
        { label: 'Attendance', to: '/admin/attendance', icon: ClipboardCheck, permission: 'attendance' },
      ],
    },
  },
  {
    label: 'Communication',
    items: [
      { label: 'Announcements', to: '/admin/announcements', icon: Megaphone, permission: 'announcements' },
      { label: 'Notifications', to: '/admin/notifications', icon: Bell },
    ],
  },
  {
    label: 'System',
    items: [{ label: 'Settings', to: '/admin/settings', icon: Settings }],
  },
];

const FACULTY_NAV = [
  { label: 'Workspace', items: [{ label: 'Overview', to: '/faculty', icon: LayoutDashboard, end: true }] },
  {
    label: 'Teaching',
    items: [
      { label: 'My Courses', to: '/faculty/courses', icon: BookOpen },
      { label: 'Attendance', to: '/faculty/attendance', icon: ClipboardCheck },
    ],
  },
  {
    label: 'Communication',
    items: [
      { label: 'Announcements', to: '/faculty/announcements', icon: Megaphone },
      { label: 'Notifications', to: '/faculty/notifications', icon: Bell },
    ],
  },
];

const STUDENT_NAV = [
  { label: 'Workspace', items: [{ label: 'Overview', to: '/student', icon: LayoutDashboard, end: true }] },
  {
    label: 'Academics',
    items: [
      { label: 'My Courses', to: '/student/courses', icon: BookOpen },
      { label: 'My Schedule', to: '/student/schedule', icon: CalendarDays },
      { label: 'My Attendance', to: '/student/attendance', icon: ClipboardList },
    ],
  },
  {
    label: 'Communication',
    items: [
      { label: 'Announcements', to: '/student/announcements', icon: Megaphone },
      { label: 'Notifications', to: '/student/notifications', icon: Bell },
    ],
  },
];

function NavItem({ item, collapsed, nested = false, onNavigate }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 rounded-md text-sm transition-colors duration-150 ${
          nested ? 'py-2 pl-4 pr-3' : 'px-3 py-2.5'
        } ${collapsed ? 'justify-center px-0' : ''} ${
          isActive
            ? 'bg-bronze-pale font-semibold text-bronze-dark'
            : 'font-medium text-stone hover:bg-limestone hover:text-charcoal'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-bronze-dark' : 'text-stone group-hover:text-charcoal'}`}
            strokeWidth={1.7}
          />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </>
      )}
    </NavLink>
  );
}

export function SidebarContent({ collapsed = false, onNavigate, compact = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [academicsOpen, setAcademicsOpen] = useState(true);

  const sections = user?.role === 'admin' ? ADMIN_NAV : user?.role === 'faculty' ? FACULTY_NAV : STUDENT_NAV;
  const canSee = (item) => {
    if (user?.role !== 'admin' || user?.isSuperAdmin || !item.permission) return true;
    return (user.permissions || []).includes(item.permission);
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-full flex-col bg-white">
      <div className={`flex h-[76px] shrink-0 items-center border-b border-line ${collapsed ? 'justify-center px-2' : 'px-5'}`}>
        {collapsed ? (
          <ClioMonogram size={36} />
        ) : (
          <ClioWordmark size="sm" />
        )}
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-5" aria-label="Main navigation">
        {sections.map((section) => {
          const visibleItems = (section.items || []).filter(canSee);
          const visibleGroup = section.group
            ? { ...section.group, items: section.group.items.filter(canSee) }
            : null;
          const GroupIcon = visibleGroup?.icon;
          if (!visibleItems.length && !(visibleGroup && visibleGroup.items.length)) return null;

          return (
            <div key={section.label} className="mb-6 last:mb-0">
              {!collapsed && (
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-stone/70">
                  {section.label}
                </p>
              )}
              {collapsed && <div className="mx-auto mb-3 h-px w-8 bg-line" />}
              <div className="space-y-0.5">
                {visibleItems.map((item) => (
                  <NavItem key={item.to} item={item} collapsed={collapsed} onNavigate={onNavigate} />
                ))}

                {visibleGroup && visibleGroup.items.length > 0 && (
                  <>
                    {collapsed ? (
                      visibleGroup.items.map((item) => (
                        <NavItem key={item.to} item={item} collapsed onNavigate={onNavigate} />
                      ))
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setAcademicsOpen((v) => !v)}
                          className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-stone transition-colors duration-150 hover:bg-limestone hover:text-charcoal"
                          aria-expanded={academicsOpen}
                        >
                          <GroupIcon className="h-[18px] w-[18px] shrink-0 text-stone" strokeWidth={1.7} />
                          <span className="flex-1 text-left">{visibleGroup.label}</span>
                          <motion.span animate={{ rotate: academicsOpen ? 180 : 0 }} transition={{ duration: 0.18 }}>
                            <ChevronDown className="h-3.5 w-3.5" />
                          </motion.span>
                        </button>
                        <AnimatePresence initial={false}>
                          {academicsOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                              className="overflow-hidden"
                            >
                              <div className="ml-[25px] border-l border-line pl-2">
                                {visibleGroup.items.map((item) => (
                                  <NavItem key={item.to} item={item} collapsed={false} nested onNavigate={onNavigate} />
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-line p-3">
        <div className={`mb-2 flex items-center gap-3 rounded-md px-2 py-2 ${collapsed ? 'justify-center' : ''}`}>
          <Avatar firstName={user?.firstName} lastName={user?.lastName} size={32} />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-charcoal">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="truncate text-[11px] capitalize text-stone">{user?.role || 'Member'}</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? 'Sign out' : undefined}
          className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-stone transition-colors duration-150 hover:bg-limestone hover:text-terracotta-ink ${
            collapsed ? 'justify-center px-0' : ''
          }`}
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" strokeWidth={1.7} />
          {!collapsed && <span>Sign out</span>}
        </button>
        {!compact && <span className="sr-only">CLIO navigation</span>}
      </div>
    </div>
  );
}

export default function Sidebar({ open, setOpen }) {
  return (
    <div className="relative hidden h-full shrink-0 lg:block">
      <motion.aside
        animate={{ width: open ? 248 : 76 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="h-full overflow-hidden border-r border-line"
      >
        <SidebarContent collapsed={!open} />
      </motion.aside>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Collapse sidebar' : 'Expand sidebar'}
        className="absolute right-0 top-[90px] z-10 flex h-6 w-6 translate-x-1/2 items-center justify-center rounded-full border border-line bg-white text-stone shadow-hairline transition-colors hover:text-charcoal"
      >
        {open ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}
