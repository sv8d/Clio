import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  Megaphone,
  Pin,
  UserPlus,
  Users,
} from 'lucide-react';
import api from '../../utils/api';
import { useAcademic } from '../../context/AcademicContext';
import {
  Badge,
  EmptyState,
  Metric,
  MetricStrip,
  PageHeader,
  ProgressBar,
  SectionHeader,
  SkeletonRows,
} from '../../components/ui';

const QUICK_ACTIONS = [
  { label: 'Add a user', to: '/admin/users', icon: UserPlus },
  { label: 'Build a timetable', to: '/admin/schedules', icon: CalendarDays },
  { label: 'Review attendance', to: '/admin/attendance', icon: ClipboardCheck },
  { label: 'Publish notice', to: '/admin/announcements', icon: Megaphone },
];

const YEAR_LABELS = { 1: 'First year', 2: 'Second year', 3: 'Third year', 4: 'Fourth year' };

function BarRow({ label, value, max, hint }) {
  const width = max > 0 ? Math.max(2, (value / max) * 100) : 0;
  return (
    <div className="grid grid-cols-[112px_1fr_36px] items-center gap-3 sm:grid-cols-[140px_1fr_44px]">
      <span className="truncate text-xs font-medium text-stone">{label}</span>
      <div className="h-2 overflow-hidden rounded-full bg-parchment">
        <motion.div
          className="h-full rounded-full bg-bronze"
          initial={{ width: 0 }}
          animate={{ width: `${width}%` }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <span className="text-right text-xs font-semibold tabular-nums text-charcoal">{value}</span>
      {hint && <span className="col-span-3 text-[10px] text-stone">{hint}</span>}
    </div>
  );
}

export default function AdminDashboard() {
  const { period } = useAcademic();
  const [data, setData] = useState({ users: [], courses: [], schedules: [], announcements: [] });
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.get('/users'),
      api.get('/courses'),
      api.get('/schedules'),
      api.get('/announcements'),
    ])
      .then(([users, courses, schedules, announcements]) => {
        if (!active) return;
        setData({
          users: users.data || [],
          courses: courses.data || [],
          schedules: schedules.data || [],
          announcements: announcements.data || [],
        });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const courseIds = useMemo(() => data.courses.map((c) => c._id), [data.courses]);

  useEffect(() => {
    if (!courseIds.length) return undefined;
    let active = true;
    Promise.all(
      courseIds.map((id) => api.get(`/attendance/course/${id}`).then((r) => r.data || []).catch(() => []))
    ).then((groups) => {
      if (active) setAttendance(groups.flat());
    });
    return () => { active = false; };
  }, [courseIds]);

  const students = data.users.filter((u) => u.role === 'student').length;
  const faculty = data.users.filter((u) => u.role === 'faculty').length;

  const enrollment = useMemo(() => {
    const byYear = [1, 2, 3, 4].map((year) => ({
      label: YEAR_LABELS[year],
      value: data.users.filter((u) => u.role === 'student' && Number(u.yearLevel) === year).length,
    }));
    const byType = [
      { label: 'Lecture courses', value: data.courses.filter((c) => c.type !== 'laboratory').length },
      { label: 'Laboratory courses', value: data.courses.filter((c) => c.type === 'laboratory').length },
    ];
    return { byYear, byType };
  }, [data.users, data.courses]);

  const attendanceStats = useMemo(() => {
    const count = (status) => attendance.filter((a) => a.status === status).length;
    const present = count('present');
    const late = count('late');
    const total = attendance.length;
    const byDate = new Map();
    attendance.forEach((a) => {
      const key = a.date ? new Date(a.date).toISOString().slice(0, 10) : null;
      if (key) byDate.set(key, (byDate.get(key) || 0) + 1);
    });
    const trend = [...byDate.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([date, value]) => ({
        date: new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        value,
      }));
    return {
      total,
      present,
      late,
      absent: count('absent'),
      excused: count('excused'),
      rate: total ? (((present + late) / total) * 100).toFixed(1) : '0.0',
      trend,
    };
  }, [attendance]);

  const recentActivity = useMemo(() => {
    const items = [
      ...data.users.slice(0, 4).map((u) => ({
        id: `u-${u._id}`,
        icon: UserPlus,
        title: `${u.firstName} ${u.lastName} joined as ${u.role}`,
        date: u.createdAt,
      })),
      ...data.courses.slice(0, 3).map((c) => ({
        id: `c-${c._id}`,
        icon: BookOpen,
        title: `${c.courseCode} · ${c.courseName} added to the catalog`,
        date: c.createdAt,
      })),
      ...data.schedules.slice(0, 3).map((s) => ({
        id: `s-${s._id}`,
        icon: CalendarDays,
        title: `Timetable entry set for ${s.course?.courseCode || 'a course'}`,
        date: s.createdAt,
      })),
    ];
    return items
      .filter((item) => item.date)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 6);
  }, [data.users, data.courses, data.schedules]);

  const maxYear = Math.max(1, ...enrollment.byYear.map((y) => y.value));
  const maxType = Math.max(1, ...enrollment.byType.map((y) => y.value));
  const maxTrend = Math.max(1, ...attendanceStats.trend.map((t) => t.value));

  return (
    <>
      <PageHeader
        title="Institutional Overview"
        description={`A consolidated view of people, courses and attendance for ${period.label}.`}
        action={
          <Link to="/admin/announcements" className="btn-primary">
            <Megaphone className="h-4 w-4" /> Publish an announcement
          </Link>
        }
      />

      {loading ? (
        <div className="surface p-6"><SkeletonRows rows={6} /></div>
      ) : (
        <div className="space-y-7">
          <MetricStrip>
            <Metric label="Students" value={students} hint="Enrolled in the institution" icon={GraduationCap} />
            <Metric label="Faculty" value={faculty} hint="Teaching members" icon={Users} />
            <Metric label="Courses" value={data.courses.length} hint="In the current catalog" icon={BookOpen} />
            <Metric label="Timetable entries" value={data.schedules.length} hint="Across all programs" icon={CalendarDays} />
          </MetricStrip>

          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <section className="surface p-6">
              <SectionHeader title="Enrollment & attendance" description="Distributions drawn from current records." />
              <div className="mt-6 grid gap-8 md:grid-cols-2">
                <div>
                  <h3 className="mb-4 text-xs font-semibold text-charcoal">Students by year level</h3>
                  <div className="space-y-3.5">
                    {enrollment.byYear.map((row) => (
                      <BarRow key={row.label} label={row.label} value={row.value} max={maxYear} />
                    ))}
                  </div>
                  <h3 className="mb-4 mt-7 text-xs font-semibold text-charcoal">Catalog composition</h3>
                  <div className="space-y-3.5">
                    {enrollment.byType.map((row) => (
                      <BarRow key={row.label} label={row.label} value={row.value} max={maxType} />
                    ))}
                  </div>
                </div>

                <div className="border-t border-line pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0">
                  <h3 className="mb-1 text-xs font-semibold text-charcoal">Attendance trend</h3>
                  <p className="mb-6 text-xs text-stone">Marked sessions on the seven most recent recorded dates.</p>
                  {attendanceStats.trend.length ? (
                    <div className="flex h-32 items-end gap-2">
                      {attendanceStats.trend.map((point, i) => (
                        <div key={point.date} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                          <motion.div
                            className="w-full rounded-t-sm bg-bronze/80"
                            initial={{ height: 0 }}
                            animate={{ height: `${Math.max(8, (point.value / maxTrend) * 100)}%` }}
                            transition={{ duration: 0.5, delay: i * 0.035, ease: [0.22, 1, 0.36, 1] }}
                            title={`${point.value} records`}
                          />
                          <span className="whitespace-nowrap text-[10px] text-stone">{point.date}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState title="No attendance data yet" description="Trends appear once attendance is marked." />
                  )}
                </div>
              </div>
            </section>

            <section className="surface p-6">
              <SectionHeader title="Attendance summary" description="Institutional record counts." />
              <div className="mt-6 flex items-end gap-3">
                <span className="font-display text-5xl leading-none text-charcoal">{attendanceStats.rate}%</span>
                <span className="pb-1 text-xs text-stone">marked present or late</span>
              </div>
              <div className="mt-4"><ProgressBar value={attendanceStats.rate} /></div>
              <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-5">
                {[
                  ['Present', attendanceStats.present, 'sage'],
                  ['Late', attendanceStats.late, 'ochre'],
                  ['Absent', attendanceStats.absent, 'terracotta'],
                  ['Excused', attendanceStats.excused, 'mist'],
                ].map(([label, value, tone]) => (
                  <div key={label}>
                    <dt className="text-xs text-stone">{label}</dt>
                    <dd className="mt-1 flex items-center gap-2 text-lg font-semibold tabular-nums text-charcoal">
                      {value}
                      <Badge tone={tone}>{attendanceStats.total ? `${Math.round((value / attendanceStats.total) * 100)}%` : '0%'}</Badge>
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 text-xs text-stone">
                Based on {attendanceStats.total} attendance records across {data.courses.length} courses.
              </p>
            </section>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <section className="surface">
              <div className="border-b border-line px-6 py-5">
                <SectionHeader title="Recent activity" description="The latest changes across the institution." />
              </div>
              {recentActivity.length === 0 ? (
                <EmptyState title="No activity yet" description="Institutional changes will appear here." />
              ) : (
                <ul className="divide-y divide-line/70">
                  {recentActivity.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.id} className="flex items-center gap-3 px-6 py-3.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-sand/50">
                          <Icon className="h-4 w-4 text-bronze-dark" strokeWidth={1.7} />
                        </span>
                        <p className="min-w-0 flex-1 truncate text-sm text-charcoal">{item.title}</p>
                        <time className="shrink-0 text-[11px] text-stone">
                          {new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </time>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="surface">
              <div className="flex items-center justify-between border-b border-line px-6 py-5">
                <SectionHeader title="Announcements" />
                <Link to="/admin/announcements" className="flex items-center gap-1 text-xs font-semibold text-bronze-dark hover:underline">
                  All <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              {data.announcements.length === 0 ? (
                <EmptyState title="Nothing posted" description="Published notices will appear here." />
              ) : (
                <ul className="divide-y divide-line/70">
                  {data.announcements.slice(0, 3).map((a) => (
                    <li key={a._id} className="px-6 py-4">
                      <div className="flex items-start gap-2">
                        <p className="flex-1 text-sm font-semibold leading-snug text-charcoal">{a.title}</p>
                        {a.isPinned && <Pin className="h-3.5 w-3.5 shrink-0 text-bronze-dark" />}
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-stone">{a.content}</p>
                      <p className="mt-2 text-[11px] text-stone">
                        {a.author ? `${a.author.firstName} ${a.author.lastName}` : 'Institution'} ·{' '}
                        {a.createdAt ? new Date(a.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-stone">Quick actions</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {QUICK_ACTIONS.map(({ label, to, icon: Icon }) => (
                <Link
                  key={label}
                  to={to}
                  className="surface-interactive flex items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold text-charcoal"
                >
                  <span className="flex items-center gap-3"><Icon className="h-4 w-4 text-bronze-dark" strokeWidth={1.7} />{label}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-stone" />
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
