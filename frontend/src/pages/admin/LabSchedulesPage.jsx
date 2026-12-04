import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DndContext, DragOverlay, useDraggable, useDroppable,
  PointerSensor, useSensor, useSensors
} from '@dnd-kit/core';
import {
  AlertTriangle, CalendarDays, Check, ChevronDown, Download,
  FlaskConical, Printer, X,
} from 'lucide-react';
import {
  Badge, Button, ConfirmDialog, EmptyState, Field, IconButton,
  Input, Modal, PageHeader, Select,
} from '../../components/ui';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const TIME_SLOTS = (() => {
  const slots = [];
  for (let h = 7; h < 21; h++) {
    slots.push(`${String(h).padStart(2, '0')}:00`);
    slots.push(`${String(h).padStart(2, '0')}:30`);
  }
  return slots;
})();

const SLOT_HEIGHT = 36;

const COLOR_PALETTE = [
  { id: 'mist',       hex: '#4A6272', tint: '#DCE3E8', bg: 'bg-mist',        border: 'border-mist-ink' },
  { id: 'bronze',     hex: '#A68C67', tint: '#F1ECE3', bg: 'bg-bronze-pale', border: 'border-bronze' },
  { id: 'sage',       hex: '#3F5B44', tint: '#DDE5DD', bg: 'bg-sage',        border: 'border-sage-ink' },
  { id: 'terracotta', hex: '#9B4F3D', tint: '#EED9D2', bg: 'bg-terracotta',  border: 'border-terracotta-ink' },
  { id: 'ochre',      hex: '#8A6A22', tint: '#EADCB8', bg: 'bg-ochre',       border: 'border-ochre-ink' },
  { id: 'teal',       hex: '#3F6B6B', tint: '#DBE6E4', bg: 'bg-mist',        border: 'border-mist-ink' },
  { id: 'plum',       hex: '#6E4B5B', tint: '#EDE3E8', bg: 'bg-parchment',   border: 'border-line-strong' },
  { id: 'olive',      hex: '#6B7043', tint: '#E8EADF', bg: 'bg-sand',        border: 'border-line-strong' },
  { id: 'slate',      hex: '#5C5F57', tint: '#E8E4D9', bg: 'bg-sand',        border: 'border-line-strong' },
  { id: 'clay',       hex: '#B07A52', tint: '#EDE0D4', bg: 'bg-bronze-pale', border: 'border-bronze' },
  { id: 'ink',        hex: '#3A3F4A', tint: '#E4E5E7', bg: 'bg-sand',        border: 'border-line-strong' },
  { id: 'rose',       hex: '#9B5A62', tint: '#EEDFE1', bg: 'bg-terracotta',  border: 'border-terracotta-ink' },
];

function addMinutes(time, mins) {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + mins;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function durationSlots(start, end) {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  return ((eh * 60 + em) - (sh * 60 + sm)) / 30;
}

function LabCourseCard({ course, isDragging, scheduledDays = [], color, usedColorIds, onColorChange }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: `lab-course-${course._id}`,
    data: { type: 'course', course },
  });

  const [pickerOpen, setPickerOpen] = useState(false);

  const style = transform
    ? { transform: `translate(${transform.x}px,${transform.y}px)`, zIndex: 999 }
    : {};

  const dayAbbr = { Monday: 'M', Tuesday: 'T', Wednesday: 'W', Thursday: 'Th', Friday: 'F', Saturday: 'Sa' };

  return (
    <div className="mb-2">
      <div
        ref={setNodeRef}
        style={style}
        {...listeners}
        {...attributes}
        className={`select-none cursor-grab active:cursor-grabbing rounded-lg border border-line bg-white shadow-hairline transition-colors duration-150 hover:border-line-strong
          ${isDragging ? 'opacity-40' : 'opacity-100'}`}
      >
        <div className="h-1 rounded-t-md" style={{ backgroundColor: color?.hex || '#4A6272' }} />
        <div className="px-3 pb-2.5 pt-2">
          <div className="flex items-center gap-1.5">
            <FlaskConical className="h-3.5 w-3.5 shrink-0 text-mist-ink" />
            <p className="text-sm font-semibold text-charcoal">{course.courseCode}</p>
          </div>
          <p className="truncate text-xs text-stone">{course.courseName}</p>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <Badge tone="mist">Lab · {course.units} units</Badge>
            {scheduledDays.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {scheduledDays.map(d => (
                  <Badge key={d} tone="sage">{dayAbbr[d] || d.slice(0, 2)}</Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="relative">
        <button
          type="button"
          onPointerDown={e => e.stopPropagation()}
          onClick={e => { e.stopPropagation(); setPickerOpen(o => !o); }}
          className="flex w-full items-center gap-1.5 rounded-b-lg border border-t-0 border-line bg-limestone/60 px-2.5 py-1.5 text-stone transition-colors hover:bg-limestone"
        >
          <span
            className="h-3 w-3 shrink-0 rounded-full border border-line-strong"
            style={{ backgroundColor: color?.hex || '#4A6272' }}
          />
          <span className="flex-1 text-left text-xs">{color ? color.id : 'Pick color'}</span>
          <ChevronDown className={`h-3 w-3 transition-transform ${pickerOpen ? 'rotate-180' : ''}`} />
        </button>

        <AnimatePresence>
          {pickerOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              onPointerDown={e => e.stopPropagation()}
              className="absolute left-0 right-0 z-50 mt-1 rounded-lg border border-line bg-white p-2.5 shadow-card"
            >
              <p className="mb-2 text-xs text-stone">Choose a color</p>
              <div className="grid grid-cols-6 gap-1.5">
                {COLOR_PALETTE.map(c => {
                  const isUsed = usedColorIds.has(c.id) && color?.id !== c.id;
                  const isSelected = color?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      title={isUsed ? `${c.id} (in use)` : c.id}
                      disabled={isUsed}
                      onClick={() => { onColorChange(c); setPickerOpen(false); }}
                      className={`relative h-6 w-6 rounded-full transition-transform ring-offset-1
                        ${isSelected ? 'scale-110 ring-2 ring-charcoal' : 'ring-1 ring-line'}
                        ${isUsed ? 'cursor-not-allowed opacity-25' : 'cursor-pointer hover:scale-110'}`}
                      style={{ backgroundColor: c.hex }}
                    >
                      {isSelected && <Check className="absolute inset-0 m-auto h-3 w-3 text-white" strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function GridCell({ day, time, children, hasConflict }) {
  const id = `lab-cell-${day}-${time}`;
  const { setNodeRef, isOver } = useDroppable({ id, data: { day, time } });

  return (
    <div
      ref={setNodeRef}
      className={`relative border-b border-r border-line/70 transition-colors
        ${isOver ? (hasConflict ? 'bg-terracotta/30' : 'bg-mist') : ''}`}
      style={{ height: SLOT_HEIGHT }}
    >
      {children}
    </div>
  );
}

function ScheduleBlock({ schedule, onRemove, color }) {
  const slots = durationSlots(schedule.startTime, schedule.endTime);
  const accent = color?.hex || '#4A6272';
  const tint = color?.tint || '#DCE3E8';

  return (
    <div
      className="absolute inset-x-1 z-10 overflow-hidden rounded-md border text-xs"
      style={{ height: slots * SLOT_HEIGHT - 2, top: 1, backgroundColor: tint, borderColor: accent, borderLeftWidth: 3 }}
    >
      <div className="flex h-full items-start justify-between gap-1 p-1.5">
        <div className="min-w-0 overflow-hidden">
          <div className="flex items-center gap-1">
            <FlaskConical className="h-3 w-3 shrink-0 text-mist-ink" />
            <p className="truncate font-semibold leading-tight text-charcoal">{schedule.course?.courseCode}</p>
          </div>
          <p className="truncate leading-tight text-stone" style={{ fontSize: 10 }}>{schedule.startTime}–{schedule.endTime}</p>
          {schedule.room && (
            <p className="truncate leading-tight text-stone" style={{ fontSize: 10 }}>{schedule.room}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onRemove(schedule._id)}
          aria-label="Remove lab schedule"
          className="shrink-0 rounded p-0.5 text-stone transition-colors hover:bg-white/70 hover:text-charcoal"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

function DropModal({ pending, onConfirm, onCancel }) {
  const [room, setRoom] = useState('');
  const [duration, setDuration] = useState('180');

  if (!pending) return null;

  const endTime = addMinutes(pending.time, parseInt(duration));

  return (
    <Modal
      open
      onClose={onCancel}
      title="Place lab schedule"
      description={`${pending.course.courseCode} · ${pending.day} at ${pending.time}`}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button variant="bronze" onClick={() => onConfirm({ room, endTime })}>Place schedule</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Duration" htmlFor="lab-duration">
          <Select id="lab-duration" value={duration} onChange={e => setDuration(e.target.value)}>
            <option value="90">1.5 hours</option>
            <option value="120">2 hours</option>
            <option value="150">2.5 hours</option>
            <option value="180">3 hours</option>
            <option value="210">3.5 hours</option>
            <option value="240">4 hours</option>
            <option value="270">4.5 hours</option>
            <option value="300">5 hours</option>
          </Select>
        </Field>
        <Field label="Laboratory room" htmlFor="lab-room">
          <Input
            id="lab-room"
            value={room}
            onChange={e => setRoom(e.target.value)}
            placeholder="e.g. Computer Lab 1"
          />
        </Field>
        <p className="text-xs text-stone">
          End time: <span className="font-semibold text-charcoal">{endTime}</span>
        </p>
      </div>
    </Modal>
  );
}

const LS_KEY = 'trophe_lab_colors';

function loadAllColors() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch { return {}; }
}

export default function LabSchedulesPage() {
  const [faculty, setFaculty] = useState([]);
  const [selectedFaculty, setSelectedFaculty] = useState('');
  const [labCourses, setLabCourses] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [activeDrag, setActiveDrag] = useState(null);
  const [pending, setPending] = useState(null);
  const [conflictError, setConflictError] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [semester, setSemester] = useState('1st Semester');
  const [schoolYear, setSchoolYear] = useState('2024-2025');
  const [allColors, setAllColors] = useState(loadAllColors);
  const gridRef = useRef();

  const courseColors = selectedFaculty ? (allColors[selectedFaculty] || {}) : {};

  function setCourseColors(updater) {
    setAllColors(prev => {
      const facColors = typeof updater === 'function' ? updater(prev[selectedFaculty] || {}) : updater;
      return { ...prev, [selectedFaculty]: facColors };
    });
  }

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(allColors));
  }, [allColors]);

  useEffect(() => {
    Promise.all([
      api.get('/users?role=faculty'),
      api.get('/schedules'),
    ]).then(([fRes, sRes]) => {
      setFaculty(fRes.data);
      setSchedules(sRes.data);
    });
  }, []);

  useEffect(() => {
    if (!selectedFaculty) { setLabCourses([]); return; }
    api.get('/courses').then(({ data }) => {
      const labs = data.filter(
        c => c.faculty?._id === selectedFaculty &&
          (c.type === 'laboratory' || c.courseCode?.toLowerCase().includes('lab'))
      );
      setLabCourses(labs);
      setCourseColors(prev => {
        const next = { ...prev };
        const usedIds = new Set(Object.values(next).map(c => c.id));
        labs.forEach(course => {
          if (!next[course._id]) {
            const available = COLOR_PALETTE.find(c => !usedIds.has(c.id));
            if (available) {
              next[course._id] = available;
              usedIds.add(available.id);
            }
          }
        });
        return next;
      });
    });
  }, [selectedFaculty]);

  const labCourseIds = labCourses.map(c => c._id);
  const placedSchedules = schedules.filter(s =>
    labCourseIds.includes(s.course?._id || s.course)
  );

  const scheduledDaysMap = {};
  placedSchedules.forEach(s => {
    const cid = s.course?._id || s.course;
    if (!scheduledDaysMap[cid]) scheduledDaysMap[cid] = [];
    if (!scheduledDaysMap[cid].includes(s.day)) scheduledDaysMap[cid].push(s.day);
  });

  const grid = {};
  placedSchedules.forEach(s => {
    if (!grid[s.day]) grid[s.day] = {};
    grid[s.day][s.startTime] = s;
  });

  const usedColorIds = new Set(Object.values(courseColors).map(c => c.id));

  function handleColorChange(courseId, color) {
    setCourseColors(prev => ({ ...prev, [courseId]: color }));
  }

  function handleDragStart({ active }) {
    setActiveDrag(active.data.current?.course || null);
    setConflictError(null);
  }

  function handleDragEnd({ active, over }) {
    setActiveDrag(null);
    if (!over) return;
    const { day, time } = over.data.current;
    const course = active.data.current?.course;
    if (!course || !day || !time) return;
    setPending({ course, day, time });
  }

  async function handleConfirm({ room, endTime }) {
    const { course, day, time } = pending;
    setConflictError(null);
    try {
      await api.post('/schedules', {
        course: course._id,
        day,
        startTime: time,
        endTime,
        room,
        semester,
        schoolYear,
      });
      const sRes = await api.get('/schedules');
      setSchedules(sRes.data);
      setPending(null);
      toast.success(`${course.courseCode} lab scheduled on ${day} ${time}–${endTime}`);
    } catch (err) {
      const d = err.response?.data;
      if (err.response?.status === 409) {
        setConflictError({ type: d.conflictType, message: d.message });
        setPending(null);
      } else {
        toast.error(d?.message || 'Failed to save schedule');
        setPending(null);
      }
    }
  }

  async function handleRemove(scheduleId) {
    try {
      await api.delete(`/schedules/${scheduleId}`);
      setSchedules(prev => prev.filter(s => s._id !== scheduleId));
      toast.success('Lab schedule removed');
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to remove');
    }
  }

  function buildGridHtml({ facName, title, accentColor, schedules: sched }) {
    const usedSlots = new Set();
    sched.forEach(s => {
      const si = TIME_SLOTS.indexOf(s.startTime);
      const slots = durationSlots(s.startTime, s.endTime);
      for (let i = 0; i < slots; i++) usedSlots.add(si + i);
    });
    if (usedSlots.size === 0) return null;
    const minSlot = Math.max(0, Math.min(...usedSlots) - 2);
    const maxSlot = Math.min(TIME_SLOTS.length - 1, Math.max(...usedSlots) + 2);
    const visibleSlots = TIME_SLOTS.slice(minSlot, maxSlot + 1);

    const consumed = {};
    const cellMap = {};
    sched.forEach(s => {
      const si = TIME_SLOTS.indexOf(s.startTime);
      const span = durationSlots(s.startTime, s.endTime);
      cellMap[`${s.day}-${si}`] = { schedule: s, span };
      for (let i = 1; i < span; i++) consumed[`${s.day}-${si + i}`] = true;
    });

    const seenIds = new Set();
    let totalUnits = 0;
    sched.forEach(s => {
      const cid = s.course?._id;
      if (cid && !seenIds.has(cid)) { seenIds.add(cid); totalUnits += s.course?.units || 0; }
    });
    const totalHrs = sched.reduce((sum, s) => {
      const [sh, sm] = s.startTime.split(':').map(Number);
      const [eh, em] = s.endTime.split(':').map(Number);
      return sum + ((eh * 60 + em) - (sh * 60 + sm)) / 60;
    }, 0);

    const uniqueCourses = [];
    const seen = new Set();
    sched.forEach(s => {
      const cid = s.course?._id;
      if (cid && !seen.has(cid)) { seen.add(cid); uniqueCourses.push(s.course); }
    });

    const CELL_H = 28;
    const FALLBACK_COLORS = ['#4A6272','#A68C67','#3F5B44','#9B4F3D','#8A6A22','#6E4B5B','#6B7043','#5C5F57','#3F6B6B','#B07A52','#3A3F4A','#9B5A62'];

    const courseColorMap = {};
    uniqueCourses.forEach((c, i) => {
      courseColorMap[c._id] = courseColors[c._id]?.hex || FALLBACK_COLORS[i % FALLBACK_COLORS.length];
    });

    const headerCells = DAYS.map(d =>
      `<th style="background:${accentColor};color:#fff;padding:6px 4px;font-size:11px;text-align:center;border:1px solid #DDD8CD;">${d.slice(0,3).toUpperCase()}</th>`
    ).join('');

    const bodyRows = visibleSlots.map((time, vi) => {
      const absIdx = minSlot + vi;
      const isHour = time.endsWith(':00');
      const timeLabel = isHour ? `<span style="font-size:10px;color:#77766D;">${time}</span>` : '';

      const dayCells = DAYS.map(day => {
        const key = `${day}-${absIdx}`;
        if (consumed[key]) return '';
        const cell = cellMap[key];
        if (!cell) return `<td style="border:1px solid #DDD8CD;height:${CELL_H}px;"></td>`;
        const { schedule: s, span } = cell;
        const bg = courseColorMap[s.course?._id] || accentColor;
        return `<td rowspan="${span}" style="border:1px solid #DDD8CD;background:${bg};color:#fff;padding:4px 5px;vertical-align:top;border-radius:4px;">
          <div style="font-weight:700;font-size:10px;line-height:1.3;">LAB · ${s.course?.courseCode || ''}</div>
          <div style="font-size:9px;opacity:.85;line-height:1.3;">${s.startTime}–${s.endTime}</div>
          ${s.room ? `<div style="font-size:9px;opacity:.75;">${s.room}</div>` : ''}
        </td>`;
      }).join('');

      return `<tr>
        <td style="border:1px solid #DDD8CD;padding:2px 6px;white-space:nowrap;background:#F5F3EE;height:${CELL_H}px;vertical-align:top;">${timeLabel}</td>
        ${dayCells}
      </tr>`;
    }).join('');

    const legendItems = uniqueCourses.map(c => {
      const color = courseColorMap[c._id];
      return `<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
        <div style="width:12px;height:12px;border-radius:3px;background:${color};flex-shrink:0;"></div>
        <span style="font-size:11px;"><strong>${c.courseCode}</strong> — ${c.courseName} (${c.units} units)</span>
      </div>`;
    }).join('');

    return `<!DOCTYPE html><html>
<head>
  <title>${title} – ${facName}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: Manrope, Arial, sans-serif; padding: 16px; color: #252724; }
    h2 { text-align:center; font-family: Georgia, serif; font-size:17px; font-weight:400; letter-spacing:.02em; margin-bottom:3px; }
    .sub { text-align:center; color:#77766D; font-size:12px; margin-bottom:14px; }
    table { border-collapse: collapse; width: 100%; table-layout: fixed; }
    .summary { margin-top:14px; display:flex; gap:24px; justify-content:flex-end; font-size:12px; }
    .summary span { font-weight:700; }
    .legend { margin-top:12px; }
    .legend-title { font-size:11px; font-weight:700; color:#77766D; text-transform:uppercase; letter-spacing:.06em; margin-bottom:6px; }
    @page { size: A4 landscape; margin: 12mm; }
  </style>
</head>
<body>
  <h2>TROPHE UNIVERSITY — ${title}</h2>
  <p class="sub">Faculty: ${facName} &nbsp;|&nbsp; ${semester} &nbsp;|&nbsp; S.Y. ${schoolYear}</p>
  <table>
    <thead>
      <tr>
        <th style="background:${accentColor};color:#fff;padding:6px 4px;font-size:11px;width:52px;border:1px solid #DDD8CD;">Time</th>
        ${headerCells}
      </tr>
    </thead>
    <tbody>${bodyRows}</tbody>
  </table>
  <div class="summary">
    Total Units: <span>${totalUnits}</span> &nbsp;&nbsp; Total Hours/Week: <span>${totalHrs}h</span>
  </div>
  <div class="legend">
    <div class="legend-title">Laboratory Courses</div>
    ${legendItems}
  </div>
</body></html>`;
  }

  function handleDownloadPDF() {
    const fac = faculty.find(f => f._id === selectedFaculty);
    const facName = fac ? `${fac.firstName} ${fac.lastName}` : 'Faculty';
    const html = buildGridHtml({ facName, title: 'Laboratory Schedule', accentColor: '#A68C67', schedules: placedSchedules });
    if (!html) { toast.error('No schedules to export'); return; }
    const win = window.open('', '_blank');
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); win.close(); }, 600);
  }

  function handlePrint() {
    handleDownloadPDF();
  }

  const conflictColors = {
    room: 'border-ochre-ink/30 bg-ochre text-ochre-ink',
    instructor: 'border-terracotta-ink/30 bg-terracotta text-terracotta-ink',
    student: 'border-bronze/30 bg-bronze-pale text-bronze-dark',
    course: 'border-mist-ink/30 bg-mist text-mist-ink',
  };

  return (
    <div className="h-full flex flex-col">
      <PageHeader
        title="Lab Schedule Planner"
        description="Drag laboratory courses onto the weekly grid."
        action={<Badge tone="mist" icon={FlaskConical}>Laboratory timetable</Badge>}
      />

      <AnimatePresence>
        {conflictError && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`mb-5 flex items-start gap-3 rounded-lg border px-4 py-3 ${conflictColors[conflictError.type] || 'border-terracotta-ink/30 bg-terracotta text-terracotta-ink'}`}
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="flex-1">
              <p className="mb-0.5 text-[11px] font-semibold uppercase tracking-[0.06em]">
                {conflictError.type?.replace('_', ' ')} Conflict
              </p>
              <p className="text-sm">{conflictError.message}</p>
            </div>
            <IconButton icon={X} label="Dismiss" size="sm" onClick={() => setConflictError(null)} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="surface mb-5 flex flex-wrap items-end gap-3 p-4">
        <Field label="Faculty" htmlFor="faculty" className="w-56">
          <Select
            id="faculty"
            value={selectedFaculty}
            onChange={e => setSelectedFaculty(e.target.value)}
            className="w-full"
          >
            <option value="">Select faculty</option>
            {faculty.map(f => (
              <option key={f._id} value={f._id}>{f.firstName} {f.lastName}</option>
            ))}
          </Select>
        </Field>

        <Field label="Semester" htmlFor="semester" className="w-40">
          <Select id="semester" value={semester} onChange={e => setSemester(e.target.value)} className="w-full">
            <option>1st Semester</option>
            <option>2nd Semester</option>
            <option>Summer</option>
          </Select>
        </Field>

        <Field label="School year" htmlFor="schoolYear" className="w-32">
          <Input
            id="schoolYear"
            value={schoolYear}
            onChange={e => setSchoolYear(e.target.value)}
            placeholder="2024-2025"
          />
        </Field>

        <div className="ml-auto flex items-end gap-2">
          <Button variant="secondary" icon={Download} onClick={handleDownloadPDF} disabled={!selectedFaculty}>PDF</Button>
          <Button variant="secondary" icon={Printer} onClick={handlePrint} disabled={!selectedFaculty}>Print</Button>
        </div>
      </div>

      {!selectedFaculty ? (
        <div className="surface flex-1">
          <EmptyState
            icon={CalendarDays}
            title="Select a faculty member"
            description="Choose a faculty member above to view their laboratory courses."
          />
        </div>
      ) : labCourses.length === 0 ? (
        <div className="surface flex-1">
          <EmptyState
            icon={FlaskConical}
            title="No laboratory courses"
            description="This faculty has no laboratory courses assigned. Set a course's type to laboratory in the Courses page to see it here."
          />
        </div>
      ) : (
        <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <div className="flex min-h-0 flex-1 gap-4">
            <div className="w-52 shrink-0 flex flex-col">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-stone">Lab courses</p>
                <Badge tone="mist">{labCourses.length}</Badge>
              </div>
              <div className="flex-1 overflow-y-auto pr-1">
                {labCourses.map(course => (
                  <LabCourseCard
                    key={course._id}
                    course={course}
                    isDragging={activeDrag?._id === course._id}
                    scheduledDays={scheduledDaysMap[course._id] || []}
                    color={courseColors[course._id] || null}
                    usedColorIds={usedColorIds}
                    onColorChange={(c) => handleColorChange(course._id, c)}
                  />
                ))}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-stone">
                Drag a lab course onto the grid. The default duration is three hours.
              </p>
            </div>

            <div className="surface flex-1 overflow-auto" ref={gridRef}>
              <div className="min-w-max">
                <div className="flex">
                  <div className="w-16 shrink-0" />
                  {DAYS.map(day => (
                    <div
                      key={day}
                      className="min-w-28 flex-1 border-b border-line bg-limestone/70 py-2.5 text-center text-[11px] font-semibold uppercase tracking-[0.06em] text-stone"
                    >
                      {day.slice(0, 3)}
                    </div>
                  ))}
                </div>

                {TIME_SLOTS.map(time => (
                  <div key={time} className="flex">
                    <div className="w-16 shrink-0 flex items-start justify-end pr-2.5 pt-0.5">
                      {time.endsWith(':00') && (
                        <span className="text-[11px] tabular-nums text-stone">{time}</span>
                      )}
                    </div>
                    {DAYS.map(day => {
                      const sched = grid[day]?.[time];
                      return (
                        <div key={day} className="relative min-w-28 flex-1">
                          <GridCell day={day} time={time}>
                            {sched && (
                              <ScheduleBlock
                                schedule={sched}
                                onRemove={(id) => setDeleteTarget(placedSchedules.find(s => s._id === id))}
                                color={courseColors[sched.course?._id] || null}
                              />
                            )}
                          </GridCell>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DragOverlay>
            {activeDrag && (
              <div className="w-48 cursor-grabbing rounded-lg border border-mist-ink/30 bg-mist p-3 shadow-card opacity-95">
                <div className="flex items-center gap-1.5">
                  <FlaskConical className="h-3.5 w-3.5 text-mist-ink" />
                  <p className="text-sm font-semibold text-charcoal">{activeDrag.courseCode}</p>
                </div>
                <p className="truncate text-xs text-stone">{activeDrag.courseName}</p>
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}

      <DropModal pending={pending} onConfirm={handleConfirm} onCancel={() => setPending(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => handleRemove(deleteTarget._id)}
        title="Remove lab schedule"
        message={deleteTarget
          ? `Remove ${deleteTarget.course?.courseCode || 'this course'} from ${deleteTarget.day} at ${deleteTarget.startTime}? This cannot be undone.`
          : ''}
        confirmLabel="Remove schedule"
      />
    </div>
  );
}
