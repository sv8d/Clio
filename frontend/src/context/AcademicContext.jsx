import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../utils/api';
import { useAuth } from './AuthContext';

const AcademicContext = createContext({
  period: { year: null, semester: null, label: 'Academic session' },
  loading: true,
});

function mostCommon(values) {
  const counts = new Map();
  values.filter(Boolean).forEach((value) => counts.set(value, (counts.get(value) || 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}

export function AcademicProvider({ children }) {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setSchedules([]);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    const endpoint = user.role === 'student' ? '/schedules/my-schedule' : '/schedules';
    api.get(endpoint)
      .then(({ data }) => {
        if (active) setSchedules(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setSchedules([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?._id, user?.role]);

  const value = useMemo(() => {
    const year = mostCommon(schedules.map((s) => s.schoolYear));
    const semester = mostCommon(schedules.map((s) => s.semester));
    const parts = [year, semester].filter(Boolean);
    return {
      period: { year, semester, label: parts.length ? parts.join(' · ') : 'Academic session' },
      loading,
    };
  }, [schedules, loading]);

  return <AcademicContext.Provider value={value}>{children}</AcademicContext.Provider>;
}

export const useAcademic = () => useContext(AcademicContext);
