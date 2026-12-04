import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  CalendarClock,
  CalendarPlus,
  Check,
  ClipboardCheck,
  Megaphone,
  Trash2,
  UserCheck,
  UserCog,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { EmptyState, Skeleton } from './ui';

const TYPE_ICONS = {
  schedule_changed: CalendarClock,
  schedule_created: CalendarPlus,
  instructor_assigned: UserCheck,
  instructor_changed: UserCog,
  announcement: Megaphone,
  attendance_marked: ClipboardCheck,
  enrollment: UserPlus,
  unenrollment: UserMinus,
  course_updated: BookOpen,
};

function timeAgo(date) {
  if (!date) return '';
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (Number.isNaN(seconds)) return '';
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const panelRef = useRef(null);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadUnread = () => {
    api.get('/notifications/unread-count')
      .then(({ data }) => setUnread(data.count || 0))
      .catch(() => {});
  };

  useEffect(() => {
    if (!user) return undefined;
    loadUnread();
    const timer = setInterval(loadUnread, 30000);
    return () => clearInterval(timer);
  }, [user?._id]);

  useEffect(() => {
    if (!open) return undefined;
    setLoading(true);
    api.get('/notifications')
      .then(({ data }) => setNotifications(Array.isArray(data) ? data : []))
      .catch(() => setNotifications([]))
      .finally(() => setLoading(false));
    const onDown = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const markRead = async (notification, event) => {
    event?.stopPropagation();
    if (!notification.isRead) {
      await api.put(`/notifications/${notification._id}/read`).catch(() => {});
      setNotifications((items) => items.map((n) => (n._id === notification._id ? { ...n, isRead: true } : n)));
      setUnread((count) => Math.max(0, count - 1));
    }
    if (notification.link) {
      setOpen(false);
      navigate(notification.link);
    }
  };

  const markAll = async () => {
    await api.put('/notifications/mark-all-read').catch(() => {});
    setNotifications((items) => items.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
  };

  const remove = async (notification, event) => {
    event.stopPropagation();
    await api.delete(`/notifications/${notification._id}`).catch(() => {});
    setNotifications((items) => items.filter((n) => n._id !== notification._id));
    if (!notification.isRead) setUnread((count) => Math.max(0, count - 1));
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
        className={`btn-icon relative ${open ? 'border-bronze text-bronze-dark' : ''}`}
      >
        <Bell className="h-[18px] w-[18px]" strokeWidth={1.7} />
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-terracotta-ink px-1 text-[10px] font-bold leading-[16px] text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+12px)] z-50 w-[min(380px,calc(100vw-32px))] overflow-hidden rounded-lg border border-line bg-white shadow-raised">
          <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
            <div>
              <h3 className="font-display text-lg leading-none text-charcoal">Notifications</h3>
              <p className="mt-1 text-[11px] text-stone">{unread ? `${unread} unread` : 'All caught up'}</p>
            </div>
            {unread > 0 && (
              <button type="button" onClick={markAll} className="flex items-center gap-1.5 text-xs font-semibold text-bronze-dark transition-opacity hover:opacity-70">
                <Check className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[360px] overflow-y-auto">
            {loading ? (
              <div className="space-y-4 p-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            ) : notifications.length === 0 ? (
              <EmptyState icon={Bell} title="No notifications" description="Updates about your courses and schedule will appear here." />
            ) : (
              notifications.map((n) => {
                const Icon = TYPE_ICONS[n.type] || Bell;
                return (
                  <div
                    key={n._id}
                    role="button"
                    tabIndex={0}
                    onClick={() => markRead(n)}
                    onKeyDown={(e) => { if (e.key === 'Enter') markRead(n); }}
                    className={`group flex cursor-pointer gap-3 border-b border-line/70 px-4 py-3.5 transition-colors last:border-0 hover:bg-limestone/70 ${
                      n.isRead ? '' : 'bg-bronze-pale/40'
                    }`}
                  >
                    <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${n.isRead ? 'border-line bg-sand/60 text-stone' : 'border-bronze/30 bg-bronze-pale text-bronze-dark'}`}>
                      <Icon className="h-4 w-4" strokeWidth={1.7} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className={`truncate text-[13px] ${n.isRead ? 'font-medium text-stone' : 'font-semibold text-charcoal'}`}>{n.title}</p>
                        {!n.isRead && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-bronze" />}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-stone">{n.message}</p>
                      <p className="mt-1 text-[10px] text-stone/80">{timeAgo(n.createdAt)}</p>
                    </div>
                    <button
                      type="button"
                      aria-label="Delete notification"
                      onClick={(e) => remove(n, e)}
                      className="self-start rounded p-1 text-stone/60 opacity-0 transition-opacity hover:text-terracotta-ink group-hover:opacity-100 focus:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate(`/${user?.role}/notifications`);
            }}
            className="w-full border-t border-line bg-limestone/40 py-3 text-center text-xs font-semibold text-bronze-dark transition-colors hover:bg-limestone"
          >
            View all notifications
          </button>
        </div>
      )}
    </div>
  );
}
