'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  LayoutDashboard, Users, UserPlus, CalendarCheck, HeartHandshake, Home,
  DollarSign, Target, Wallet, Heart, BookOpen, Calendar, MessageSquare,
  Box, Shield, Settings, LogOut, Menu, X, Maximize2, Minimize2, Plus,
  ChevronLeft, ChevronRight, ChevronDown, Search, Bell, User, Key,
  CreditCard, FileText, Sun, Sparkles, Layers,
} from 'lucide-react';
import { canRoleAccessModule } from '@/lib/church-utils';
import { ChurchTraditionProvider, useChurchTradition } from '@/components/ChurchTraditionContext';
import { ChurchTradition } from '@/lib/tradition';

const MENU_GROUPS = [
  {
    label: '',
    name: 'main',
    collapsible: false,
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, perm: 'dashboard' },
    ],
  },
  {
    label: 'Congregation',
    name: 'congregation',
    icon: Users,
    collapsible: true,
    items: [
      { href: '/dashboard/members', label: 'Members & Families', icon: Users, perm: 'members' },
      { href: '/dashboard/visitors', label: 'First-Timers & Follow-Up', icon: UserPlus, perm: 'visitors' },
      { href: '/dashboard/attendance', label: 'Service Attendance', icon: CalendarCheck, perm: 'attendance' },
      { href: '/dashboard/ministries', label: 'Ministries & Roster', icon: HeartHandshake, perm: 'ministries' },
      { href: '/dashboard/cell-groups', label: 'Cell Groups & Fellowships', icon: Home, perm: 'cell-groups' },
    ],
  },
  {
    label: 'Stewardship & Finance',
    name: 'finance',
    icon: DollarSign,
    collapsible: true,
    items: [
      { href: '/dashboard/giving', label: 'Tithes, Offerings & M-Pesa', icon: DollarSign, perm: 'giving' },
      { href: '/dashboard/pledges', label: 'Pledges & Building Fund', icon: Target, perm: 'pledges' },
      { href: '/dashboard/finance', label: 'Expenses, Welfare & Payroll', icon: Wallet, perm: 'finance' },
    ],
  },
  {
    label: 'Ministry & Media',
    name: 'ministry',
    icon: BookOpen,
    collapsible: true,
    items: [
      { href: '/dashboard/pastoral-care', label: 'Pastoral Care & Sacraments', icon: Heart, perm: 'pastoral-care' },
      { href: '/dashboard/sermons', label: 'Sermons & Media', icon: BookOpen, perm: 'sermons' },
      { href: '/dashboard/events', label: 'Events & Conferences', icon: Calendar, perm: 'events' },
      { href: '/dashboard/communication', label: 'SMS & Announcements', icon: MessageSquare, perm: 'communication' },
    ],
  },
  {
    label: 'Administration',
    name: 'admin',
    icon: Settings,
    collapsible: true,
    items: [
      { href: '/dashboard/assets', label: 'Church Assets', icon: Box, perm: 'assets' },
      { href: '/dashboard/users', label: 'Users, Roles & Audit', icon: Shield, perm: 'users' },
      { href: '/dashboard/settings', label: 'Settings & Backup', icon: Settings, perm: 'settings' },
    ],
  },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <ChurchTraditionProvider>
      <DashboardShell>{children}</DashboardShell>
    </ChurchTraditionProvider>
  );
}

function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { tradition, setTradition, meta } = useChurchTradition();
  const [user, setUser] = useState<any>(null);
  const [mounted, setMounted] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    congregation: true,
    finance: true,
    ministry: false,
    admin: false,
  });
  const [showNewActionMenu, setShowNewActionMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [pageLoading, setPageLoading] = useState(false);
  const prevPathRef = useRef(pathname);
  const navDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
    try {
      if (localStorage.getItem('church_sidebar_collapsed') === '1') setSidebarCollapsed(true);
    } catch {}

    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    const onDocClick = (e: MouseEvent) => {
      if (navDropdownRef.current && !navDropdownRef.current.contains(e.target as Node)) {
        setShowNewActionMenu(false);
        setShowUserMenu(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    fetch('/api/auth/session', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (!res?.authenticated) router.push('/');
        else setUser(res.user);
      })
      .catch(() => router.push('/'));
  }, [router]);

  useEffect(() => {
    if (!mounted) return;
    setExpandedGroups((prev) => {
      const next = { ...prev };
      let changed = false;
      MENU_GROUPS.forEach((g) => {
        const hit = g.items.some((it) =>
          it.href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(it.href)
        );
        if (hit && !next[g.name]) {
          next[g.name] = true;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [pathname, mounted]);

  useEffect(() => {
    if (prevPathRef.current !== pathname) {
      setPageLoading(true);
      prevPathRef.current = pathname;
      const t = setTimeout(() => setPageLoading(false), 650);
      return () => clearTimeout(t);
    }
  }, [pathname]);

  const toggleCollapsed = (next?: boolean) => {
    const val = typeof next === 'boolean' ? next : !sidebarCollapsed;
    setSidebarCollapsed(val);
    try {
      localStorage.setItem('church_sidebar_collapsed', val ? '1' : '0');
    } catch {}
  };

  const toggleGroup = (groupName: string) => {
    if (sidebarCollapsed) {
      toggleCollapsed(false);
      setExpandedGroups((prev) => ({ ...prev, [groupName]: true }));
    } else {
      setExpandedGroups((prev) => ({ ...prev, [groupName]: !prev[groupName] }));
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {}
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    localStorage.removeItem('church_user');
    toast.success('Signed out');
    router.push('/');
  };

  const isActive = (href: string) =>
    href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(href);

  const role = user?.role || 'super_admin';

  const filteredGroups = useMemo(
    () =>
      MENU_GROUPS.map((g) => ({
        ...g,
        items: g.items.filter((it) => canRoleAccessModule(role, it.perm)),
      })).filter((g) => g.items.length > 0),
    [role]
  );

  const allItems = useMemo(() => filteredGroups.flatMap((g) => g.items), [filteredGroups]);
  const paletteItems = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    return q ? allItems.filter((i) => i.label.toLowerCase().includes(q)) : allItems;
  }, [allItems, paletteQuery]);

  if (!mounted || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#eef5fe]">
        <div className="text-center">
          <div className="w-9 h-9 rounded-full border-3 border-slate-200 border-t-blue-600 animate-spin mx-auto mb-3" />
          <p className="text-slate-500 text-xs font-semibold">Loading Sanctuary Suite...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex text-slate-800 max-w-full [overflow-x:clip]"
      style={{
        background: 'linear-gradient(180deg, #e7f1fd 0%, #eef5fe 45%, #f4f8ff 100%)',
        fontFamily: "'Outfit', 'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
      {pageLoading && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            zIndex: 9999,
            background: 'linear-gradient(90deg, transparent 0%, #3b82f6 40%, #10b981 60%, transparent 100%)',
          }}
        />
      )}

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* ═══ DEEP ROYAL NAVY AURORA SIDEBAR (EXACT APSIMS STYLE) ═══ */}
      <aside
        className={`
          fixed top-0 left-0 h-full z-50 border-r border-white/10 shadow-[4px_0_26px_rgba(4,16,46,0.28)]
          transition-all duration-300 ease-in-out flex flex-col no-print
          ${sidebarCollapsed ? 'w-[68px]' : 'w-[258px]'}
          ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
        style={{ background: 'linear-gradient(180deg, #041d29 0%, #071b45 14%, #06183d 65%, #041130 100%)' }}
      >
        {/* Logo Header */}
        <div
          className={`relative flex items-center min-h-[64px] py-2 border-b border-white/10 ${
            sidebarCollapsed ? 'justify-center px-2' : 'px-3'
          }`}
        >
          <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center text-amber-300 font-black text-lg shadow-[0_4px_16px_rgba(34,197,94,0.38)] ring-1 ring-emerald-300/35">
            ✝
          </div>

          {!sidebarCollapsed && (
            <div className="ml-2.5 flex-1 min-w-0">
              <h1 className="font-black tracking-tight leading-tight text-white text-[13px] truncate">
                Alpha<span className="text-emerald-400">Church</span>
              </h1>
              <p className="text-[8.5px] text-emerald-300/90 font-bold tracking-widest uppercase mt-0.5 truncate">
                {tradition === 'sabbath' ? '🕯️ Sabbath Sanctuary' : tradition === 'sunday' ? '⛪ Sunday Sanctuary' : '🌐 Sabbath + Sunday'}
              </p>
            </div>
          )}

          {!sidebarCollapsed && (
            <button
              onClick={() => toggleCollapsed(true)}
              title="Collapse sidebar"
              className="hidden lg:flex flex-shrink-0 ml-1 items-center justify-center w-6 h-6 rounded-full bg-white/10 hover:bg-emerald-500/35 border border-white/15 hover:border-emerald-400/60 transition-all text-slate-300 hover:text-white shadow-sm"
            >
              <ChevronLeft size={13} />
            </button>
          )}

          <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden ml-auto text-slate-300 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {/* Expand Chevron inside Collapsed Rail */}
        {sidebarCollapsed && (
          <div className="hidden lg:flex justify-center pt-2">
            <button
              onClick={() => toggleCollapsed(false)}
              title="Expand sidebar"
              className="flex items-center justify-center w-8 h-6 rounded-lg bg-white/10 hover:bg-emerald-500/80 border border-white/15 text-slate-300 hover:text-white transition-all"
            >
              <ChevronRight size={13} />
            </button>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2.5 space-y-0.5">
          {!sidebarCollapsed && (
            <div className="mb-2.5 px-1">
              <div className="p-1 rounded-xl bg-white/5 border border-white/10 grid grid-cols-3 gap-1">
                {([
                  { id: 'sabbath', label: 'Sabbath' },
                  { id: 'sunday', label: 'Sunday' },
                  { id: 'all', label: 'Both' },
                ] as { id: ChurchTradition; label: string }[]).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setTradition(opt.id);
                      toast.success(`Switched to ${opt.id === 'sabbath' ? 'Sabbath Church' : opt.id === 'sunday' ? 'Sunday Church' : 'Combined Both'}`);
                    }}
                    className={`py-1 rounded-lg text-[10px] font-black transition-all ${
                      tradition === opt.id
                        ? opt.id === 'sabbath'
                          ? 'bg-emerald-500 text-white shadow'
                          : opt.id === 'sunday'
                            ? 'bg-blue-500 text-white shadow'
                            : 'bg-indigo-500 text-white shadow'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {filteredGroups.map((group) => {
            const isExpanded = expandedGroups[group.name];
            const GroupIcon = group.icon;
            const isGroupActive = group.items.some((item) => isActive(item.href));

            if (!group.label || !group.collapsible) {
              return group.items.map((item) => {
                const ItemIcon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all mb-1.5 ${
                      active
                        ? 'bg-gradient-to-r from-emerald-500 to-green-500 text-white shadow-[0_4px_14px_rgba(16,185,129,0.45)]'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    } ${sidebarCollapsed ? 'justify-center px-2' : ''}`}
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    <ItemIcon size={18} className={active ? 'text-white' : 'text-slate-300'} />
                    {!sidebarCollapsed && <span>{item.label}</span>}
                    {active && !sidebarCollapsed && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />}
                  </Link>
                );
              });
            }

            return (
              <div key={group.name} className="mb-0.5">
                <button
                  onClick={() => toggleGroup(group.name)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                    isGroupActive
                      ? 'text-emerald-300 bg-white/10 font-semibold'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  } ${sidebarCollapsed ? 'justify-center px-2' : ''}`}
                  title={sidebarCollapsed ? group.label : undefined}
                >
                  {GroupIcon && <GroupIcon size={17} className={isGroupActive ? 'text-emerald-400' : 'text-slate-300'} />}
                  {!sidebarCollapsed && (
                    <>
                      <span className="flex-1 text-left truncate">{group.label}</span>
                      <ChevronDown
                        size={14}
                        className={`text-slate-400 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180 text-emerald-300' : ''
                        }`}
                      />
                    </>
                  )}
                </button>

                <div
                  className={`overflow-hidden transition-all duration-200 ease-in-out ${
                    isExpanded && !sidebarCollapsed ? 'max-h-[800px] opacity-100' : 'max-h-0 opacity-0'
                  }`}
                >
                  <div className="ml-[20px] pl-3 mt-1 space-y-0.5 border-l border-white/15">
                    {group.items.map((item) => {
                      const ItemIcon = item.icon;
                      const active = isActive(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-2 px-2.5 py-[7px] rounded-lg text-[12.5px] transition-all ${
                            active
                              ? 'text-white bg-gradient-to-r from-emerald-500/90 to-teal-500/80 font-semibold shadow-[0_2px_10px_rgba(16,185,129,0.3)]'
                              : 'text-slate-300/90 hover:text-white hover:bg-white/10'
                          }`}
                        >
                          <ItemIcon size={14} className={active ? 'text-white' : 'text-slate-400'} />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        {/* Bottom User Panel */}
        <div className={`border-t border-white/10 ${sidebarCollapsed ? 'p-2' : 'p-3'}`}>
          {!sidebarCollapsed ? (
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white/10 border border-white/10 hover:bg-white/15 transition-colors">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-sm ring-1 ring-white/25"
                style={{ background: 'linear-gradient(135deg, #10b981, #0284c7)' }}
              >
                {user.full_name?.charAt(0)?.toUpperCase() || 'P'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[12.5px] font-semibold text-white truncate">{user.full_name}</p>
                <p className="text-[10.5px] text-emerald-300 capitalize font-medium">{String(user.role || '').replace('_', ' ')}</p>
              </div>
              <button
                onClick={handleLogout}
                className="p-1.5 text-slate-300 hover:text-rose-300 hover:bg-rose-500/20 rounded-lg transition-colors"
                title="Logout"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ring-1 ring-white/25"
                style={{ background: 'linear-gradient(135deg, #10b981, #0284c7)' }}
              >
                {user.full_name?.charAt(0)?.toUpperCase() || 'P'}
              </div>
              <button
                onClick={handleLogout}
                className="p-1.5 text-slate-300 hover:text-rose-300 hover:bg-rose-500/20 rounded-lg transition-colors"
                title="Logout"
              >
                <LogOut size={15} />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ═══ MAIN CONTENT ═══ */}
      <main
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${
          sidebarCollapsed ? 'lg:ml-[68px]' : 'lg:ml-[258px]'
        } min-w-0 max-w-full [overflow-x:clip]`}
      >
        {/* ── Floating Pearl-White Aurora Wave Navbar (Flush top-0 backdrop prevents scroll bleed) ── */}
        <div
          className="sticky top-0 z-[60] pt-2.5 pb-1.5 px-3 sm:px-4 lg:px-6 no-print backdrop-blur-md"
          style={{
            background: 'linear-gradient(180deg, rgba(231,241,253,0.98) 0%, rgba(238,245,254,0.92) 78%, rgba(238,245,254,0) 100%)',
          }}
        >
          <div className="relative bg-white/95 backdrop-blur-xl rounded-[20px] border border-white shadow-[0_10px_30px_-8px_rgba(15,40,90,0.14),0_2px_6px_rgba(15,23,42,0.05)] px-3.5 sm:px-5 py-2">
            {/* Aurora Top/Left Ribbon Wave Backdrop */}
            <div className="absolute inset-0 overflow-hidden rounded-[20px] pointer-events-none select-none" aria-hidden="true">
              <div
                className="absolute inset-0 opacity-[0.22]"
                style={{
                  backgroundImage: 'radial-gradient(circle, #94a3b8 1px, transparent 1px)',
                  backgroundSize: '12px 12px',
                }}
              />
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1440 80" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="navAuroraTop" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#16a34a" />
                    <stop offset="10%" stopColor="#047857" />
                    <stop offset="28%" stopColor="#071e4e" />
                    <stop offset="56%" stopColor="#082864" />
                    <stop offset="76%" stopColor="#10b981" />
                    <stop offset="92%" stopColor="#4ade80" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#4ade80" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="navAuroraGlow" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#22c55e" stopOpacity="0.95" />
                    <stop offset="45%" stopColor="#0284c7" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M0,0 L1320,0 C1180,14 980,26 830,13 C670,-1 520,24 310,13 C120,3 65,45 48,80 L0,80 Z"
                  fill="url(#navAuroraTop)"
                />
                <path
                  d="M0,55 C24,25 76,6 185,12 C105,20 75,52 56,80 L0,80 Z"
                  fill="url(#navAuroraGlow)"
                />
              </svg>
            </div>

            <header className="relative z-10 flex items-center justify-between gap-2.5 sm:gap-3 pt-1">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setMobileMenuOpen(true)}
                  className="lg:hidden p-2 rounded-full bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 transition-colors"
                  title="Open Menu"
                >
                  <Menu size={19} strokeWidth={2.2} />
                </button>
                <div
                  className="hidden sm:flex items-center gap-3 bg-[#f5f8fd] hover:bg-white border border-slate-200/90 rounded-full px-4 py-1.5 w-64 md:w-80 lg:w-96 cursor-pointer shadow-[inset_0_1px_2px_rgba(15,23,42,0.03),0_2px_8px_rgba(30,64,175,0.06)] transition-all duration-200 group"
                  onClick={() => setPaletteOpen(true)}
                  title="Search (Ctrl+K)"
                >
                  <Search className="text-slate-500 group-hover:text-emerald-600 transition-colors shrink-0" size={15} strokeWidth={2.4} />
                  <span className="text-xs text-slate-500 group-hover:text-slate-700 select-none flex-1 font-medium truncate">
                    Search members, tithes, reports...
                  </span>
                  <span className="text-[10px] text-slate-600 font-mono font-bold bg-white px-2.5 py-0.5 rounded-full border border-slate-200/90 shrink-0">
                    Ctrl + K
                  </span>
                </div>
              </div>

              {/* Right Controls Exact Order: Tradition Pill -> Maximise -> Bell -> Settings -> Divider -> + New Action -> User Pill */}
              <div ref={navDropdownRef} className="flex items-center gap-2">
                <div
                  className="hidden xl:flex items-center bg-[#f1f6fd] border border-slate-200/90 rounded-full p-0.5 shadow-inner"
                  title={`Active Sanctuary Tradition: ${meta.label} (${meta.worshipDay})`}
                >
                  {([
                    { id: 'sabbath', label: 'Sabbath', icon: Sparkles, activeCls: 'bg-emerald-600 text-white shadow-sm' },
                    { id: 'sunday', label: 'Sunday', icon: Sun, activeCls: 'bg-blue-600 text-white shadow-sm' },
                    { id: 'all', label: 'Both', icon: Layers, activeCls: 'bg-indigo-600 text-white shadow-sm' },
                  ] as const).map((item) => {
                    const TIcon = item.icon;
                    const active = tradition === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setTradition(item.id);
                          toast.success(`Switched to ${item.id === 'sabbath' ? 'Sabbath Church' : item.id === 'sunday' ? 'Sunday Church' : 'Combined Sabbath + Sunday'}`);
                        }}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black transition-all ${
                          active ? item.activeCls : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <TIcon size={11} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="w-9 h-9 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/90 text-emerald-700 flex items-center justify-center shadow-[0_2px_8px_rgba(16,185,129,0.16)] hover:scale-105 transition-all"
                  title={isFullscreen ? 'Exit Fullscreen' : 'Maximise Screen'}
                >
                  {isFullscreen ? <Minimize2 size={15} strokeWidth={2.3} /> : <Maximize2 size={15} strokeWidth={2.3} />}
                </button>

                <Link
                  href="/dashboard/communication"
                  className="relative w-9 h-9 rounded-full bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-600 hover:text-blue-600 flex items-center justify-center shadow-[0_2px_8px_rgba(15,23,42,0.06)] hover:scale-105 transition-all"
                  title="Announcements & SMS"
                >
                  <Bell size={16} strokeWidth={2.2} />
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-gradient-to-tr from-rose-500 to-red-500 text-white rounded-full text-[9px] font-black flex items-center justify-center shadow-[0_2px_6px_rgba(239,68,68,0.45)]">
                    3
                  </span>
                </Link>

                <Link
                  href="/dashboard/settings"
                  className="w-9 h-9 rounded-full bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-600 hover:text-blue-600 flex items-center justify-center shadow-[0_2px_8px_rgba(15,23,42,0.06)] hover:scale-105 transition-all"
                  title="Settings"
                >
                  <Settings size={16} strokeWidth={2.2} />
                </Link>

                <div className="hidden sm:block h-6 w-[1px] bg-slate-200/90 mx-0.5" />

                <div className="relative z-[100]">
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewActionMenu((v) => !v);
                      setShowUserMenu(false);
                    }}
                    className="flex items-center gap-1.5 text-white font-bold text-xs px-4 py-2 rounded-full border border-emerald-300/40 shadow-[0_6px_18px_rgba(5,150,105,0.3)] hover:shadow-[0_8px_24px_rgba(5,150,105,0.42)] hover:scale-[1.02] active:scale-95 transition-all duration-200 whitespace-nowrap"
                    style={{ background: 'linear-gradient(95deg, #1d4ed8 0%, #059669 58%, #16a34a 100%)' }}
                  >
                    <Plus size={15} strokeWidth={2.8} />
                    <span className="font-bold tracking-wide">New Action</span>
                    <ChevronDown size={13} strokeWidth={2.4} className={`transition-transform duration-200 ${showNewActionMenu ? 'rotate-180' : ''}`} />
                  </button>

                  {showNewActionMenu && (
                    <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2 z-[120]">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider px-3 py-1.5">Quick Shortcuts</p>
                      <Link href="/dashboard/giving" onClick={() => setShowNewActionMenu(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700">
                        <CreditCard size={15} className="text-emerald-600" /> Record Tithe / Offering
                      </Link>
                      <Link href="/dashboard/members" onClick={() => setShowNewActionMenu(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700">
                        <UserPlus size={15} className="text-blue-600" /> Register New Member
                      </Link>
                      <Link href="/dashboard/visitors" onClick={() => setShowNewActionMenu(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-700">
                        <FileText size={15} className="text-amber-600" /> Log First-Time Visitor
                      </Link>
                      <Link href="/dashboard/finance" onClick={() => setShowNewActionMenu(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-red-700">
                        <DollarSign size={15} className="text-red-500" /> Add Church Expense
                      </Link>
                      <Link href="/dashboard/communication" onClick={() => setShowNewActionMenu(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-purple-50 hover:text-purple-700">
                        <MessageSquare size={15} className="text-purple-600" /> Broadcast Bulk SMS
                      </Link>
                    </div>
                  )}
                </div>

                {/* User Profile Pill Far Right */}
                <div className="relative z-[100]">
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu((v) => !v);
                      setShowNewActionMenu(false);
                    }}
                    className="flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-full pl-1 pr-3 py-1 shadow-[0_2px_10px_rgba(30,58,138,0.08)] hover:border-blue-300 transition-all cursor-pointer"
                  >
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-white shadow-[0_2px_8px_rgba(37,99,235,0.4)] flex-shrink-0"
                      style={{ background: 'linear-gradient(135deg,#2563eb 0%,#1d4ed8 100%)' }}
                    >
                      <User size={14} strokeWidth={2.5} />
                    </div>
                    <div className="hidden md:block text-left leading-tight">
                      <p className="text-[11px] font-black text-slate-900 tracking-tight leading-none uppercase">{user.full_name}</p>
                      <p className="text-[9.5px] text-slate-500 font-semibold capitalize leading-none mt-0.5">{String(user.role || '').replace('_', ' ')}</p>
                    </div>
                    <ChevronDown size={13} strokeWidth={2.4} className={`text-slate-500 hidden md:block transition-transform duration-200 ${showUserMenu ? 'rotate-180' : ''}`} />
                  </button>

                  {showUserMenu && (
                    <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-slate-200 z-[120] overflow-hidden">
                      <div className="px-4 py-3 bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-700 text-white">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white font-black text-base">
                            <User size={18} strokeWidth={2.5} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-sm truncate">{user.full_name}</p>
                            <p className="text-emerald-100 text-xs truncate">@{user.username}</p>
                            <span className="inline-block mt-0.5 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 bg-white/20 rounded-full">
                              {user.role}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="p-2 space-y-0.5">
                        <Link href="/dashboard/settings" onClick={() => setShowUserMenu(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 text-xs font-semibold">
                          <User size={14} /> Sanctuary Settings
                        </Link>
                        <Link href="/dashboard/users" onClick={() => setShowUserMenu(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 text-xs font-semibold">
                          <Key size={14} /> Users &amp; Passwords
                        </Link>
                        <Link href="/dashboard/users" onClick={() => setShowUserMenu(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 text-xs font-semibold">
                          <Shield size={14} /> Audit Log
                        </Link>
                        <hr className="my-1 border-slate-100" />
                        <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 text-xs font-bold">
                          <LogOut size={14} /> Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </header>
          </div>
        </div>

        {/* Page Content */}
        <div className="px-3 sm:px-4 lg:px-6 pt-3 pb-6 flex-1 min-w-0 max-w-full [overflow-x:clip]">
          {children}
        </div>
      </main>

      {/* Command Palette */}
      {paletteOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-sm flex items-start justify-center pt-20 p-4" onClick={() => setPaletteOpen(false)}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100">
              <Search className="w-4 h-4 text-blue-600" />
              <input
                autoFocus
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                placeholder="Search church modules..."
                className="flex-1 text-sm focus:outline-none"
              />
              <button onClick={() => setPaletteOpen(false)} className="text-xs text-slate-400">ESC</button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {paletteItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setPaletteOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <Icon className="w-4 h-4 text-blue-600" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
