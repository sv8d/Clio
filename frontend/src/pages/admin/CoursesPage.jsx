import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  SearchX,
  Trash2,
  Upload,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  PageHeader,
  SearchInput,
  Select,
  SkeletonRows,
  Table,
  TableEmpty,
  TableShell,
  Td,
  Textarea,
  Th,
  Tr,
} from '../../components/ui';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const emptyForm = { courseCode: '', courseName: '', description: '', units: 3, type: 'lecture', yearLevel: '', department: '', faculty: '' };

const yearLabel = (year) => `${year}${year === '1' ? 'st' : year === '2' ? 'nd' : year === '3' ? 'rd' : 'th'} Year`;

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map(line => {
    const values = [];
    let cur = '', inQuote = false;
    for (const ch of line) {
      if (ch === '"') { inQuote = !inQuote; }
      else if (ch === ',' && !inQuote) { values.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    values.push(cur.trim());
    return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? '']));
  }).filter(row => Object.values(row).some(v => v !== ''));
}

const CSV_TEMPLATE = `courseCode,courseName,description,units,type,yearLevel,department
CS101,Introduction to Computing,Fundamentals of computing,3,lecture,1,Computer Science
CS102L,Computing Laboratory,Hands-on computing lab,1,laboratory,1,Computer Science
`;

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [enrollModal, setEnrollModal] = useState(false);
  const [importModal, setImportModal] = useState(false);
  const [editCourse, setEditCourse] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [search, setSearch] = useState('');

  const [csvRows, setCsvRows] = useState([]);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef();

  const fetchData = async () => {
    try {
      const [coursesRes, facultyRes, studentsRes] = await Promise.all([
        api.get('/courses'),
        api.get('/users?role=faculty'),
        api.get('/users?role=student'),
      ]);
      setCourses(coursesRes.data);
      setFaculty(facultyRes.data);
      setStudents(studentsRes.data);
      setSelectedCourse(prev =>
        prev ? coursesRes.data.find(c => c._id === prev._id) ?? prev : prev
      );
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const filtered = useMemo(() => {
    const result = courses.filter(c => yearFilter === '' || String(c.yearLevel) === yearFilter);
    if (!search.trim()) return result;
    const query = search.trim().toLowerCase();
    return result.filter(c =>
      `${c.courseCode} ${c.courseName} ${c.description || ''} ${c.department || ''} ${c.faculty ? `${c.faculty.firstName} ${c.faculty.lastName}` : ''}`
        .toLowerCase()
        .includes(query)
    );
  }, [courses, yearFilter, search]);

  const yearTabs = [
    { key: '', label: 'All years', count: courses.length },
    ...['1', '2', '3', '4'].map(year => ({
      key: year,
      label: yearLabel(year),
      count: courses.filter(c => String(c.yearLevel) === year).length,
    })),
  ];

  const clearFilters = () => { setSearch(''); setYearFilter(''); };

  const openCreate = () => { setEditCourse(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (c) => { setEditCourse(c); setForm({ ...c, faculty: c.faculty?._id || '' }); setModalOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editCourse) {
        await api.put(`/courses/${editCourse._id}`, form);
        toast.success('Course updated');
      } else {
        await api.post('/courses', form);
        toast.success('Course created');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/courses/${deleteTarget._id}`);
      toast.success('Course deleted');
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      toast.error('Failed to delete');
    } finally {
      setDeleting(false);
    }
  };

  const handleEnroll = async () => {
    if (!selectedStudent) return;
    try {
      await api.post(`/courses/${selectedCourse._id}/enroll`, { studentId: selectedStudent });
      toast.success('Student enrolled');
      fetchData();
      setSelectedStudent('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Enrollment failed');
    }
  };

  const handleUnenroll = async (courseId, studentId) => {
    try {
      await api.post(`/courses/${courseId}/unenroll`, { studentId });
      toast.success('Student removed');
      fetchData();
    } catch (err) {
      toast.error('Failed to remove student');
    }
  };

  function handleFile(file) {
    if (!file || !file.name.endsWith('.csv')) {
      toast.error('Please upload a .csv file');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const rows = parseCsv(e.target.result);
      if (rows.length === 0) { toast.error('No valid rows found in CSV'); return; }
      setCsvRows(rows);
      setImportResult(null);
    };
    reader.readAsText(file);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  }

  async function handleImport() {
    if (csvRows.length === 0) return;
    setImporting(true);
    try {
      const { data } = await api.post('/courses/import', csvRows);
      setImportResult(data);
      if (data.created > 0) fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  }

  function downloadTemplate() {
    const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'courses_template.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  function closeImportModal() {
    setImportModal(false);
    setCsvRows([]);
    setImportResult(null);
  }

  return (
    <>
      <PageHeader
        title="Course catalog"
        description="Manage courses, faculty assignments and enrollments."
        action={
          <>
            <Button variant="secondary" icon={Upload} onClick={() => setImportModal(true)}>
              Import CSV
            </Button>
            <Button variant="bronze" icon={Plus} onClick={openCreate}>
              Add course
            </Button>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-lg border border-line bg-white p-1">
          {yearTabs.map((tab) => {
            const active = yearFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setYearFilter(tab.key)}
                className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                  active ? 'bg-charcoal text-white' : 'text-stone hover:bg-limestone hover:text-charcoal'
                }`}
              >
                {tab.label}
                <span className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${
                  active ? 'bg-white/15 text-white' : 'bg-sand text-stone'
                }`}>{tab.count}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-stone sm:inline">
            {filtered.length} {filtered.length === 1 ? 'course' : 'courses'}
          </span>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search code, name or faculty"
            className="w-full sm:w-72"
          />
        </div>
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
        <TableShell>
          {loading ? (
            <div className="p-6"><SkeletonRows rows={6} /></div>
          ) : courses.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="The catalog is empty"
              description="Add the first course or import a CSV to get started."
              action={<Button variant="secondary" icon={Plus} onClick={openCreate}>Add course</Button>}
            />
          ) : (
            <Table>
              <thead>
                <Tr className="hover:bg-transparent">
                  <Th>Course</Th>
                  <Th>Type</Th>
                  <Th>Year</Th>
                  <Th>Units</Th>
                  <Th>Faculty</Th>
                  <Th>Students</Th>
                  <Th className="text-right">Actions</Th>
                </Tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <TableEmpty colSpan={7} message="No courses match the current search or year filter." />
                ) : filtered.map((course) => (
                  <Tr key={course._id}>
                    <Td>
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-limestone text-bronze-dark">
                          <BookOpen className="h-4 w-4" strokeWidth={1.7} />
                        </span>
                        <div className="min-w-0">
                          <p className="font-mono text-[11px] font-semibold tracking-wide text-bronze-dark">{course.courseCode}</p>
                          <p className="truncate font-semibold text-charcoal">{course.courseName}</p>
                          {course.description && <p className="mt-0.5 line-clamp-1 text-xs text-stone">{course.description}</p>}
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <Badge tone={course.type === 'laboratory' ? 'mist' : 'sage'}>
                        {course.type === 'laboratory' ? 'Laboratory' : 'Lecture'}
                      </Badge>
                    </Td>
                    <Td>
                      {course.yearLevel
                        ? <Badge tone="neutral">{yearLabel(String(course.yearLevel))}</Badge>
                        : <span className="text-sm text-stone">—</span>}
                    </Td>
                    <Td><span className="font-semibold tabular-nums text-charcoal">{course.units}</span></Td>
                    <Td>
                      {course.faculty
                        ? <span className="text-sm text-charcoal">{course.faculty.firstName} {course.faculty.lastName}</span>
                        : <span className="text-sm text-stone">Unassigned</span>}
                    </Td>
                    <Td>
                      <span className="inline-flex items-center gap-1.5 text-sm text-stone">
                        <Users className="h-3.5 w-3.5 text-bronze-dark" />
                        {course.students?.length || 0} enrolled
                      </span>
                    </Td>
                    <Td>
                      <div className="flex items-center justify-end gap-1">
                        <IconButton icon={UserPlus} label="Manage enrollment" size="sm" onClick={() => { setSelectedCourse(course); setEnrollModal(true); }} />
                        <IconButton icon={Pencil} label="Edit course" size="sm" onClick={() => openEdit(course)} />
                        <IconButton icon={Trash2} label="Delete course" size="sm" onClick={() => setDeleteTarget(course)} />
                      </div>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </TableShell>
        {!loading && courses.length > 0 && filtered.length === 0 && (
          <div className="mt-4 flex justify-center">
            <Button variant="ghost" icon={SearchX} onClick={clearFilters}>Clear filters</Button>
          </div>
        )}
      </motion.div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editCourse ? 'Edit course' : 'Add a course'}
        description={editCourse ? 'Update the catalog record.' : 'Create a new course in the catalog.'}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="bronze" type="submit" form="course-form">
              {editCourse ? 'Save changes' : 'Create course'}
            </Button>
          </>
        }
      >
        <form id="course-form" onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Course code" htmlFor="courseCode" required>
              <Input
                id="courseCode"
                value={form.courseCode}
                onChange={(e) => setForm({ ...form, courseCode: e.target.value })}
                placeholder="CS101"
                required
              />
            </Field>
            <Field label="Units" htmlFor="units" hint="Between 1 and 6 units." required>
              <Input
                id="units"
                type="number"
                min={1}
                max={6}
                value={form.units}
                onChange={(e) => setForm({ ...form, units: e.target.value })}
                required
              />
            </Field>
          </div>
          <Field label="Course name" htmlFor="courseName" required>
            <Input
              id="courseName"
              value={form.courseName}
              onChange={(e) => setForm({ ...form, courseName: e.target.value })}
              required
            />
          </Field>
          <Field label="Description" htmlFor="description">
            <Textarea
              id="description"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Department" htmlFor="department">
              <Input
                id="department"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              />
            </Field>
            <Field label="Type" htmlFor="type">
              <Select
                id="type"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="lecture">Lecture</option>
                <option value="laboratory">Laboratory</option>
              </Select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Year level" htmlFor="yearLevel">
              <Select
                id="yearLevel"
                value={form.yearLevel}
                onChange={(e) => setForm({ ...form, yearLevel: e.target.value })}
              >
                <option value="">Not specified</option>
                {['1', '2', '3', '4'].map(year => (
                  <option key={year} value={year}>{yearLabel(year)}</option>
                ))}
              </Select>
            </Field>
            <Field label="Assign faculty" htmlFor="faculty">
              <Select
                id="faculty"
                value={form.faculty}
                onChange={(e) => setForm({ ...form, faculty: e.target.value })}
              >
                <option value="">Unassigned</option>
                {faculty.map((f) => (
                  <option key={f._id} value={f._id}>{f.firstName} {f.lastName}</option>
                ))}
              </Select>
            </Field>
          </div>
        </form>
      </Modal>

      <Modal
        open={enrollModal}
        onClose={() => setEnrollModal(false)}
        title="Manage enrollment"
        description={selectedCourse ? `${selectedCourse.courseCode} · ${selectedCourse.courseName}` : undefined}
        size="lg"
        footer={<Button variant="secondary" onClick={() => setEnrollModal(false)}>Done</Button>}
      >
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Field label="Student" htmlFor="enroll-student" className="flex-1">
              <Select
                id="enroll-student"
                value={selectedStudent}
                onChange={(e) => setSelectedStudent(e.target.value)}
              >
                <option value="">Select a student to enroll</option>
                {students
                  .filter((s) => !selectedCourse?.students?.some((enrolled) => enrolled._id === s._id))
                  .map((s) => (
                    <option key={s._id} value={s._id}>{s.firstName} {s.lastName} ({s.studentId || s.email})</option>
                  ))}
              </Select>
            </Field>
            <Button variant="bronze" icon={UserPlus} onClick={handleEnroll} disabled={!selectedStudent}>
              Enroll
            </Button>
          </div>

          <div className="border-t border-line pt-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-stone">Enrolled students</h3>
              <Badge tone="neutral">{selectedCourse?.students?.length || 0}</Badge>
            </div>
            {selectedCourse?.students?.length ? (
              <ul className="max-h-60 divide-y divide-line/70 overflow-y-auto">
                {selectedCourse.students.map((s) => (
                  <li key={s._id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar firstName={s.firstName} lastName={s.lastName} size={32} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-charcoal">{s.firstName} {s.lastName}</p>
                        <p className="truncate text-xs text-stone">{s.studentId || s.email}</p>
                      </div>
                    </div>
                    <IconButton
                      icon={UserMinus}
                      label="Remove student"
                      size="sm"
                      onClick={() => handleUnenroll(selectedCourse._id, s._id)}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-2 text-sm text-stone">No students enrolled</p>
            )}
          </div>
        </div>
      </Modal>

      <Modal
        open={importModal}
        onClose={closeImportModal}
        title="Import courses"
        description="Add multiple courses from a CSV file."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={closeImportModal}>
              {importResult ? 'Close' : 'Cancel'}
            </Button>
            {csvRows.length > 0 && !importResult && (
              <Button variant="bronze" icon={Upload} onClick={handleImport} loading={importing}>
                Import {csvRows.length} courses
              </Button>
            )}
            {importResult && (
              <Button
                variant="bronze"
                icon={Upload}
                onClick={() => { setCsvRows([]); setImportResult(null); }}
              >
                Import another file
              </Button>
            )}
          </>
        }
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-limestone/60 px-4 py-3">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-white text-bronze-dark">
                <FileSpreadsheet className="h-4 w-4" strokeWidth={1.7} />
              </span>
              <div>
                <p className="text-sm font-semibold text-charcoal">Download template</p>
                <p className="mt-0.5 text-xs leading-relaxed text-stone">
                  Columns: courseCode, courseName, description, units, type, yearLevel, department
                </p>
              </div>
            </div>
            <Button variant="secondary" size="sm" icon={Download} onClick={downloadTemplate}>
              Template
            </Button>
          </div>

          {!importResult && (
            <div
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors duration-150 ${
                dragOver
                  ? 'border-bronze bg-bronze-pale/60'
                  : 'border-line-strong bg-white hover:border-bronze hover:bg-limestone/60'
              }`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-limestone text-bronze-dark">
                <Upload className="h-5 w-5" strokeWidth={1.7} />
              </span>
              <p className="mt-3 text-sm font-semibold text-charcoal">
                {csvRows.length > 0 ? `${csvRows.length} rows loaded` : 'Drop your CSV here or click to browse'}
              </p>
              <p className="mt-1 text-xs text-stone">.csv files only</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={e => handleFile(e.target.files[0])}
              />
            </div>
          )}

          {csvRows.length > 0 && !importResult && (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-stone">
                Preview · {csvRows.length} rows
              </p>
              <TableShell className="max-h-52 overflow-auto">
                <Table className="text-xs">
                  <thead>
                    <Tr className="hover:bg-transparent">
                      {Object.keys(csvRows[0]).map(h => <Th key={h}>{h}</Th>)}
                    </Tr>
                  </thead>
                  <tbody>
                    {csvRows.map((row, i) => (
                      <Tr key={i}>
                        {Object.values(row).map((v, j) => (
                          <Td key={j} className="whitespace-nowrap text-xs text-stone">{v || '—'}</Td>
                        ))}
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableShell>
            </div>
          )}

          {importResult && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { label: 'Created', value: importResult.created, className: 'border-line bg-sage/40 text-sage-ink', icon: Check },
                  { label: 'Skipped (duplicate)', value: importResult.skipped, className: 'border-line bg-ochre/40 text-ochre-ink', icon: null },
                  { label: 'Errors', value: importResult.errors.length, className: 'border-line bg-terracotta/40 text-terracotta-ink', icon: AlertTriangle },
                ].map(({ label, value, className, icon: Icon }) => (
                  <div key={label} className={`rounded-lg border px-4 py-3 text-center ${className}`}>
                    <div className="flex items-center justify-center gap-1.5">
                      {Icon && <Icon className="h-4 w-4" strokeWidth={1.8} />}
                      <span className="font-display text-3xl leading-none tabular-nums">{value}</span>
                    </div>
                    <p className="mt-2 text-xs font-semibold">{label}</p>
                  </div>
                ))}
              </div>
              {importResult.errors.length > 0 && (
                <div className="max-h-32 overflow-y-auto rounded-md border border-line bg-terracotta/20 px-4 py-3">
                  <p className="mb-1 text-xs font-semibold text-terracotta-ink">Errors</p>
                  {importResult.errors.map((e, i) => (
                    <p key={i} className="text-xs leading-relaxed text-charcoal">{e.row}: {e.reason}</p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete course"
        message={deleteTarget
          ? `Delete ${deleteTarget.courseCode} — ${deleteTarget.courseName}? This action cannot be undone.`
          : ''}
        confirmLabel="Delete course"
        loading={deleting}
      />
    </>
  );
}
