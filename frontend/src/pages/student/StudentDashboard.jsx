import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ClipboardList,
  Clock,
  MapPin,
  Megaphone,
  Pin,
  Printer,
  UserRound,
} from 'lucide-react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';
import {
  Badge,
  EmptyState,
  Metric,
  PageHeader,
  ProgressBar,
  SectionHeader,
  SkeletonRows,
} from '../../components/ui';

const time = (value) => {
  if (!value) return '—';
  const [h, m] = value.split(':').map(Number);
  return `${h % 12 || 12}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

export default function StudentDashboard() {
  const { user } = useAuth();
  const { period } = useAcademic();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.get('/courses/my-courses'),
      api.get('/schedules/my-schedule'),
      api.get('/attendance/my-attendance'),
      api.get('/announcements'),
    ])
      .then(([c, s, a, an]) => {
        if (!active) return;
        setCourses(c.data || []);
        setSchedules(s.data || []);
        setAttendance(a.data || []);
        setAnnouncements(an.data || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const today = useMemo(
    () => schedules.filter((s) => s.day === todayName).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || '')),
    [schedules, todayName]
  );
  const upcoming = useMemo(
    () => schedules.filter((s) => s.day !== todayName).slice(0, 4),
    [schedules, todayName]
  );

  const stats = useMemo(() => {
    const units = courses.reduce((sum, c) => sum + (Number(c.units) || 0), 0);
    const present = attendance.filter((a) => a.status === 'present').length;
    const late = attendance.filter((a) => a.status === 'late').length;
    const rate = attendance.length ? (((present + late) / attendance.length) * 100).toFixed(1) : '0.0';
    return { units, present, late, absent: attendance.filter((a) => a.status === 'absent').length, rate };
  }, [courses, attendance]);

  return (
    <>
      <PageHeader
        title={`Hello, ${user?.firstName || 'Student'}`}
        description={`${user?.studentId ? `${user.studentId} · ` : ''}${user?.department || 'Student'} · ${period.label}`}
        action={
          <button type="button" onClick={() => navigate('/print/study-load')} className="btn-secondary">
            <Printer className="h-4 w-4" /> Print study load
          </button>
        }
      />

      {loading ? (
        <div className="surface p-6"><SkeletonRows rows={6} /></div>
      ) : (
        <div className="space-y-7">
          <section className="surface overflow-hidden">
            <div className="border-b border-line px-6 py-5">
              <SectionHeader title="My Academic Overview" description="Your enrollment and attendance at a glance." />
            </div>
            <div className="grid md:grid-cols-[1.1fr_1fr]">
              <div className="grid grid-cols-2 divide-x divide-line md:border-r">
                <Metric label="Enrolled courses" value={courses.length} hint="This term" icon={BookOpen} />
                <Metric label="Academic units" value={stats.units} hint="Total load" icon={ClipboardList} />
              </div>
              <div className="flex flex-col justify-center px-6 py-5">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-stone">Attendance rate</p>
                    <p className="mt-2 font-display text-4xl leading-none text-charcoal">{stats.rate}%</p>
                  </div>
                  <span className="text-xs text-stone">{stats.present + stats.late} of {attendance.length} sessions</span>
                </div>
                <ProgressBar className="mt-4" value={stats.rate} />
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge tone="sage">Present {stats.present}</Badge>
                  <Badge tone="ochre">Late {stats.late}</Badge>
                  <Badge tone="terracotta">Absent {stats.absent}</Badge>
                </div>
              </div>
            </div>
            <div className="border-t border-line bg-limestone/40 px-6 py-4">
              <div className="flex flex-wrap items-center gap-2">
                {courses.length === 0 ? (
                  <span className="text-xs text-stone">No courses enrolled yet.</span>
                ) : (
                  courses.slice(0, 8).map((c) => (
                    <Link
                      key={c._id}
                      to="/student/courses"
                      className="rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-charcoal transition-colors hover:border-bronze"
                    >
                      {c.courseCode}
                    </Link>
                  ))
                )}
                {courses.length > 8 && <span className="text-xs text-stone">+{courses.length - 8} more</span>}
              </div>
            </div>
          </section>

          <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
            <section className="surface overflow-hidden">
              <div className="border-b border-line px-6 py-5">
                <SectionHeader title={`Today's schedule · ${todayName}`} description="Your classes for today, in order." />
              </div>
              {today.length === 0 ? (
                <EmptyState icon={CalendarDays} title="No classes today" description="Enjoy the open time — your next session is listed alongside." />
              ) : (
                <ul className="divide-y divide-line/70">
                  {today.map((s) => (
                    <li key={s._id} className="flex flex-wrap items-center gap-4 px-6 py-4 sm:flex-nowrap">
                      <div className="w-20 shrink-0">
                        <p className="text-sm font-semibold tabular-nums text-charcoal">{time(s.startTime)}</p>
                        <p className="mt-0.5 text-[11px] text-stone">to {time(s.endTime)}</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-charcoal">{s.course?.courseCode || 'Course'} · {s.course?.courseName || 'Untitled'}</p>
                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone">
                          <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-bronze-dark" />{s.room || 'Room TBA'}</span>
                          {s.course?.faculty && (
                            <span className="inline-flex items-center gap-1.5"><UserRound className="h-3.5 w-3.5 text-bronze-dark" />{s.course.faculty.firstName} {s.course.faculty.lastName}</span>
                          )}
                        </div>
                      </div>
                      {s.course?.type === 'laboratory' && <Badge tone="mist">Laboratory</Badge>}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="surface p-6">
              <SectionHeader title="Upcoming classes" description="Your next scheduled sessions." />
              {upcoming.length === 0 ? (
                <EmptyState icon={Clock} title="Nothing upcoming" description="No further classes are scheduled." />
              ) : (
                <ul className="mt-5 divide-y divide-line/70">
                  {upcoming.map((s) => (
                    <li key={s._id} className="flex items-center gap-4 py-3 first:pt-0">
                      <div className="w-16 shrink-0 text-xs font-semibold text-charcoal">{s.day.slice(0, 3)}</div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-charcoal">{s.course?.courseCode || 'Course'}</p>
                        <p className="mt-0.5 text-xs text-stone">{time(s.startTime)} · {s.room || 'Room TBA'}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <Link to="/student/schedule" className="mt-5 flex items-center gap-1 text-xs font-semibold text-bronze-dark hover:underline">
                Full schedule <ArrowRight className="h-3 w-3" />
              </Link>
            </section>
          </div>

          <section className="surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionHeader title="Enrolled courses" description="Your current academic load." />
              <Link to="/student/courses" className="flex items-center gap-1 text-xs font-semibold text-bronze-dark hover:underline">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {courses.length === 0 ? (
              <EmptyState icon={BookOpen} title="No courses yet" description="Enrollment appears here once you are added to a course." />
            ) : (
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {courses.slice(0, 6).map((c) => (
                  <div key={c._id} className="rounded-md border border-line bg-limestone/40 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-charcoal">{c.courseCode}</span>
                      <Badge tone={c.type === 'laboratory' ? 'mist' : 'bronze'}>{c.units || 0} units</Badge>
                    </div>
                    <p className="mt-1 truncate text-xs text-stone">{c.courseName}</p>
                    <p className="mt-3 text-[11px] text-stone">
                      {c.faculty ? `${c.faculty.firstName} ${c.faculty.lastName}` : 'No instructor assigned'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="surface">
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <SectionHeader title="Announcements" description="Notices addressed to students." />
              <Link to="/student/announcements" className="flex items-center gap-1 text-xs font-semibold text-bronze-dark hover:underline">
                All <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {announcements.length === 0 ? (
              <EmptyState icon={Megaphone} title="No announcements" description="Institutional notices will appear here." />
            ) : (
              <ul className="divide-y divide-line/70">
                {announcements.slice(0, 3).map((a) => (
                  <li key={a._id} className="px-6 py-4">
                    <div className="flex items-start gap-2">
                      <p className="flex-1 text-sm font-semibold text-charcoal">{a.title}</p>
                      {a.isPinned && <Pin className="h-3.5 w-3.5 shrink-0 text-bronze-dark" />}
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-stone">{a.content}</p>
                    <p className="mt-2 text-[11px] text-stone">
                      {a.createdAt ? new Date(a.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
                    </p>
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
