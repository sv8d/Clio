import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  Clock,
  MapPin,
  Megaphone,
  Pin,
  Users,
} from 'lucide-react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';
import {
  Badge,
  EmptyState,
  Metric,
  MetricStrip,
  PageHeader,
  SectionHeader,
  SkeletonRows,
} from '../../components/ui';

const time = (value) => {
  if (!value) return '—';
  const [h, m] = value.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${String(m || 0).padStart(2, '0')} ${suffix}`;
};

const dateKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function FacultyDashboard() {
  const { user } = useAuth();
  const { period } = useAcademic();
  const [courses, setCourses] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [marked, setMarked] = useState({});
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([api.get('/courses'), api.get('/schedules'), api.get('/announcements')])
      .then(([c, s, a]) => {
        if (!active) return;
        const mine = (c.data || []).filter((course) => course.faculty?._id === user?._id);
        setCourses(mine);
        const ids = new Set(mine.map((course) => course._id));
        setSchedules((s.data || []).filter((item) => ids.has(item.course?._id)));
        setAnnouncements(a.data || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user?._id]);

  const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const todayIso = dateKey();

  const todayClasses = useMemo(
    () => schedules.filter((s) => s.day === todayName).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || '')),
    [schedules, todayName]
  );

  const upcoming = useMemo(() => {
    const now = new Date();
    const current = now.getHours() * 60 + now.getMinutes();
    const todayIndex = dayOrder.indexOf(todayName);
    return schedules
      .map((s) => {
        const [h, m] = (s.startTime || '00:00').split(':').map(Number);
        const diff = dayOrder.indexOf(s.day) - todayIndex;
        return { ...s, sortKey: diff * 1440 + h * 60 + m - (diff === 0 ? current : 0) };
      })
      .filter((s) => s.sortKey > 0)
      .sort((a, b) => a.sortKey - b.sortKey)
      .slice(0, 5);
  }, [schedules, todayName]);

  useEffect(() => {
    if (!todayClasses.length) return undefined;
    let active = true;
    Promise.all(
      todayClasses.map((s) =>
        api.get(`/attendance/course/${s.course?._id}`, { params: { date: todayIso } })
          .then((r) => ({ id: s.course?._id, records: r.data || [] }))
          .catch(() => ({ id: s.course?._id, records: [] }))
      )
    ).then((results) => {
      if (active) setMarked(Object.fromEntries(results.map((r) => [r.id, r.records.length])));
    });
    return () => { active = false; };
  }, [todayClasses, todayIso]);

  useEffect(() => {
    if (!courses.length) return undefined;
    let active = true;
    Promise.all(
      courses.map((c) => api.get(`/attendance/course/${c._id}`).then((r) => r.data || []).catch(() => []))
    ).then((groups) => {
      if (active) setAttendance(groups.flat());
    });
    return () => { active = false; };
  }, [courses]);

  const totalStudents = courses.reduce((sum, c) => sum + (c.students?.length || 0), 0);
  const attendanceRate = attendance.length
    ? (((attendance.filter((a) => a.status === 'present' || a.status === 'late').length) / attendance.length) * 100).toFixed(1)
    : '0.0';

  return (
    <>
      <PageHeader
        title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${user?.firstName || 'Colleague'}`}
        description={`Your teaching workspace for ${period.label}. ${todayName} is today.`}
        action={
          <Link to="/faculty/attendance" className="btn-primary">
            <ClipboardCheck className="h-4 w-4" /> Mark attendance
          </Link>
        }
      />

      {loading ? (
        <div className="surface p-6"><SkeletonRows rows={6} /></div>
      ) : (
        <div className="space-y-7">
          <MetricStrip>
            <Metric label="Assigned courses" value={courses.length} hint="In the current catalog" icon={BookOpen} />
            <Metric label="Classes today" value={todayClasses.length} hint={todayName} icon={CalendarCheck} />
            <Metric label="Students taught" value={totalStudents} hint="Across your courses" icon={Users} />
            <Metric label="Attendance rate" value={`${attendanceRate}%`} hint={`${attendance.length} records marked`} icon={ClipboardCheck} />
          </MetricStrip>

          <section className="surface overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-5">
              <SectionHeader title="Today's classes" description={`${todayClasses.length} scheduled session${todayClasses.length === 1 ? '' : 's'} for ${todayName}.`} />
              <span className="inline-flex items-center gap-2 rounded-md border border-line bg-limestone/60 px-3 py-1.5 text-xs font-medium text-stone">
                <Clock className="h-3.5 w-3.5 text-bronze-dark" /> {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            </div>

            {todayClasses.length === 0 ? (
              <EmptyState icon={CalendarCheck} title="No classes today" description="Your teaching schedule is clear for today." />
            ) : (
              <ul className="divide-y divide-line/70">
                {todayClasses.map((s) => {
                  const course = s.course || {};
                  const isMarked = (marked[course._id] || 0) > 0;
                  const params = new URLSearchParams({ course: course._id || '', date: todayIso });
                  return (
                    <li key={s._id} className="grid gap-4 px-6 py-5 sm:grid-cols-[96px_1fr_auto] sm:items-center">
                      <div className="flex items-center gap-3 sm:block">
                        <span className="text-sm font-semibold tabular-nums text-charcoal">{time(s.startTime)}</span>
                        <span className="text-xs text-stone sm:mt-0.5 sm:block">to {time(s.endTime)}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-charcoal">{course.courseCode || 'Course'}</span>
                          {course.type === 'laboratory' && <Badge tone="mist">Laboratory</Badge>}
                        </div>
                        <p className="mt-0.5 truncate text-sm text-stone">{course.courseName || 'Untitled course'}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone">
                          <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-bronze-dark" />{s.room || 'Room TBA'}</span>
                          <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-bronze-dark" />{course.students?.length || 0} enrolled</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 sm:justify-end">
                        <Badge tone={isMarked ? 'sage' : 'ochre'}>{isMarked ? 'Attendance marked' : 'Awaiting attendance'}</Badge>
                        <Link to={`/faculty/attendance?${params.toString()}`} className="btn-secondary h-9 px-3 text-xs">
                          Mark <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="surface p-6">
              <SectionHeader title="Upcoming teaching schedule" description="Your next sessions after today." />
              {upcoming.length === 0 ? (
                <EmptyState icon={Clock} title="Nothing upcoming" description="No further sessions are scheduled." />
              ) : (
                <ul className="mt-5 divide-y divide-line/70">
                  {upcoming.map((s) => (
                    <li key={s._id} className="flex items-center gap-4 py-3.5 first:pt-0">
                      <div className="w-20 shrink-0">
                        <p className="text-xs font-semibold text-charcoal">{s.day.slice(0, 3)}</p>
                        <p className="mt-0.5 text-[11px] tabular-nums text-stone">{time(s.startTime)}</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-charcoal">{s.course?.courseCode || 'Course'} · {s.course?.courseName || 'Untitled'}</p>
                        <p className="mt-0.5 text-xs text-stone">{s.room || 'Room TBA'}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="surface p-6">
              <SectionHeader title="Recent attendance" description="Marked sessions across your courses." />
              {attendance.length === 0 ? (
                <EmptyState icon={ClipboardCheck} title="No records yet" description="Attendance you mark will be summarized here." />
              ) : (
                <>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {[
                      ['Present', attendance.filter((a) => a.status === 'present').length, 'sage'],
                      ['Late', attendance.filter((a) => a.status === 'late').length, 'ochre'],
                      ['Absent', attendance.filter((a) => a.status === 'absent').length, 'terracotta'],
                      ['Excused', attendance.filter((a) => a.status === 'excused').length, 'mist'],
                    ].map(([label, value, tone]) => (
                      <Badge key={label} tone={tone}>{label} · {value}</Badge>
                    ))}
                  </div>
                  <ul className="mt-6 divide-y divide-line/70">
                    {attendance.slice(-4).reverse().map((a) => (
                      <li key={a._id} className="flex items-center gap-3 py-3 text-sm first:pt-0">
                        <span className="flex-1 truncate text-charcoal">
                          {a.student ? `${a.student.firstName} ${a.student.lastName}` : 'Student'}
                        </span>
                        <span className="truncate text-xs text-stone">{a.course?.courseCode || ''}</span>
                        <Badge tone={{ present: 'sage', late: 'ochre', absent: 'terracotta', excused: 'mist' }[a.status] || 'neutral'}>
                          {a.status}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          </div>

          <section className="surface">
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <SectionHeader title="Announcements" description="Notices addressed to faculty." />
              <Link to="/faculty/announcements" className="flex items-center gap-1 text-xs font-semibold text-bronze-dark hover:underline">
                All <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {announcements.length === 0 ? (
              <EmptyState icon={Megaphone} title="No announcements" description="Institutional notices will appear here." />
            ) : (
              <ul className="divide-y divide-line/70">
                {announcements.slice(0, 3).map((a) => (
                  <li key={a._id} className="flex items-start gap-3 px-6 py-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-charcoal">{a.title}</p>
                        {a.isPinned && <Pin className="h-3.5 w-3.5 shrink-0 text-bronze-dark" />}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone">{a.content}</p>
                    </div>
                    <time className="shrink-0 text-[11px] text-stone">
                      {a.createdAt ? new Date(a.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </>
  );
}
