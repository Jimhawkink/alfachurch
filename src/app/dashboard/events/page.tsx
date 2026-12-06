'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Calendar, Sparkles, Sun, Users, Plus, Search, Download, Printer,
  RefreshCw, Edit3, Trash2, ChevronLeft, ChevronRight, MapPin, Clock,
  CheckCircle2, Ticket, Layers, Flame, Award, Heart, BookOpen,
} from 'lucide-react';
import { fetchTable, insertRecord, updateRecord, deleteRecord, exportCsv } from '@/lib/client-api';
import { fmtDate, fmtKES } from '@/lib/church-utils';
import { useChurchTradition } from '@/components/ChurchTraditionContext';
import {
  getQuarterSabbaths,
  getNextSabbathDate,
  getNextSundayDate,
  getFridayVespersForSabbath,
  getWeekdayMeta,
} from '@/lib/sabbath-calendar';
import { UltraModalShell } from '@/components/UltraModalShell';
import { UltraHeroCard } from '@/components/UltraHeroCard';

type EvTab = 'calendar' | 'list' | 'rsvp';

const EVENT_CATEGORIES = [
  { id: 'Service', label: 'Special Service', icon: Sparkles, tint: 'from-emerald-500 to-teal-600' },
  { id: 'Conference', label: 'Camp / Conference', icon: Flame, tint: 'from-blue-500 to-indigo-600' },
  { id: 'Youth Camp', label: 'AY / Youth', icon: Award, tint: 'from-violet-500 to-purple-600' },
  { id: 'Crusade', label: 'Evangelism', icon: Sun, tint: 'from-amber-500 to-orange-600' },
  { id: 'Leadership Training', label: 'Elders / Leaders', icon: Users, tint: 'from-cyan-500 to-blue-600' },
  { id: 'Fellowship', label: 'Holy Communion / Meal', icon: Heart, tint: 'from-rose-500 to-pink-600' },
] as const;

const SABBATH_QUARTER_PRESETS = [
  { title: 'Holy Communion Sabbath (Ordinance of Humility)', category: 'Fellowship', location: 'Main Sanctuary', organizer: 'Elders & Deacons', description: 'Quarterly Foot-Washing & Lord\'s Supper during Divine Service (Saturday).' },
  { title: '13th Sabbath Mission Offering & Children Program', category: 'Service', location: 'Main Sanctuary', organizer: 'Sabbath School Dept.', description: 'End-of-quarter children & youth missions presentation and special 13th Sabbath offering.' },
  { title: 'Pathfinder & Adventurer Induction Day', category: 'Youth Camp', location: 'Main Sanctuary & Grounds', organizer: 'Adventist Youth (AY)', description: 'Annual scarfing, parade, Bible bowl, and honors ceremony for Pathfinders & Adventurers.' },
  { title: 'Week of Spiritual Emphasis & Sunset Vespers', category: 'Conference', location: 'Main Sanctuary', organizer: 'Pastoral Office', description: 'Evening sunset revival & prayer meetings culminating on High Sabbath.' },
  { title: 'Annual Camp Meeting Convocation', category: 'Conference', location: 'Camp Ground / Main Sanctuary', organizer: 'Church Board', description: 'Week-long spiritual feasting, family seminars, and Sabbath afternoon revival.' },
];

const SUNDAY_SEASON_PRESETS = [
  { title: 'Thanksgiving & Harvest Celebration Sunday', category: 'Service', location: 'Main Sanctuary', organizer: 'Pastoral & Finance Board', description: 'Combined celebration service with family thanksgiving dedications.' },
  { title: 'Youth Ignite Live Worship Night', category: 'Youth Camp', location: 'Youth Chapel', organizer: 'Youth Ministry', description: 'Friday evening live praise, spoken word, and mentorship.' },
  { title: 'Overnight Kesha & Prayer Vigil', category: 'Conference', location: 'Main Sanctuary', organizer: 'Intercessory Team', description: 'All-night Friday prayer watch ending with early morning breakfast fellowship.' },
  { title: 'Leadership & Workers Mandate Retreat', category: 'Leadership Training', location: 'Fellowship Hall', organizer: 'Senior Pastor Office', description: 'Quarterly equipping session for deacons, ushers, cell leaders, and ministry heads.' },
];

export default function UltraEventsCalendarPage() {
  const { tradition, scopedTradition, meta, switchVersion } = useChurchTradition();
  const [events, setEvents] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [rsvps, setRsvps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<EvTab>('calendar');
  const [monthCursor, setMonthCursor] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [evForm, setEvForm] = useState({
    title: '',
    category: 'Service',
    start_datetime: `${new Date().toISOString().slice(0, 10)}T09:00`,
    location: 'Main Sanctuary',
    organizer: '',
    capacity: '500',
    registration_fee: '0',
    is_published: true,
    description: '',
    worship_tradition: 'sabbath',
  });

  const safeFetch = async (table: string, limit = 300) => {
    try {
      return await fetchTable(table, limit);
    } catch {
      return [];
    }
  };

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [ev, sv, rs] = await Promise.all([
        safeFetch('events_church', 300),
        safeFetch('services_church', 200),
        safeFetch('event_registrations_church', 300),
      ]);
      setEvents(ev);
      setServices(sv);
      setRsvps(rs);
      if (isRefresh) toast.success(`${meta.label} calendar synced`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [meta.label, tradition, switchVersion]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openNewModal = (dateIso?: string, preset?: { title: string; category: string; location: string; organizer: string; description: string }) => {
    const qSabbaths = getQuarterSabbaths(monthCursor.getFullYear(), monthCursor.getMonth());
    const upcomingSat = getNextSabbathDate();
    let defaultDay = dateIso;
    let defaultTime = scopedTradition === 'sabbath' ? '08:30' : '09:30';

    if (!defaultDay) {
      if (scopedTradition === 'sabbath') {
        const t = (preset?.title || '').toLowerCase();
        if (t.includes('13th sabbath')) {
          defaultDay = qSabbaths[qSabbaths.length - 1]?.dateStr || upcomingSat;
        } else if (t.includes('communion')) {
          defaultDay = qSabbaths[Math.max(0, qSabbaths.length - 2)]?.dateStr || upcomingSat;
          defaultTime = '10:30';
        } else if (t.includes('vespers') || t.includes('spiritual emphasis')) {
          defaultDay = getFridayVespersForSabbath(upcomingSat);
          defaultTime = '18:00';
        } else {
          defaultDay = upcomingSat;
        }
      } else {
        defaultDay = getNextSundayDate();
      }
    }

    setEditing(null);
    setEvForm({
      title: preset?.title || '',
      category: preset?.category || 'Service',
      start_datetime: `${defaultDay}T${defaultTime}`,
      location: preset?.location || 'Main Sanctuary',
      organizer: preset?.organizer || (scopedTradition === 'sabbath' ? 'Sabbath Program Board' : 'Ministry Office'),
      capacity: '500',
      registration_fee: '0',
      is_published: true,
      description: preset?.description || '',
      worship_tradition: scopedTradition,
    });
    setModalOpen(true);
  };

  const [populatingQuarter, setPopulatingQuarter] = useState(false);

  const quarterSabbaths = useMemo(
    () => getQuarterSabbaths(monthCursor.getFullYear(), monthCursor.getMonth()),
    [monthCursor]
  );

  const sabbathByDate = useMemo(
    () => Object.fromEntries(quarterSabbaths.map((s) => [s.dateStr, s])),
    [quarterSabbaths]
  );

  const populateQuarterSabbathCalendar = async () => {
    if (!quarterSabbaths.length) return;
    setPopulatingQuarter(true);
    try {
      const qNum = quarterSabbaths[0].quarter;
      const yr = quarterSabbaths[0].year;
      const firstSat = quarterSabbaths[0].dateStr;
      const sixthSat = quarterSabbaths[Math.min(5, quarterSabbaths.length - 1)].dateStr;
      const ninthSat = quarterSabbaths[Math.min(8, quarterSabbaths.length - 1)].dateStr;
      const twelfthSat = quarterSabbaths[Math.max(0, quarterSabbaths.length - 2)].dateStr;
      const thirteenthSat = quarterSabbaths[quarterSabbaths.length - 1].dateStr;

      const quarterMilestones = [
        { title: `Q${qNum} ${yr} · 1st Sabbath Prayer & Fasting`, category: 'Service', dt: `${firstSat}T08:30`, org: 'Elders Council', desc: 'Opening Quarter Consecration, Sabbath School & Divine Worship.' },
        { title: `Q${qNum} ${yr} · Stewardship & Family Life Sabbath`, category: 'Seminar', dt: `${sixthSat}T08:30`, org: 'Family & Stewardship Dept.', desc: 'Biblical Family & Covenant Stewardship Emphasis Sabbath.' },
        { title: `Q${qNum} ${yr} · Adventist Youth & Pathfinder Day`, category: 'Youth Camp', dt: `${ninthSat}T08:30`, org: 'Adventist Youth (AY)', desc: 'AY & Pathfinder Parade, Bible Study & Community Impact.' },
        { title: `Q${qNum} ${yr} · Quarterly Holy Communion Sabbath`, category: 'Fellowship', dt: `${twelfthSat}T10:30`, org: 'Pastoral & Deacons Board', desc: 'Ordinance of Humility & Lord\'s Supper during Divine Service.' },
        { title: `Q${qNum} ${yr} · 13th Sabbath Mission Offering`, category: 'Service', dt: `${thirteenthSat}T08:30`, org: 'Sabbath School Dept.', desc: 'Children & Youth Quarterly Program with Special 13th Sabbath Offering.' },
      ];

      let added = 0;
      for (const m of quarterMilestones) {
        const exists = events.some((e) => String(e.title || '').toLowerCase() === m.title.toLowerCase());
        if (!exists) {
          await insertRecord('events_church', {
            title: m.title,
            category: m.category,
            start_datetime: m.dt,
            location: 'Main Sanctuary',
            organizer: m.org,
            capacity: 1000,
            registration_fee: 0,
            is_published: true,
            description: m.desc,
            worship_tradition: 'sabbath',
          });
          added++;
        }
      }
      toast.success(added > 0 ? `Added ${added} Q${qNum} Sabbath Calendar milestones` : `Q${qNum} Sabbath Calendar already populated!`);
      await loadAll();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setPopulatingQuarter(false);
    }
  };

  const openEditModal = (ev: any) => {
    setEditing(ev);
    setEvForm({
      title: ev.title || '',
      category: ev.category || 'Service',
      start_datetime: String(ev.start_datetime || '').slice(0, 16) || `${new Date().toISOString().slice(0, 10)}T09:00`,
      location: ev.location || 'Main Sanctuary',
      organizer: ev.organizer || '',
      capacity: String(ev.capacity ?? 500),
      registration_fee: String(ev.registration_fee ?? 0),
      is_published: ev.is_published !== false,
      description: ev.description || '',
      worship_tradition: ev.worship_tradition || scopedTradition,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evForm.title.trim()) {
      toast.error('Event / program title is required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: evForm.title.trim(),
        category: evForm.category,
        start_datetime: evForm.start_datetime,
        location: evForm.location.trim() || 'Main Sanctuary',
        organizer: evForm.organizer.trim() || null,
        capacity: Number(evForm.capacity || 0),
        registration_fee: Number(evForm.registration_fee || 0),
        is_published: evForm.is_published,
        description: evForm.description.trim() || null,
        worship_tradition: evForm.worship_tradition,
      };
      if (editing?.id) {
        await updateRecord('events_church', editing.id, payload);
        toast.success('Calendar event updated');
      } else {
        await insertRecord('events_church', payload);
        toast.success(`Added "${payload.title}" to ${payload.worship_tradition === 'sabbath' ? 'Sabbath' : 'Sunday'} Calendar`);
      }
      setModalOpen(false);
      await loadAll();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save event');
    } finally {
      setSaving(false);
    }
  };

  // Calendar grid generation (Monday -> Sunday cells)
  const calendarDays = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDate = new Date(year, month + 1, 0).getDate();
    const offset = (firstDay.getDay() + 6) % 7; // Mon=0 ... Sun=6
    const cells: { dateStr: string; dayNum: number; weekday: number; inMonth: boolean }[] = [];

    for (let i = offset - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({
        dateStr: d.toISOString().slice(0, 10),
        dayNum: d.getDate(),
        weekday: d.getDay(),
        inMonth: false,
      });
    }
    for (let dNum = 1; dNum <= lastDate; dNum++) {
      const d = new Date(year, month, dNum);
      cells.push({
        dateStr: `${year}-${String(month + 1).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`,
        dayNum: dNum,
        weekday: d.getDay(),
        inMonth: true,
      });
    }
    while (cells.length % 7 !== 0) {
      const nextIdx = cells.length - (offset + lastDate) + 1;
      const d = new Date(year, month + 1, nextIdx);
      cells.push({
        dateStr: d.toISOString().slice(0, 10),
        dayNum: d.getDate(),
        weekday: d.getDay(),
        inMonth: false,
      });
    }
    return cells;
  }, [monthCursor]);

  const monthPrefix = `${monthCursor.getFullYear()}-${String(monthCursor.getMonth() + 1).padStart(2, '0')}`;
  const sabbathsInMonth = calendarDays.filter((c) => c.inMonth && c.weekday === 6).length;
  const sundaysInMonth = calendarDays.filter((c) => c.inMonth && c.weekday === 0).length;
  const upcomingCount = events.filter((e) => String(e.start_datetime || '').slice(0, 10) >= new Date().toISOString().slice(0, 10)).length;

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (filterCat && e.category !== filterCat) return false;
      if (!q) return true;
      return `${e.title} ${e.location || ''} ${e.organizer || ''} ${e.category || ''}`.toLowerCase().includes(q);
    });
  }, [events, search, filterCat]);

  const activePresets = scopedTradition === 'sunday' ? SUNDAY_SEASON_PRESETS : SABBATH_QUARTER_PRESETS;
  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      {/* 1. 4 APSIMS HERO WAVE CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <UltraHeroCard variant="emerald" icon={<Calendar size={22} />} value={tradition === 'sunday' ? sundaysInMonth : sabbathsInMonth} label={tradition === 'sunday' ? 'Sundays This Month' : 'Sabbaths This Month'} badge={meta.shortLabel} />
        <UltraHeroCard variant="blue" icon={<Sparkles size={22} />} value={events.length} label="Scheduled Events" badge={`${upcomingCount} Upcoming`} />
        <UltraHeroCard variant="purple" icon={<BookOpen size={22} />} value={services.filter((s) => String(s.service_date || '').startsWith(monthPrefix)).length} label="Logged Worship Days" badge="This Month" />
        <UltraHeroCard variant="amber" icon={<Ticket size={22} />} value={rsvps.length} label="Portal & App RSVPs" badge="Active" />
      </div>

      {/* 2. LITURGICAL QUARTER PRESET BAR & QUICK ACTIONS */}
      <div className="bg-white/90 backdrop-blur-xl rounded-[22px] border border-white px-5 py-3.5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-600" />
            <h2 className="text-xs font-black text-slate-800">
              {meta.label} Calendar &amp; Quarterly Special Programs
            </h2>
            <span className="text-[10px] font-bold text-slate-400">({meta.scheduleSummary})</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {tradition !== 'sunday' && (
              <button
                type="button"
                disabled={populatingQuarter}
                onClick={populateQuarterSabbathCalendar}
                className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-black inline-flex items-center gap-1 transition disabled:opacity-50"
              >
                <Sparkles size={13} />
                {populatingQuarter ? 'Generating...' : `Auto-Populate Q${quarterSabbaths[0]?.quarter || 4} Sabbath Calendar`}
              </button>
            )}
            <button onClick={() => loadAll(true)} className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600" title="Refresh">
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button onClick={() => exportCsv(`church-calendar-${meta.id}.csv`, events)} className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 inline-flex items-center gap-1">
              <Download size={13} /> CSV
            </button>
            <button onClick={() => window.print()} className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 inline-flex items-center gap-1">
              <Printer size={13} /> Print
            </button>
            <button onClick={() => openNewModal()} className="px-4 py-2 rounded-xl text-white text-xs font-black inline-flex items-center gap-1.5 shadow-md" style={{ background: meta.gradient }}>
              <Plus size={14} /> Schedule Program / Event
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">1-Click {meta.shortLabel} Templates:</span>
          {activePresets.map((p) => (
            <button
              key={p.title}
              type="button"
              onClick={() => openNewModal(undefined, p)}
              className="px-2.5 py-1 rounded-full bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[10px] font-bold text-slate-700 hover:text-emerald-800 transition"
            >
              + {p.title.split('(')[0].trim()}
            </button>
          ))}
        </div>
      </div>

      {/* 3. PILL TABS */}
      <div className="bg-white/85 backdrop-blur-xl border border-white rounded-[24px] p-1.5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex items-center gap-1.5 overflow-x-auto no-print">
        {[
          { id: 'calendar', label: `${meta.shortLabel} Worship Calendar`, emoji: '🗓️' },
          { id: 'list', label: `Programs & Events (${events.length})`, emoji: '📋' },
          { id: 'rsvp', label: `RSVPs & Check-Ins (${rsvps.length})`, emoji: '🎟️' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as EvTab)}
            className={`px-4 py-2 rounded-full text-xs font-black flex items-center gap-1.5 transition shrink-0 ${
              tab === t.id ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow' : 'text-slate-600 hover:bg-blue-50'
            }`}
          >
            <span>{t.emoji}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: INTERACTIVE MONTHLY SABBATH & SUNDAY WORSHIP CALENDAR */}
      {tab === 'calendar' && (
        <div className="bg-white/95 rounded-[24px] border border-white shadow-[0_6px_28px_rgba(20,50,120,0.06)] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50"
              >
                <ChevronLeft size={15} />
              </button>
              <h3 className="text-base font-black text-slate-900 min-w-[170px] text-center">
                {monthCursor.toLocaleDateString('en-KE', { month: 'long', year: 'numeric' })}
              </h3>
              <button
                type="button"
                onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50"
              >
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                onClick={() => {
                  const n = new Date();
                  setMonthCursor(new Date(n.getFullYear(), n.getMonth(), 1));
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
              >
                Today
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
              {(tradition === 'sabbath' || tradition === 'all') && (
                <>
                  <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">🕯️ Fri Sunset Vespers</span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">🕊️ Sat Sabbath Worship</span>
                </>
              )}
              {(tradition === 'sunday' || tradition === 'all') && (
                <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 border border-blue-200">⛪ Sunday Celebration</span>
              )}
              <span className="text-slate-400">Click any date to schedule</span>
            </div>
          </div>

          <div className="grid grid-cols-7 bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500 text-center">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat (Sabbath)', 'Sun (Lord Day)'].map((d, idx) => (
              <div
                key={d}
                className={`py-2.5 px-1 ${
                  idx === 5 ? 'text-emerald-700 bg-emerald-50/70' : idx === 6 ? 'text-blue-700 bg-blue-50/70' : ''
                }`}
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {calendarDays.map((cell) => {
              const isFri = cell.weekday === 5;
              const isSat = cell.weekday === 6;
              const isSun = cell.weekday === 0;
              const isToday = cell.dateStr === todayStr;

              const dayEvents = events.filter((e) => String(e.start_datetime || '').slice(0, 10) === cell.dateStr);
              const dayServices = services.filter((s) => String(s.service_date || '').slice(0, 10) === cell.dateStr);

              const showSabbath = (tradition === 'sabbath' || tradition === 'all') && cell.inMonth && (isSat || isFri);
              const showSunday = (tradition === 'sunday' || tradition === 'all') && cell.inMonth && isSun;

              return (
                <div
                  key={cell.dateStr}
                  onClick={() => openNewModal(cell.dateStr)}
                  className={`min-h-[108px] p-1.5 sm:p-2 cursor-pointer transition hover:bg-blue-50/35 flex flex-col gap-1 ${
                    !cell.inMonth ? 'bg-slate-50/60 opacity-45' : isSat && tradition !== 'sunday' ? 'bg-emerald-50/25' : isSun && tradition !== 'sabbath' ? 'bg-blue-50/25' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black ${
                        isToday ? 'bg-indigo-600 text-white shadow' : isSat && tradition !== 'sunday' ? 'text-emerald-700' : isSun && tradition !== 'sabbath' ? 'text-blue-700' : 'text-slate-700'
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    {dayServices.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[9px] font-black">
                        {dayServices[0].total_attendance || 0} att
                      </span>
                    )}
                  </div>

                  {showSabbath && isFri && (
                    <div className="px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[9px] font-bold truncate">
                      🕯️ 6:00 PM Vespers
                    </div>
                  )}
                  {showSabbath && isSat && (() => {
                    const qSab = sabbathByDate[cell.dateStr];
                    return (
                      <div
                        title={qSab?.themeLabel || 'Sabbath School 8:30 AM · Divine Service 11:00 AM'}
                        className={`px-1.5 py-0.5 rounded-md border text-[9px] font-black truncate ${
                          qSab?.isThirteenth
                            ? 'bg-amber-100 border-amber-300 text-amber-900'
                            : 'bg-emerald-100 border-emerald-200 text-emerald-900'
                        }`}
                      >
                        🕊️ {qSab ? `Sabbath #${qSab.sabbathNumber}${qSab.isThirteenth ? ' (13th!)' : ''}` : 'Sabbath Worship'}
                      </div>
                    );
                  })()}
                  {showSunday && (
                    <div className="px-1.5 py-0.5 rounded-md bg-blue-100 border border-blue-200 text-blue-900 text-[9px] font-black truncate">
                      ⛪ Sunday Services
                    </div>
                  )}

                  {dayEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditModal(ev);
                      }}
                      className="w-full text-left px-1.5 py-0.5 rounded-md bg-violet-100 hover:bg-violet-200 border border-violet-200 text-violet-900 text-[9px] font-extrabold truncate"
                    >
                      • {ev.title}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: EVENTS DATAGRID */}
      {tab === 'list' && (
        <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search program or venue..." className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold" />
              </div>
              <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white">
                <option value="">All Categories</option>
                {['Service', 'Conference', 'Youth Camp', 'Crusade', 'Leadership Training', 'Seminar', 'Fellowship'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <button onClick={() => openNewModal()} className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold">+ Add Event</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date &amp; Program</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Venue</th>
                  <th className="px-4 py-3">Organizer</th>
                  <th className="px-4 py-3">Fee / Capacity</th>
                  <th className="px-4 py-3 text-right no-print">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={6} className="py-10 text-center text-slate-400">Loading calendar programs...</td></tr>
                ) : filteredEvents.length === 0 ? (
                  <tr><td colSpan={6} className="py-10 text-center text-slate-400">No events scheduled for {meta.label}. Click a template or calendar date!</td></tr>
                ) : filteredEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-blue-50/40">
                    <td className="px-4 py-3">
                      <p className="font-extrabold text-slate-900">{ev.title}</p>
                      <p className="text-[10px] text-slate-400">{fmtDate(ev.start_datetime)}</p>
                    </td>
                    <td className="px-4 py-3"><span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px]">{ev.category}</span></td>
                    <td className="px-4 py-3 text-slate-700">{ev.location}</td>
                    <td className="px-4 py-3 text-slate-600">{ev.organizer || '—'}</td>
                    <td className="px-4 py-3 font-mono font-bold text-emerald-700">{Number(ev.registration_fee) > 0 ? fmtKES(ev.registration_fee) : 'Free'} · Cap {ev.capacity || '∞'}</td>
                    <td className="px-4 py-3 text-right no-print">
                      <button onClick={() => openEditModal(ev)} className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"><Edit3 size={14} /></button>
                      <button onClick={async () => { if (confirm('Delete program?')) { await deleteRecord('events_church', ev.id); loadAll(); } }} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: RSVPS */}
      {tab === 'rsvp' && (
        <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
          <div className="p-4 border-b border-slate-100"><h3 className="text-sm font-black text-slate-900">Member Portal &amp; Mobile App Event RSVPs</h3></div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Event ID</th>
                  <th className="px-4 py-3">Attendee Name</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Guests</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rsvps.length === 0 ? (
                  <tr><td colSpan={5} className="py-10 text-center text-slate-400">No RSVPs recorded yet.</td></tr>
                ) : rsvps.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-mono font-bold">#{r.event_id}</td>
                    <td className="px-4 py-3 font-extrabold text-slate-900">{r.attendee_name}</td>
                    <td className="px-4 py-3">{r.attendee_phone || '—'}</td>
                    <td className="px-4 py-3 font-bold">{r.guests_count || 1}</td>
                    <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-black text-[10px]">{r.payment_status || 'Free'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ULTRA SPLIT-PANE CALENDAR EVENT MODAL */}
      <UltraModalShell
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-4xl"
        gradient={evForm.worship_tradition === 'sunday' ? 'linear-gradient(120deg, #071b45 0%, #2563eb 60%, #7c3aed 100%)' : 'linear-gradient(120deg, #041d29 0%, #059669 60%, #0d9488 100%)'}
        icon={<Calendar className="w-5 h-5 text-amber-300" />}
        title={editing ? 'Edit Sanctuary Program / Event' : 'Schedule Sabbath or Sunday Church Program'}
        subtitle="Tradition-Scoped Calendar Entry · Portal & Mobile App Synced"
        footer={
          <>
            <span className="text-xs text-slate-500">Target Sanctuary: <strong className="text-slate-900">{evForm.worship_tradition === 'sabbath' ? 'Sabbath Church' : 'Sunday Church'}</strong></span>
            <div className="flex gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold">Cancel</button>
              <button type="submit" form="ultra-event-form" disabled={saving} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-lg inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                {saving ? 'Saving...' : editing ? 'Update Program' : 'Publish to Calendar'}
              </button>
            </div>
          </>
        }
      >
        <form id="ultra-event-form" onSubmit={handleSave} className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1.5">Assign Congregation Tradition</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'sabbath', label: '🕯️ Sabbath Church (Sat)', cls: 'border-emerald-500 bg-emerald-50 text-emerald-900' },
                    { id: 'sunday', label: '⛪ Sunday Church (Sun)', cls: 'border-blue-500 bg-blue-50 text-blue-900' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEvForm({ ...evForm, worship_tradition: opt.id })}
                      className={`py-2 px-3 rounded-xl border text-xs font-black transition ${
                        evForm.worship_tradition === opt.id ? opt.cls : 'border-slate-200 bg-slate-50 text-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Program / Event Title *</label>
                <input required value={evForm.title} onChange={(e) => setEvForm({ ...evForm, title: e.target.value })} placeholder="e.g. Quarterly Holy Communion Sabbath" className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold" />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1.5">Program Category</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {EVENT_CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const active = evForm.category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setEvForm({ ...evForm, category: cat.id })}
                        className={`p-2 rounded-xl border text-left flex items-center gap-2 transition ${
                          active ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-slate-50/70'
                        }`}
                      >
                        <div className={`w-6 h-6 rounded-lg bg-gradient-to-br ${cat.tint} text-white flex items-center justify-center shrink-0`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[11px] font-bold text-slate-800 truncate">{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Date &amp; Start Time *</label>
                <input type="datetime-local" required value={evForm.start_datetime} onChange={(e) => setEvForm({ ...evForm, start_datetime: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Venue / Sanctuary</label>
                <input value={evForm.location} onChange={(e) => setEvForm({ ...evForm, location: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold" />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Organizer / Ministry</label>
                <input value={evForm.organizer} onChange={(e) => setEvForm({ ...evForm, organizer: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Capacity</label>
                  <input type="number" min={0} value={evForm.capacity} onChange={(e) => setEvForm({ ...evForm, capacity: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Fee (KES)</label>
                  <input type="number" min={0} value={evForm.registration_fee} onChange={(e) => setEvForm({ ...evForm, registration_fee: e.target.value })} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-bold" />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Program Outline &amp; Notes</label>
                <textarea rows={2} value={evForm.description} onChange={(e) => setEvForm({ ...evForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs" />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-[24px] bg-white border border-slate-200 shadow-lg overflow-hidden">
              <div className="p-4 text-white" style={{ background: evForm.worship_tradition === 'sunday' ? 'linear-gradient(135deg, #1e3a8a, #2563eb)' : 'linear-gradient(135deg, #064e3b, #059669)' }}>
                <span className="px-2 py-0.5 rounded-full bg-white/15 text-[9px] font-black uppercase">
                  {evForm.worship_tradition === 'sabbath' ? 'Sabbath Sanctuary Event' : 'Sunday Sanctuary Event'}
                </span>
                <h3 className="text-base font-black mt-2">{evForm.title || 'Program Title Preview'}</h3>
                <p className="text-[11px] text-white/85 flex items-center gap-1 mt-1"><Clock className="w-3.5 h-3.5" /> {fmtDate(evForm.start_datetime)}</p>
              </div>
              <div className="p-4 space-y-2.5 text-xs">
                <div className="flex items-center gap-2 text-slate-600"><MapPin className="w-4 h-4 text-blue-600" /> <strong>{evForm.location || 'Main Sanctuary'}</strong></div>
                <div className="flex items-center gap-2 text-slate-600"><Layers className="w-4 h-4 text-emerald-600" /> Category: <strong>{evForm.category}</strong></div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600">
                  {evForm.description || 'Details will appear on Member Portal & Mobile App.'}
                </div>
              </div>
            </div>
          </div>
        </form>
      </UltraModalShell>
    </div>
  );
}
