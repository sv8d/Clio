import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  TrendingUp,
  UserMinus,
} from 'lucide-react';
import {
  EmptyState,
  Field,
  Metric,
  MetricStrip,
  PageHeader,
  Select,
  SkeletonRows,
  StatusBadge,
  Table,
  TableEmpty,
  TableShell,
  Td,
  Th,
  Tr,
} from '../../components/ui';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const formatDate = (value) => new Date(value).toLocaleDateString('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

export default function StudentAttendancePage() {
  const [attendance, setAttendance] = useState([]);
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/attendance/my-attendance'), api.get('/courses/my-courses')])
      .then(([attRes, courseRes]) => {
        setAttendance(attRes.data);
        setCourses(courseRes.data);
      })
      .catch(() => toast.error('Failed to load attendance'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = selectedCourse
    ? attendance.filter((a) => a.course?._id === selectedCourse)
    : attendance;

  const present = filtered.filter((a) => a.status === 'present').length;
  const absent = filtered.filter((a) => a.status === 'absent').length;
  const late = filtered.filter((a) => a.status === 'late').length;
  const rate = filtered.length > 0 ? Math.round(((present + late) / filtered.length) * 100) : 0;

  return (
    <>
      <PageHeader
        title="My attendance"
        description="Track your attendance records across enrolled courses."
      />

      {loading ? (
        <div className="surface p-6"><SkeletonRows rows={6} /></div>
      ) : (
        <div className="space-y-5">
          <MetricStrip>
            <Metric label="Present" value={present} icon={CheckCircle2} hint="Days attended" />
            <Metric label="Absent" value={absent} icon={UserMinus} hint="Days missed" />
            <Metric label="Late" value={late} icon={Clock} hint="Marked as late" />
            <Metric label="Attendance rate" value={`${rate}%`} icon={TrendingUp} hint="Present and late, excused excluded" />
          </MetricStrip>

          <div className="flex flex-wrap items-end gap-4">
            <Field label="Course" htmlFor="attendance-course-filter" className="w-full sm:w-72">
              <Select
                id="attendance-course-filter"
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
              >
                <option value="">All courses</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>{c.courseCode} - {c.courseName}</option>
                ))}
              </Select>
            </Field>
            <p className="mb-2 text-xs text-stone">
              {filtered.length} record{filtered.length === 1 ? '' : 's'}
            </p>
          </div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
            {attendance.length === 0 ? (
              <div className="surface">
                <EmptyState
                  icon={ClipboardList}
                  title="No attendance records"
                  description="Your attendance will appear here once your instructor marks a session."
                />
              </div>
            ) : (
              <TableShell>
                <Table>
                  <thead>
                    <Tr className="hover:bg-transparent">
                      <Th>Course</Th>
                      <Th>Date</Th>
                      <Th>Status</Th>
                      <Th>Remarks</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <TableEmpty colSpan={4} message="No records for this course." />
                    ) : filtered.map((a) => (
                      <Tr key={a._id}>
                        <Td>
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-limestone text-bronze-dark">
                              <BookOpen className="h-4 w-4" strokeWidth={1.7} />
                            </span>
                            <div className="min-w-0">
                              <p className="font-mono text-[11px] font-semibold tracking-wide text-bronze-dark">
                                {a.course?.courseCode}
                              </p>
                              <p className="truncate font-semibold text-charcoal">
                                {a.course?.courseName || 'Course'}
                              </p>
                            </div>
                          </div>
                        </Td>
                        <Td>
                          <span className="whitespace-nowrap text-sm tabular-nums text-charcoal">
                            {formatDate(a.date)}
                          </span>
                        </Td>
                        <Td><StatusBadge status={a.status} /></Td>
                        <Td>
                          {a.remarks
                            ? <span className="text-sm text-stone">{a.remarks}</span>
                            : <span className="text-sm text-stone/60">—</span>}
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableShell>
            )}
          </motion.div>
        </div>
      )}
    </>
  );
}
