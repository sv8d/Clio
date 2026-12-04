import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCheck,
  ClipboardCheck,
  Download,
  UserMinus,
  UsersRound,
} from 'lucide-react';
import {
  Avatar,
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  SectionHeader,
  Select,
  SkeletonRows,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const STATUSES = ['present', 'absent', 'late', 'excused'];

const STATUS_SELECTED = {
  present: 'bg-sage text-sage-ink',
  absent: 'bg-terracotta text-terracotta-ink',
  late: 'bg-ochre text-ochre-ink',
  excused: 'bg-mist text-mist-ink',
};

const defaultDate = () => new Date().toISOString().split('T')[0];

export default function FacultyAttendancePage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(searchParams.get('course') || '');
  const [date, setDate] = useState(searchParams.get('date') || defaultDate());
  const [records, setRecords] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [exportOpen, setExportOpen] = useState(false);
  const [exportCourse, setExportCourse] = useState('');
  const [exportFrom, setExportFrom] = useState('');
  const [exportTo, setExportTo] = useState('');
  const [exporting, setExporting] = useState(false);

  const invalidRange = Boolean(exportFrom && exportTo && exportFrom > exportTo);

  useEffect(() => {
    api.get('/courses')
      .then(({ data }) => {
        const myCourses = data.filter((c) => c.faculty?._id === user._id);
        setCourses(myCourses);
      })
      .catch(() => toast.error('Failed to load courses'));
  }, [user._id]);

  useEffect(() => {
    if (!selectedCourse) {
      setRecords([]);
      setAttendance({});
      return undefined;
    }
    let active = true;
    setLoading(true);
    const course = courses.find((c) => c._id === selectedCourse);
    const students = course?.students || [];
    setRecords(students);

    api.get(`/attendance/course/${selectedCourse}?date=${date}`)
      .then(({ data }) => {
        if (!active) return;
        const map = {};
        data.forEach((a) => { map[a.student._id] = a.status; });
        const init = {};
        students.forEach((s) => { init[s._id] = map[s._id] || 'present'; });
        setAttendance(init);
      })
      .catch(() => {
        if (!active) return;
        const init = {};
        students.forEach((s) => { init[s._id] = 'present'; });
        setAttendance(init);
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [selectedCourse, date, courses]);

  const handleSubmit = async () => {
    if (!selectedCourse || records.length === 0) return;
    setSubmitting(true);
    try {
      const attendanceRecords = records.map((s) => ({
        studentId: s._id,
        status: attendance[s._id] || 'absent',
      }));
      await api.post('/attendance/mark', { courseId: selectedCourse, date, records: attendanceRecords });
      toast.success('Attendance saved!');
    } catch (err) {
      toast.error('Failed to save attendance');
    } finally {
      setSubmitting(false);
    }
  };

  const setAll = (status) => {
    const next = {};
    records.forEach((s) => { next[s._id] = status; });
    setAttendance(next);
  };

  const handleExport = async () => {
    if (!exportCourse) { toast.error('Please select a course'); return; }
    setExporting(true);
    try {
      const params = new URLSearchParams({ courseId: exportCourse });
      if (exportFrom) params.append('dateFrom', exportFrom);
      if (exportTo) params.append('dateTo', exportTo);

      const token = JSON.parse(localStorage.getItem('trophe_user'))?.token;
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/attendance/export?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err.message || 'Export failed');
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const course = courses.find(c => c._id === exportCourse);
      a.href = url;
      a.download = `Attendance_${course?.courseCode || 'export'}_${exportFrom || 'all'}_to_${exportTo || 'all'}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Exported successfully');
      setExportOpen(false);
    } catch (err) {
      toast.error('Export failed');
    } finally {
      setExporting(false);
    }
  };

  const openExport = () => {
    setExportCourse(selectedCourse || '');
    setExportOpen(true);
  };

  const counts = STATUSES.reduce((acc, status) => {
    acc[status] = records.filter((s) => attendance[s._id] === status).length;
    return acc;
  }, {});

  return (
    <>
      <PageHeader
        title="Mark Attendance"
        description="Record student attendance for your courses."
        action={
          <Button variant="secondary" icon={Download} onClick={openExport}>
            Export CSV
          </Button>
        }
      />

      <div className="surface mb-5 p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
          <Field label="Course" htmlFor="attendance-course">
            <Select
              id="attendance-course"
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
            >
              <option value="">Select course</option>
              {courses.map((c) => (
                <option key={c._id} value={c._id}>{c.courseCode} - {c.courseName}</option>
              ))}
            </Select>
          </Field>
          <Field label="Date" htmlFor="attendance-date">
            <Input
              id="attendance-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <Button
            variant="primary"
            icon={ClipboardCheck}
            onClick={handleSubmit}
            loading={submitting}
            disabled={!selectedCourse || records.length === 0}
          >
            Save Attendance
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="surface p-6"><SkeletonRows rows={6} /></div>
      ) : records.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={selectedCourse ? UsersRound : BookOpen}
            title={selectedCourse ? 'No students enrolled' : 'Select a course'}
            description={selectedCourse
              ? 'There are no students enrolled in this course yet.'
              : 'Choose a course and date above to start marking attendance.'}
          />
        </div>
      ) : (
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
          className="surface overflow-hidden"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
            <SectionHeader
              title="Student roster"
              description={`${records.length} enrolled student${records.length === 1 ? '' : 's'} · ${date}`}
            />
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" icon={CheckCheck} onClick={() => setAll('present')}>
                All Present
              </Button>
              <Button variant="secondary" size="sm" icon={UserMinus} onClick={() => setAll('absent')}>
                All Absent
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-limestone/50 px-5 py-3">
            {STATUSES.map((status) => (
              <span key={status} className="inline-flex items-center gap-1.5">
                <StatusBadge status={status} />
                <span className="text-xs font-semibold tabular-nums text-charcoal">{counts[status]}</span>
              </span>
            ))}
            <span className="ml-auto hidden text-xs text-stone sm:inline">
              Select a status for each student
            </span>
          </div>

          <ul className="divide-y divide-line/70">
            {records.map((student) => (
              <li
                key={student._id}
                className="flex flex-col gap-3 px-5 py-4 transition-colors duration-150 hover:bg-limestone/50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar firstName={student.firstName} lastName={student.lastName} size={36} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-charcoal">
                      {student.firstName} {student.lastName}
                    </p>
                    <p className="truncate text-xs text-stone">{student.studentId || student.email}</p>
                  </div>
                </div>
                <div
                  className="inline-flex w-full overflow-hidden rounded-md border border-line bg-white sm:w-auto"
                  role="group"
                  aria-label={`Attendance status for ${student.firstName} ${student.lastName}`}
                >
                  {STATUSES.map((status) => {
                    const active = attendance[student._id] === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setAttendance((prev) => ({ ...prev, [student._id]: status }))}
                        className={`flex-1 border-r border-line px-2.5 py-1.5 text-xs font-semibold transition-colors duration-150 last:border-r-0 sm:flex-none ${
                          active
                            ? STATUS_SELECTED[status]
                            : 'text-stone hover:bg-limestone/70 hover:text-charcoal'
                        }`}
                      >
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        </motion.section>
      )}

      <Modal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export attendance"
        description="Download attendance records as a CSV. Leave the dates blank to export all records."
        footer={
          <>
            <Button variant="ghost" onClick={() => setExportOpen(false)}>Cancel</Button>
            <Button
              variant="bronze"
              icon={Download}
              onClick={handleExport}
              loading={exporting}
              disabled={!exportCourse || invalidRange}
            >
              Download CSV
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <Field label="Course" htmlFor="export-course" required>
            <Select
              id="export-course"
              value={exportCourse}
              onChange={(e) => setExportCourse(e.target.value)}
            >
              <option value="">Select a course</option>
              {courses.map(c => <option key={c._id} value={c._id}>{c.courseCode} — {c.courseName}</option>)}
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="From" htmlFor="export-from">
              <Input
                id="export-from"
                type="date"
                value={exportFrom}
                onChange={(e) => setExportFrom(e.target.value)}
              />
            </Field>
            <Field label="To" htmlFor="export-to">
              <Input
                id="export-to"
                type="date"
                value={exportTo}
                onChange={(e) => setExportTo(e.target.value)}
              />
            </Field>
          </div>
          {invalidRange && (
            <p className="flex items-center gap-2 rounded-md border border-terracotta/40 bg-terracotta/20 px-3 py-2 text-xs text-terracotta-ink">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              The "From" date is after the "To" date.
            </p>
          )}
        </div>
      </Modal>
    </>
  );
}
