import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  MapPin,
  Sparkles,
  Trash2,
  Edit3,
  CheckCircle2,
  Circle,
  Search,
  Bell,
  X,
  AlertTriangle,
  Star,
  CalendarDays,
  ListChecks,
  Download,
} from 'lucide-react';
import { sound } from '../../utils/sound';

export type EventCategory = 'appointment' | 'work' | 'personal' | 'deadline' | 'annual';
type CalendarView = 'month' | 'week' | 'day' | 'year';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime?: string; // HH:MM
  endTime?: string; // HH:MM
  allDay: boolean;
  category: EventCategory;
  location?: string;
  notes?: string;
  reminder?: string;
  completed?: boolean;
  isAnnualPreset?: boolean;
}

const STORAGE_KEY_EVENTS = 'aetheris_calendar_events_v1';

const CATEGORY_META: Record<
  EventCategory,
  { label: string; dot: string; badge: string; border: string; bg: string }
> = {
  appointment: {
    label: 'Appointment',
    dot: 'bg-sky-400',
    badge: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
    border: 'border-l-sky-400',
    bg: 'bg-sky-500/15 hover:bg-sky-500/25',
  },
  work: {
    label: 'Work',
    dot: 'bg-indigo-400',
    badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30',
    border: 'border-l-indigo-400',
    bg: 'bg-indigo-500/15 hover:bg-indigo-500/25',
  },
  personal: {
    label: 'Personal',
    dot: 'bg-emerald-400',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
    border: 'border-l-emerald-400',
    bg: 'bg-emerald-500/15 hover:bg-emerald-500/25',
  },
  deadline: {
    label: 'Deadline',
    dot: 'bg-rose-400',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
    border: 'border-l-rose-400',
    bg: 'bg-rose-500/15 hover:bg-rose-500/25',
  },
  annual: {
    label: 'Annual Event',
    dot: 'bg-amber-400',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
    border: 'border-l-amber-400',
    bg: 'bg-amber-500/15 hover:bg-amber-500/25',
  },
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHORT_WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const pad2 = (n: number) => String(n).padStart(2, '0');

const toDateKey = (d: Date) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

const parseDateKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

const isLeapYear = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

// Dynamic notable/annual events for any selected year
const getAnnualEventsForYear = (year: number): CalendarEvent[] => {
  const progDay = isLeapYear(year) ? `${year}-09-12` : `${year}-09-13`;
  const fixed: Array<{ mmdd: string; title: string; notes: string; dateOverride?: string }> = [
    { mmdd: '01-01', title: "New Year's Day", notes: 'Start of the calendar year & Q1 kickoff' },
    { mmdd: '01-24', title: 'International Education Day', notes: 'Global observance celebrating learning' },
    { mmdd: '03-20', title: 'Spring Equinox (Vernal)', notes: 'Astronomical start of Spring' },
    { mmdd: '04-01', title: 'Q2 Fiscal Milestone', notes: 'Second quarter planning & review' },
    { mmdd: '04-07', title: 'World Health Day', notes: 'Annual wellness & health awareness day' },
    { mmdd: '04-22', title: 'Earth Day', notes: 'Global environmental & sustainability day' },
    { mmdd: '05-01', title: 'International Workers Day', notes: 'Annual civic & labor observance' },
    { mmdd: '06-21', title: 'Summer Solstice', notes: 'Longest day of the year — start of Summer' },
    { mmdd: '07-01', title: 'Mid-Year Review (Q3)', notes: 'Half-year goals check-in & Q3 launch' },
    { mmdd: '09-13', dateOverride: progDay, title: "Programmer's Day (256th Day)", notes: 'Celebrated on the 256th day of the year' },
    { mmdd: '09-22', title: 'Autumn Equinox', notes: 'Astronomical start of Autumn' },
    { mmdd: '10-01', title: 'Q4 Strategic Sprint', notes: 'Final quarter execution milestone' },
    { mmdd: '10-10', title: 'World Mental Health Day', notes: 'Focus on balance & mindfulness' },
    { mmdd: '11-30', title: 'Year-End Planning Summit', notes: 'Annual roadmap alignment & reflection' },
    { mmdd: '12-21', title: 'Winter Solstice', notes: 'Astronomical start of Winter' },
    { mmdd: '12-31', title: "New Year's Eve", notes: 'Final day of the year & annual wrap-up' },
  ];

  return fixed.map((item, idx) => ({
    id: `annual-${year}-${idx}`,
    title: item.title,
    date: item.dateOverride || `${year}-${item.mmdd}`,
    allDay: true,
    category: 'annual',
    notes: item.notes,
    isAnnualPreset: true,
  }));
};

const buildSeedEvents = (): CalendarEvent[] => {
  const today = new Date();
  const todayKey = toDateKey(today);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const nextWeek = new Date(today);
  nextWeek.setDate(today.getDate() + 3);

  return [
    {
      id: 'seed-1',
      title: 'Design Architecture Sync',
      date: todayKey,
      startTime: '10:30',
      endTime: '11:30',
      allDay: false,
      category: 'appointment',
      location: 'Aetheris Studio Room B',
      notes: 'Review Liquid UI icons & desktop animations.',
      reminder: '15m before',
    },
    {
      id: 'seed-2',
      title: 'Client Strategy Call',
      date: todayKey,
      startTime: '14:00',
      endTime: '15:00',
      allDay: false,
      category: 'work',
      location: 'Online Meet',
      notes: 'Present quarterly deck and roadmap.',
      reminder: '30m before',
    },
    {
      id: 'seed-3',
      title: 'Evening Gym & Recovery',
      date: toDateKey(tomorrow),
      startTime: '18:00',
      endTime: '19:15',
      allDay: false,
      category: 'personal',
      location: 'Wellness Club',
      reminder: '30m before',
    },
    {
      id: 'seed-4',
      title: 'Q4 Forecast Submission',
      date: toDateKey(nextWeek),
      startTime: '16:00',
      endTime: '17:00',
      allDay: false,
      category: 'deadline',
      notes: 'Finalize Excel ledger before 5 PM.',
      reminder: '1h before',
    },
  ];
};

const timeToMinutes = (t?: string) => {
  if (!t) return 0;
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

export const CalendarApp: React.FC = () => {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [view, setView] = useState<CalendarView>('month');
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAnnualEvents, setShowAnnualEvents] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<EventCategory | 'all'>('all');

  const [customEvents, setCustomEvents] = useState<CalendarEvent[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_EVENTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return buildSeedEvents();
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_EVENTS, JSON.stringify(customEvents));
    } catch {}
  }, [customEvents]);

  // Modal state for creating/editing an event or appointment
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState(todayKey);
  const [formAllDay, setFormAllDay] = useState(false);
  const [formStartTime, setFormStartTime] = useState('09:00');
  const [formEndTime, setFormEndTime] = useState('10:00');
  const [formCategory, setFormCategory] = useState<EventCategory>('appointment');
  const [formLocation, setFormLocation] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formReminder, setFormReminder] = useState('15m before');

  const activeYear = cursorDate.getFullYear();

  const annualEvents = useMemo(
    () => (showAnnualEvents ? getAnnualEventsForYear(activeYear) : []),
    [activeYear, showAnnualEvents]
  );

  // Also include annual events for adjacent year when viewing Dec/Jan week boundaries
  const allEvents = useMemo(() => {
    const combined = [...customEvents, ...annualEvents];
    return combined.filter((ev) => {
      if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          ev.title.toLowerCase().includes(q) ||
          (ev.notes || '').toLowerCase().includes(q) ||
          (ev.location || '').toLowerCase().includes(q) ||
          ev.date.includes(q)
        );
      }
      return true;
    });
  }, [customEvents, annualEvents, categoryFilter, searchQuery]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    for (const ev of allEvents) {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    for (const k of Object.keys(map)) {
      map[k].sort((a, b) => {
        if (a.allDay && !b.allDay) return -1;
        if (!a.allDay && b.allDay) return 1;
        return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
      });
    }
    return map;
  }, [allEvents]);

  const selectedDayEvents = eventsByDate[selectedDateKey] || [];

  // Detect overlapping timed appointments on the same day
  const conflictingEventIds = useMemo(() => {
    const ids = new Set<string>();
    const timed = selectedDayEvents.filter((e) => !e.allDay && e.startTime && e.endTime);
    for (let i = 0; i < timed.length; i++) {
      for (let j = i + 1; j < timed.length; j++) {
        const aStart = timeToMinutes(timed[i].startTime);
        const aEnd = timeToMinutes(timed[i].endTime);
        const bStart = timeToMinutes(timed[j].startTime);
        const bEnd = timeToMinutes(timed[j].endTime);
        if (aStart < bEnd && bStart < aEnd) {
          ids.add(timed[i].id);
          ids.add(timed[j].id);
        }
      }
    }
    return ids;
  }, [selectedDayEvents]);

  const upcomingAppointments = useMemo(() => {
    return customEvents
      .filter((ev) => ev.date >= todayKey && !ev.completed)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
      })
      .slice(0, 6);
  }, [customEvents, todayKey]);

  const openCreateModal = (dateStr?: string, startTime?: string, presetCategory?: EventCategory) => {
    sound.playClick();
    setEditingId(null);
    setFormTitle('');
    setFormDate(dateStr || selectedDateKey);
    const hasTime = Boolean(startTime);
    setFormAllDay(presetCategory === 'annual' && !hasTime);
    const start = startTime || '10:00';
    const [sh, sm] = start.split(':').map(Number);
    const endHour = pad2(Math.min(23, (sh || 10) + 1));
    setFormStartTime(start);
    setFormEndTime(`${endHour}:${pad2(sm || 0)}`);
    setFormCategory(presetCategory || 'appointment');
    setFormLocation('');
    setFormNotes('');
    setFormReminder('15m before');
    setModalOpen(true);
  };

  const openEditModal = (ev: CalendarEvent) => {
    if (ev.isAnnualPreset) return;
    sound.playClick();
    setEditingId(ev.id);
    setFormTitle(ev.title);
    setFormDate(ev.date);
    setFormAllDay(ev.allDay);
    setFormStartTime(ev.startTime || '09:00');
    setFormEndTime(ev.endTime || '10:00');
    setFormCategory(ev.category);
    setFormLocation(ev.location || '');
    setFormNotes(ev.notes || '');
    setFormReminder(ev.reminder || '15m before');
    setModalOpen(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    sound.playNotification();

    const payload: CalendarEvent = {
      id: editingId || `ev-${Date.now()}`,
      title: formTitle.trim(),
      date: formDate,
      allDay: formAllDay,
      startTime: formAllDay ? undefined : formStartTime,
      endTime: formAllDay ? undefined : formEndTime,
      category: formCategory,
      location: formLocation.trim() || undefined,
      notes: formNotes.trim() || undefined,
      reminder: formReminder,
      completed: editingId
        ? customEvents.find((item) => item.id === editingId)?.completed
        : false,
    };

    if (editingId) {
      setCustomEvents((prev) => prev.map((item) => (item.id === editingId ? payload : item)));
    } else {
      setCustomEvents((prev) => [...prev, payload]);
    }
    setSelectedDateKey(formDate);
    setCursorDate(parseDateKey(formDate));
    setModalOpen(false);
  };

  const handleDeleteEvent = (id: string) => {
    sound.playWindowClose();
    setCustomEvents((prev) => prev.filter((e) => e.id !== id));
  };

  const handleToggleCompleted = (id: string) => {
    sound.playClick();
    setCustomEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, completed: !e.completed } : e))
    );
  };

  const handleExportICS = () => {
    sound.playClick();
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Aetheris Liquid OS//Calendar//EN',
    ];
    for (const ev of [...customEvents, ...getAnnualEventsForYear(activeYear)]) {
      const compactDate = ev.date.replace(/-/g, '');
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${ev.id}@aetheris.os`);
      lines.push(`SUMMARY:${ev.title}`);
      if (ev.allDay || !ev.startTime) {
        lines.push(`DTSTART;VALUE=DATE:${compactDate}`);
      } else {
        const st = ev.startTime.replace(':', '') + '00';
        const et = (ev.endTime || ev.startTime).replace(':', '') + '00';
        lines.push(`DTSTART:${compactDate}T${st}`);
        lines.push(`DTEND:${compactDate}T${et}`);
      }
      if (ev.location) lines.push(`LOCATION:${ev.location}`);
      if (ev.notes) lines.push(`DESCRIPTION:${ev.notes.replace(/\n/g, ' ')}`);
      lines.push('END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aetheris-calendar-${activeYear}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navigate = (dir: -1 | 1) => {
    sound.playClick();
    const next = new Date(cursorDate);
    if (view === 'month') next.setMonth(next.getMonth() + dir);
    else if (view === 'week') next.setDate(next.getDate() + dir * 7);
    else if (view === 'day') {
      next.setDate(next.getDate() + dir);
      setSelectedDateKey(toDateKey(next));
    } else next.setFullYear(next.getFullYear() + dir);
    setCursorDate(next);
  };

  const jumpToToday = () => {
    sound.playClick();
    const now = new Date();
    setCursorDate(now);
    setSelectedDateKey(toDateKey(now));
  };

  // Build 42-day Month grid
  const monthGridDays = useMemo(() => {
    const y = cursorDate.getFullYear();
    const m = cursorDate.getMonth();
    const firstDay = new Date(y, m, 1);
    const startOffset = firstDay.getDay();
    const start = new Date(y, m, 1 - startOffset);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return {
        date: d,
        key: toDateKey(d),
        inCurrentMonth: d.getMonth() === m,
      };
    });
  }, [cursorDate]);

  // Build 7-day Week grid
  const weekDays = useMemo(() => {
    const base = parseDateKey(selectedDateKey);
    const start = new Date(base);
    start.setDate(base.getDate() - base.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return { date: d, key: toDateKey(d) };
    });
  }, [selectedDateKey]);

  const timeSlots = useMemo(() => Array.from({ length: 16 }, (_, i) => i + 7), []); // 07:00 .. 22:00

  const headerTitle = useMemo(() => {
    if (view === 'year') return `${activeYear}`;
    if (view === 'day') {
      const d = parseDateKey(selectedDateKey);
      return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    }
    if (view === 'week') {
      const first = weekDays[0].date;
      const last = weekDays[6].date;
      if (first.getMonth() === last.getMonth()) {
        return `${MONTH_NAMES[first.getMonth()]} ${first.getDate()}–${last.getDate()}, ${first.getFullYear()}`;
      }
      return `${SHORT_MONTHS[first.getMonth()]} ${first.getDate()} – ${SHORT_MONTHS[last.getMonth()]} ${last.getDate()}, ${last.getFullYear()}`;
    }
    return `${MONTH_NAMES[cursorDate.getMonth()]} ${cursorDate.getFullYear()}`;
  }, [view, activeYear, cursorDate, selectedDateKey, weekDays]);

  return (
    <div className="flex h-full w-full bg-slate-950/80 backdrop-blur-xl text-slate-100 select-none overflow-hidden">
      {/* Left Sidebar: Selected Day Agenda + Upcoming + Annual Toggle */}
      <aside className="w-72 border-r border-white/10 bg-white/[0.02] flex flex-col shrink-0">
        <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500/30 to-cyan-400/30 border border-white/15 flex items-center justify-center">
              <CalendarIcon className="w-4 h-4 text-sky-300" />
            </div>
            <div>
              <div className="text-xs font-bold text-white tracking-tight">Liquid Calendar</div>
              <div className="text-[10px] text-slate-400">Events & Appointments</div>
            </div>
          </div>
          <button
            onClick={() => openCreateModal(selectedDateKey)}
            className="px-2.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1 shadow-lg shadow-sky-500/20 transition-all cursor-pointer active:scale-95"
            title="Schedule event or appointment"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            New
          </button>
        </div>

        {/* Selected Day Agenda */}
        <div className="p-4 border-b border-white/10 flex-1 overflow-y-auto space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">
                Selected Day
              </div>
              <div className="text-sm font-bold text-white mt-0.5">
                {parseDateKey(selectedDateKey).toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </div>
            </div>
            <button
              onClick={() => openCreateModal(selectedDateKey, '11:00', 'appointment')}
              className="text-[11px] px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer"
            >
              + Add
            </button>
          </div>

          {conflictingEventIds.size > 0 && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-[11px] text-amber-200">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              <span>Overlapping appointments detected</span>
            </div>
          )}

          {selectedDayEvents.length === 0 ? (
            <div className="py-6 px-3 rounded-2xl border border-dashed border-white/10 text-center">
              <CalendarDays className="w-7 h-7 text-slate-600 mx-auto mb-1.5" />
              <p className="text-xs text-slate-400">No events on this date</p>
              <button
                onClick={() => openCreateModal(selectedDateKey)}
                className="mt-2 text-[11px] text-sky-400 hover:text-sky-300 font-medium cursor-pointer"
              >
                + Schedule appointment
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {selectedDayEvents.map((ev) => {
                const meta = CATEGORY_META[ev.category];
                const hasConflict = conflictingEventIds.has(ev.id);
                return (
                  <div
                    key={ev.id}
                    className={`group p-2.5 rounded-xl border border-white/10 border-l-2 ${meta.border} ${meta.bg} transition-all`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        {!ev.isAnnualPreset ? (
                          <button
                            onClick={() => handleToggleCompleted(ev.id)}
                            className="mt-0.5 text-slate-300 hover:text-white cursor-pointer shrink-0"
                            title={ev.completed ? 'Mark active' : 'Mark completed'}
                          >
                            {ev.completed ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </button>
                        ) : (
                          <Star className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-semibold truncate ${
                              ev.completed ? 'line-through text-slate-400' : 'text-white'
                            }`}
                          >
                            {ev.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] text-slate-300">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5 text-slate-400" />
                              {ev.allDay
                                ? 'All day'
                                : `${ev.startTime}${ev.endTime ? ` – ${ev.endTime}` : ''}`}
                            </span>
                            {hasConflict && (
                              <span className="text-amber-300 font-semibold">Conflict</span>
                            )}
                          </div>
                          {ev.location && (
                            <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400 truncate">
                              <MapPin className="w-2.5 h-2.5 shrink-0" />
                              <span className="truncate">{ev.location}</span>
                            </div>
                          )}
                          {ev.notes && (
                            <p className="text-[10px] text-slate-400 mt-1 line-clamp-2">{ev.notes}</p>
                          )}
                        </div>
                      </div>

                      {!ev.isAnnualPreset && (
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          <button
                            onClick={() => openEditModal(ev)}
                            className="p-1 rounded-md hover:bg-white/15 text-slate-300 cursor-pointer"
                            title="Edit"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteEvent(ev.id)}
                            className="p-1 rounded-md hover:bg-rose-500/25 text-rose-300 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Upcoming Appointments Queue */}
          <div className="pt-3 border-t border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <ListChecks className="w-3 h-3 text-sky-400" />
                Upcoming Schedule
              </span>
              <span className="text-[10px] text-slate-500">{upcomingAppointments.length}</span>
            </div>
            <div className="space-y-1.5">
              {upcomingAppointments.length === 0 ? (
                <p className="text-[11px] text-slate-500">No upcoming appointments.</p>
              ) : (
                upcomingAppointments.map((ev) => (
                  <button
                    key={ev.id}
                    onClick={() => {
                      sound.playClick();
                      setSelectedDateKey(ev.date);
                      setCursorDate(parseDateKey(ev.date));
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/8 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${CATEGORY_META[ev.category].dot}`} />
                      <span className="text-[11px] font-medium text-slate-200 truncate">{ev.title}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                      {ev.date.slice(5)} {ev.startTime || ''}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Bottom Controls: Annual Events Toggle & Export */}
        <div className="p-3 bg-white/[0.02] space-y-2">
          <label className="flex items-center justify-between px-2.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 cursor-pointer transition-colors">
            <span className="flex items-center gap-2 text-xs text-slate-200 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Annual Year Events
            </span>
            <input
              type="checkbox"
              checked={showAnnualEvents}
              onChange={(e) => {
                sound.playClick();
                setShowAnnualEvents(e.target.checked);
              }}
              className="accent-amber-400 w-3.5 h-3.5 cursor-pointer"
            />
          </label>
          <button
            onClick={handleExportICS}
            className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-[11px] font-medium text-slate-200 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-sky-400" />
            Export {activeYear} (.ics)
          </button>
        </div>
      </aside>

      {/* Main Calendar Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Toolbar */}
        <header className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <button
              onClick={jumpToToday}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              Today
            </button>
            <div className="flex items-center gap-1">
              <button
                onClick={() => navigate(-1)}
                className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 cursor-pointer"
                title="Previous"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigate(1)}
                className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 cursor-pointer"
                title="Next"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <h2 className="text-base font-bold text-white tracking-tight ml-1">{headerTitle}</h2>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search events..."
                className="w-40 sm:w-48 bg-white/5 border border-white/15 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400/60"
              />
            </div>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as EventCategory | 'all')}
              className="bg-slate-900/90 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-400/60 cursor-pointer"
            >
              <option value="all">All Categories</option>
              <option value="appointment">Appointments</option>
              <option value="work">Work</option>
              <option value="personal">Personal</option>
              <option value="deadline">Deadlines</option>
              <option value="annual">Annual Events</option>
            </select>

            {/* View Switcher */}
            <div className="flex items-center p-0.5 rounded-xl bg-white/5 border border-white/10">
              {(['day', 'week', 'month', 'year'] as CalendarView[]).map((v) => (
                <button
                  key={v}
                  onClick={() => {
                    sound.playClick();
                    setView(v);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                    view === v
                      ? 'bg-sky-500 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <div className="flex-1 overflow-y-auto p-4">
          {view === 'month' && (
            <div className="h-full flex flex-col min-h-[480px]">
              <div className="grid grid-cols-7 gap-1.5 mb-1.5">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400 py-1"
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 grid-rows-6 gap-1.5 flex-1">
                {monthGridDays.map(({ date, key, inCurrentMonth }) => {
                  const dayEvents = eventsByDate[key] || [];
                  const isToday = key === todayKey;
                  const isSelected = key === selectedDateKey;
                  return (
                    <div
                      key={key}
                      onClick={() => {
                        sound.playClick();
                        setSelectedDateKey(key);
                      }}
                      onDoubleClick={() => openCreateModal(key)}
                      className={`group relative rounded-xl p-1.5 border transition-all flex flex-col cursor-pointer overflow-hidden ${
                        isSelected
                          ? 'bg-sky-500/15 border-sky-400/70 ring-1 ring-sky-400/40'
                          : inCurrentMonth
                          ? 'bg-white/[0.03] border-white/8 hover:bg-white/[0.07] hover:border-white/20'
                          : 'bg-white/[0.01] border-white/[0.04] opacity-45 hover:opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums ${
                            isToday
                              ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/30'
                              : isSelected
                              ? 'text-sky-300'
                              : 'text-slate-200'
                          }`}
                        >
                          {date.getDate()}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openCreateModal(key);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-0.5 rounded-md hover:bg-white/15 text-slate-300 transition-opacity cursor-pointer"
                          title="Add event on this day"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="space-y-0.5 overflow-hidden">
                        {dayEvents.slice(0, 3).map((ev) => (
                          <div
                            key={ev.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDateKey(key);
                              if (!ev.isAnnualPreset) openEditModal(ev);
                            }}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium truncate border ${CATEGORY_META[ev.category].badge} ${
                              ev.completed ? 'line-through opacity-60' : ''
                            }`}
                            title={`${ev.startTime ? `${ev.startTime} ` : ''}${ev.title}`}
                          >
                            {!ev.allDay && ev.startTime ? `${ev.startTime} ` : ''}
                            {ev.title}
                          </div>
                        ))}
                        {dayEvents.length > 3 && (
                          <div className="text-[10px] text-slate-400 px-1 font-medium">
                            +{dayEvents.length - 3} more
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {view === 'week' && (
            <div className="flex flex-col border border-white/10 rounded-2xl overflow-hidden bg-white/[0.02]">
              <div className="grid grid-cols-8 border-b border-white/10 bg-white/[0.03]">
                <div className="p-2.5 text-[11px] font-semibold text-slate-400 border-r border-white/10">
                  Time
                </div>
                {weekDays.map(({ date, key }) => {
                  const isToday = key === todayKey;
                  const isSelected = key === selectedDateKey;
                  const allDayEvs = (eventsByDate[key] || []).filter((e) => e.allDay);
                  return (
                    <div
                      key={key}
                      onClick={() => setSelectedDateKey(key)}
                      className={`p-2 text-center border-r border-white/10 last:border-r-0 cursor-pointer transition-colors ${
                        isSelected ? 'bg-sky-500/15' : 'hover:bg-white/5'
                      }`}
                    >
                      <div className="text-[10px] font-semibold uppercase text-slate-400">
                        {WEEKDAYS[date.getDay()]}
                      </div>
                      <div
                        className={`inline-flex w-7 h-7 mt-0.5 rounded-full items-center justify-center text-xs font-bold ${
                          isToday ? 'bg-sky-500 text-slate-950' : 'text-white'
                        }`}
                      >
                        {date.getDate()}
                      </div>
                      {allDayEvs.length > 0 && (
                        <div className="mt-1 space-y-0.5">
                          {allDayEvs.slice(0, 2).map((ev) => (
                            <div
                              key={ev.id}
                              className={`text-[9px] px-1 py-0.5 rounded truncate border ${CATEGORY_META[ev.category].badge}`}
                            >
                              {ev.title}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="divide-y divide-white/5">
                {timeSlots.map((hour) => {
                  const hourLabel = `${pad2(hour)}:00`;
                  return (
                    <div key={hour} className="grid grid-cols-8 min-h-[46px]">
                      <div className="px-2 py-1.5 text-[11px] font-mono text-slate-400 border-r border-white/10 text-right">
                        {hourLabel}
                      </div>
                      {weekDays.map(({ key }) => {
                        const slotEvents = (eventsByDate[key] || []).filter(
                          (e) => !e.allDay && e.startTime && Number(e.startTime.split(':')[0]) === hour
                        );
                        return (
                          <div
                            key={`${key}-${hour}`}
                            onClick={() => openCreateModal(key, hourLabel, 'appointment')}
                            className="p-1 border-r border-white/5 last:border-r-0 hover:bg-sky-500/10 cursor-pointer transition-colors space-y-1"
                            title={`Schedule appointment at ${hourLabel}`}
                          >
                            {slotEvents.map((ev) => (
                              <div
                                key={ev.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedDateKey(key);
                                  openEditModal(ev);
                                }}
                                className={`px-1.5 py-1 rounded-lg text-[10px] font-semibold border truncate ${CATEGORY_META[ev.category].badge}`}
                              >
                                {ev.startTime} {ev.title}
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {view === 'day' && (
            <div className="max-w-3xl mx-auto space-y-3">
              {/* All-day / Annual Banner for this day */}
              {selectedDayEvents.some((e) => e.allDay) && (
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-400/25 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    All-Day & Annual Observances
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedDayEvents
                      .filter((e) => e.allDay)
                      .map((ev) => (
                        <div
                          key={ev.id}
                          onClick={() => !ev.isAnnualPreset && openEditModal(ev)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${CATEGORY_META[ev.category].badge} ${
                            !ev.isAnnualPreset ? 'cursor-pointer' : ''
                          }`}
                        >
                          {ev.title}
                          {ev.notes && (
                            <span className="ml-2 text-[10px] opacity-80 font-normal">· {ev.notes}</span>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Hourly Appointment Scheduler */}
              <div className="border border-white/10 rounded-2xl overflow-hidden bg-white/[0.02] divide-y divide-white/5">
                {timeSlots.map((hour) => {
                  const hourLabel = `${pad2(hour)}:00`;
                  const slotEvents = selectedDayEvents.filter(
                    (e) => !e.allDay && e.startTime && Number(e.startTime.split(':')[0]) === hour
                  );
                  return (
                    <div
                      key={hour}
                      onClick={() => openCreateModal(selectedDateKey, hourLabel, 'appointment')}
                      className="flex items-stretch min-h-[54px] hover:bg-sky-500/[0.07] cursor-pointer transition-colors group"
                    >
                      <div className="w-20 px-3 py-2 text-xs font-mono text-slate-400 border-r border-white/10 flex items-start justify-end shrink-0">
                        {hourLabel}
                      </div>
                      <div className="flex-1 p-2 flex flex-wrap items-center gap-2">
                        {slotEvents.length === 0 ? (
                          <span className="text-[11px] text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
                            + Click to schedule appointment at {hourLabel}
                          </span>
                        ) : (
                          slotEvents.map((ev) => (
                            <div
                              key={ev.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditModal(ev);
                              }}
                              className={`flex-1 min-w-[200px] px-3 py-2 rounded-xl border ${CATEGORY_META[ev.category].badge} flex items-center justify-between gap-2`}
                            >
                              <div>
                                <div className="text-xs font-bold">{ev.title}</div>
                                <div className="text-[10px] opacity-80">
                                  {ev.startTime}
                                  {ev.endTime ? ` – ${ev.endTime}` : ''}
                                  {ev.location ? ` · ${ev.location}` : ''}
                                </div>
                              </div>
                              <Edit3 className="w-3.5 h-3.5 opacity-70" />
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {view === 'year' && (
            <div className="space-y-6">
              {/* 12-Month Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {MONTH_NAMES.map((mName, mIdx) => {
                  const firstDay = new Date(activeYear, mIdx, 1);
                  const daysInMonth = new Date(activeYear, mIdx + 1, 0).getDate();
                  const leadBlanks = firstDay.getDay();

                  return (
                    <div
                      key={mName}
                      className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-white/20 transition-colors"
                    >
                      <button
                        onClick={() => {
                          sound.playClick();
                          setCursorDate(new Date(activeYear, mIdx, 1));
                          setView('month');
                        }}
                        className="text-xs font-bold text-sky-300 hover:text-sky-200 mb-2 flex items-center justify-between w-full cursor-pointer"
                      >
                        <span>{mName}</span>
                        <span className="text-[10px] text-slate-500 font-normal">Open</span>
                      </button>

                      <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
                        {SHORT_WEEKDAYS.map((w, wi) => (
                          <span key={wi} className="text-[9px] font-semibold text-slate-500">
                            {w}
                          </span>
                        ))}
                      </div>

                      <div className="grid grid-cols-7 gap-0.5 text-center">
                        {Array.from({ length: leadBlanks }).map((_, bi) => (
                          <span key={`b-${bi}`} className="h-6" />
                        ))}
                        {Array.from({ length: daysInMonth }, (_, di) => {
                          const dayNum = di + 1;
                          const key = `${activeYear}-${pad2(mIdx + 1)}-${pad2(dayNum)}`;
                          const dayEvs = eventsByDate[key] || [];
                          const isToday = key === todayKey;
                          const isSelected = key === selectedDateKey;
                          const hasAnnual = dayEvs.some((e) => e.category === 'annual');
                          const hasCustom = dayEvs.some((e) => !e.isAnnualPreset);

                          return (
                            <button
                              key={key}
                              onClick={() => {
                                sound.playClick();
                                setSelectedDateKey(key);
                                setCursorDate(parseDateKey(key));
                              }}
                              onDoubleClick={() => openCreateModal(key)}
                              title={
                                dayEvs.length > 0
                                  ? dayEvs.map((e) => e.title).join(' | ')
                                  : `Select ${key}`
                              }
                              className={`relative h-6 rounded-md text-[10px] font-medium flex items-center justify-center transition-all cursor-pointer ${
                                isToday
                                  ? 'bg-sky-500 text-slate-950 font-bold'
                                  : isSelected
                                  ? 'bg-white/25 text-white font-bold ring-1 ring-sky-400'
                                  : hasCustom
                                  ? 'bg-indigo-500/30 text-indigo-200 font-semibold hover:bg-indigo-500/45'
                                  : hasAnnual
                                  ? 'bg-amber-500/25 text-amber-200 font-semibold hover:bg-amber-500/40'
                                  : 'text-slate-300 hover:bg-white/10'
                              }`}
                            >
                              {dayNum}
                              {dayEvs.length > 0 && !isToday && (
                                <span
                                  className={`absolute bottom-0.5 w-1 h-1 rounded-full ${
                                    hasCustom ? 'bg-sky-300' : 'bg-amber-300'
                                  }`}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Annual Events & Highlights Directory for Selected Year */}
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      Specific & Notable Events of {activeYear}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Click any milestone to jump to that date or schedule around it.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {[...customEvents.filter((e) => e.date.startsWith(`${activeYear}-`)), ...getAnnualEventsForYear(activeYear)]
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .map((ev) => (
                      <button
                        key={ev.id}
                        onClick={() => {
                          sound.playClick();
                          setSelectedDateKey(ev.date);
                          setCursorDate(parseDateKey(ev.date));
                          setView('month');
                        }}
                        className={`p-3 rounded-xl border text-left transition-all hover:scale-[1.01] cursor-pointer ${CATEGORY_META[ev.category].badge}`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[10px] font-mono uppercase opacity-80">
                            {parseDateKey(ev.date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                          <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/25">
                            {CATEGORY_META[ev.category].label}
                          </span>
                        </div>
                        <div className="text-xs font-bold truncate">{ev.title}</div>
                        {ev.notes && (
                          <div className="text-[10px] opacity-80 truncate mt-0.5">{ev.notes}</div>
                        )}
                      </button>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Event & Appointment Modal */}
      {modalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveEvent}
            className="w-full max-w-md rounded-2xl bg-slate-900/95 border border-white/20 shadow-2xl p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-sky-400" />
                {editingId ? 'Edit Event / Appointment' : 'Schedule Event or Appointment'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Title</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g., Doctor Appointment, Project Review..."
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Date</label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as EventCategory)}
                    className="w-full bg-slate-950 border border-white/15 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-400"
                  >
                    <option value="appointment">Appointment</option>
                    <option value="work">Work</option>
                    <option value="personal">Personal</option>
                    <option value="deadline">Deadline</option>
                    <option value="annual">Special Day</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10">
                <span className="text-slate-300 font-medium">All-day event</span>
                <input
                  type="checkbox"
                  checked={formAllDay}
                  onChange={(e) => setFormAllDay(e.target.checked)}
                  className="accent-sky-400 w-4 h-4 cursor-pointer"
                />
              </div>

              {!formAllDay && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1 font-medium">Start Time</label>
                    <input
                      type="time"
                      value={formStartTime}
                      onChange={(e) => setFormStartTime(e.target.value)}
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1 font-medium">End Time</label>
                    <input
                      type="time"
                      value={formEndTime}
                      onChange={(e) => setFormEndTime(e.target.value)}
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Location</label>
                  <input
                    type="text"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="Room, address, link..."
                    className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium flex items-center gap-1">
                    <Bell className="w-3 h-3 text-sky-400" /> Reminder
                  </label>
                  <select
                    value={formReminder}
                    onChange={(e) => setFormReminder(e.target.value)}
                    className="w-full bg-slate-950 border border-white/15 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-400"
                  >
                    <option value="At time">At time</option>
                    <option value="15m before">15 min before</option>
                    <option value="30m before">30 min before</option>
                    <option value="1h before">1 hour before</option>
                    <option value="1 day before">1 day before</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Notes</label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Optional details..."
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-sky-400 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold shadow-lg shadow-sky-500/20 cursor-pointer"
              >
                {editingId ? 'Save Changes' : 'Add to Calendar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
