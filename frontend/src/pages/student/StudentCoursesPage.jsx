import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Building2, GraduationCap, UserRound } from 'lucide-react';
import {
  Badge,
  EmptyState,
  PageHeader,
  SkeletonRows,
} from '../../components/ui';
import api from '../../utils/api';

export default function StudentCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/courses/my-courses')
      .then(res => setCourses(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <PageHeader
        title="My courses"
        description={`You are enrolled in ${courses.length} course${courses.length !== 1 ? 's' : ''}`}
      />

      {loading ? (
        <div className="surface p-6"><SkeletonRows rows={6} /></div>
      ) : courses.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={GraduationCap}
            title="No courses yet"
            description="You are not enrolled in any courses yet."
          />
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((course, i) => (
            <motion.article
              key={course._id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.3 }}
              className="surface-interactive flex flex-col p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line bg-limestone text-bronze-dark">
                  <BookOpen className="h-5 w-5" strokeWidth={1.7} />
                </span>
                <Badge tone="bronze">{course.units} unit{course.units !== 1 ? 's' : ''}</Badge>
              </div>

              <p className="mt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-bronze-dark">
                {course.courseCode}
              </p>
              <h2 className="mt-1 text-base font-semibold leading-snug text-charcoal">{course.courseName}</h2>
              {course.description && (
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-stone">{course.description}</p>
              )}

              <div className="mt-4 space-y-2 border-t border-line pt-4 text-xs text-stone">
                <p className={`flex items-center gap-2 ${course.faculty ? '' : 'text-stone/70'}`}>
                  <UserRound className="h-3.5 w-3.5 shrink-0 text-bronze-dark" strokeWidth={1.7} />
                  {course.faculty
                    ? `${course.faculty.firstName} ${course.faculty.lastName}`
                    : 'No instructor assigned'}
                </p>
                <p className="flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-bronze-dark" strokeWidth={1.7} />
                  {course.department || 'General'}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </>
  );
}
