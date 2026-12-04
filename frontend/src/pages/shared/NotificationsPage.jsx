import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bell,
  BellOff,
  BookOpen,
  CalendarClock,
  CalendarPlus,
  CheckCheck,
  ChevronRight,
  ClipboardCheck,
  Megaphone,
  Trash2,
  UserCheck,
  UserCog,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { EmptyState, PageHeader, SkeletonRows } from '../../components/ui';
import api from '../../utils/api';
import toast from 'react-hot-toast';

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
  if (Number.isNaN(seconds) || seconds < 0) return '';
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes, countRes] = await Promise.all([
        api.get('/notifications', { params: { limit: 50 } }),
        api.get('/notifications/unread-count'),
      ]);
      const list = Array.isArray(listRes.data)
        ? listRes.data
        : Array.isArray(listRes.data?.notifications)
          ? listRes.data.notifications
          : [];
      setNotifications(list);
      setUnread(Number(countRes.data?.count) || 0);
    } catch (err) {
      setNotifications([]);
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const markRead = async (n) => {
    if (!n.isRead) {
      setNotifications((items) =>
        items.map((item) => (item._id === n._id ? { ...item, isRead: true } : item))
      );
      setUnread((count) => Math.max(0, count - 1));
      api.put(`/notifications/${n._id}/read`).catch(() => {});
    }
    if (n.link) navigate(n.link);
  };

  const markAllRead = async () => {
    setNotifications((items) => items.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
    try {
      await api.put('/notifications/mark-all-read');
      toast.success('All notifications marked as read');
    } catch (err) {
      toast.error('Could not update notifications');
    }
  };

  const remove = async (n, e) => {
    e.stopPropagation();
    setNotifications((items) => items.filter((item) => item._id !== n._id));
    if (!n.isRead) setUnread((count) => Math.max(0, count - 1));
    api.delete(`/notifications/${n._id}`).catch(() => {
      toast.error('Failed to delete notification');
    });
  };

  const visible = useMemo(
    () => (filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications),
    [notifications, filter]
  );

  const tabs = [
    { key: 'all', label: 'All', count: notifications.length },
    { key: 'unread', label: 'Unread', count: unread },
  ];

  return (
    <>
      <PageHeader
        title="Notifications"
        description="A record of the latest changes to your courses, schedule, and enrollments."
        action={
          unread > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="btn btn-secondary"
            >
              <CheckCheck className="h-4 w-4" />
              Mark all read
            </button>
          )
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-md border border-line bg-white p-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-sm px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filter === tab.key
                  ? 'bg-charcoal text-white'
                  : 'text-stone hover:text-charcoal'
              }`}
            >
              {tab.label}
              <span
                className={`ml-1.5 ${
                  filter === tab.key ? 'text-limestone/80' : 'text-stone/70'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {unread > 0 && (
          <span className="badge-bronze">
            <Bell className="h-3 w-3" />
            {unread} unread
          </span>
        )}
      </div>

      {loading ? (
        <div className="surface p-6">
          <SkeletonRows rows={6} />
        </div>
      ) : visible.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={filter === 'unread' ? CheckCheck : BellOff}
            title={
              filter === 'unread'
                ? 'All caught up'
                : 'No notifications yet'
            }
            description={
              filter === 'unread'
                ? 'Every notification has been read.'
                : 'Updates about schedules, instructors, and enrollments will appear here.'
            }
          />
        </div>
      ) : (
        <div className="surface overflow-hidden">
          <ul className="divide-y divide-line">
            {visible.map((n, i) => {
              const Icon = TYPE_ICONS[n.type] || Bell;
              const isUnread = !n.isRead;
              return (
                <motion.li
                  key={n._id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.03, 0.24), duration: 0.25 }}
                  className={isUnread ? 'bg-bronze-pale/40' : ''}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => markRead(n)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') markRead(n);
                    }}
                    className="group flex cursor-pointer items-start gap-4 px-5 py-4 transition-colors hover:bg-limestone/70"
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${
                        isUnread
                          ? 'border-bronze/35 bg-bronze-pale text-bronze-dark'
                          : 'border-line bg-sand/60 text-stone'
                      }`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.7} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p
                          className={`truncate text-sm ${
                            isUnread ? 'font-semibold text-charcoal' : 'font-medium text-stone'
                          }`}
                        >
                          {n.title}
                        </p>
                        {isUnread && (
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-bronze"
                            aria-label="Unread"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-stone">
                        {n.message}
                      </p>
                      <p className="mt-1.5 text-[11px] text-stone/80">{timeAgo(n.createdAt)}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        aria-label="Delete notification"
                        onClick={(e) => remove(n, e)}
                        className="rounded-md p-1.5 text-stone/50 opacity-0 transition-opacity hover:bg-terracotta/20 hover:text-terracotta-ink focus:opacity-100 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      {n.link && (
                        <ChevronRight
                          className="h-4 w-4 text-stone/50 transition-transform group-hover:translate-x-0.5"
                          strokeWidth={1.7}
                        />
                      )}
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}
