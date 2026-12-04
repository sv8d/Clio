import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, MapPin, Printer, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, Badge, EmptyState, SkeletonRows } from '../../components/ui';
import api from '../../utils/api';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const time = (value) => {
  if (!value) return '—';
  const [h, m] = value.split(':').map(Number);
  return `${h % 12 || 12}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

export default function StudentSchedulePage() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/schedules/my-schedule')
      .then(({ data }) => setSchedules(Array.isArray(data) ? data : []))
      .catch(() => setSchedules([]))
      .finally(() => setLoading(false));
  }, []);

  const grouped = DAYS.reduce((acc, day) => {
    acc[day] = schedules.filter((s) => s.day === day).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
    return acc;
  }, {});

  const activeDays = DAYS.filter((day) => grouped[day].length > 0);

  if (loading) {
    return (
      <div className="surface p-6">
        <SkeletonRows rows={8} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="My Schedule"
        description="Your weekly class schedule, arranged by day."
        action={
          <button onClick={() => navigate('/print/study-load')} className="btn-secondary">
            <Printer className="h-4 w-4" /> Print study load
          </button>
        }
      />

      {schedules.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={CalendarDays}
            title="No schedules found"
            description="Contact admin to enroll in courses. Your timetable will appear here once it is set."
          />
        </div>
      ) : (
        <div className="space-y-5">
          {DAYS.map((day, index) => {
            if (grouped[day].length === 0) return null;
            return (
              <motion.section
                key={day}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
                className="surface overflow-hidden"
              >
                <div className="grid md:grid-cols-[170px_1fr]">
                  <div className="border-b border-line px-6 py-4 md:border-b-0 md:border-r">
                    <h2 className="font-display text-lg leading-none text-charcoal">{day}</h2>
                    <p className="mt-1.5 text-xs text-stone">
                      {grouped[day].length} session{grouped[day].length === 1 ? '' : 's'}
                    </p>
                  </div>

                  <ul className="divide-y divide-line/70">
                    {grouped[day].map((s) => (
                      <li key={s._id} className="flex flex-wrap items-start gap-4 px-6 py-4 sm:flex-nowrap sm:items-center">
                        <div className="w-full shrink-0 sm:w-40">
                          <p className="text-sm font-semibold tabular-nums text-charcoal">
                            {time(s.startTime)} – {time(s.endTime)}
                          </p>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-charcoal">
                              {s.course?.courseCode || 'Course'} · {s.course?.courseName || 'Untitled'}
                            </p>
                            {s.course?.type === 'laboratory' && <Badge tone="mist">Laboratory</Badge>}
                            {s.course?.units ? <Badge tone="bronze">{s.course.units} units</Badge> : null}
                          </div>

                          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone">
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-bronze-dark" />{s.room || 'Room TBA'}
                            </span>
                            {s.course?.faculty && (
                              <span className="inline-flex items-center gap-1.5">
                                <UserRound className="h-3.5 w-3.5 text-bronze-dark" />
                                {s.course.faculty.firstName} {s.course.faculty.lastName}
                              </span>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.section>
            );
          })}

          {activeDays.length === 0 && (
            <div className="surface">
              <EmptyState icon={CalendarDays} title="No scheduled sessions" description="Your enrolled courses have no timetable entries yet." />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
