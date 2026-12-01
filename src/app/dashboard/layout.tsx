'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  LayoutDashboard, Users, UserPlus, CalendarCheck, HeartHandshake, Home,
  DollarSign, Target, Wallet, Heart, BookOpen, Calendar, MessageSquare,
  Box, Shield, Settings, LogOut, Menu, X, Maximize2, Minimize2, Plus,
  Sparkles, ChevronLeft, ChevronRight, Search, Bell, Zap, Clock,
} from 'lucide-react';
import { canRoleAccessModule } from '@/lib/church-utils';

const NAV_GROUPS = [
  {
    title: 'Command',
    items: [
      { href: '/dashboard', label: 'Sanctuary Dashboard', icon: LayoutDashboard, perm: 'dashboard', badge: 'LIVE' },
    ],
  },
  {
    title: 'Congregation & Growth',
    items: [
      { href: '/dashboard/members', label: 'Members & Families', icon: Users, perm: 'members' },
      { href: '/dashboard/visitors', label: 'First-Timers & Follow-Up', icon: UserPlus, perm: 'visitors' },
      { href: '/dashboard/attendance', label: 'Service Attendance', icon: CalendarCheck, perm: 'attendance' },
      { href: '/dashboard/ministries', label: 'Ministries & Roster', icon: HeartHandshake, perm: 'ministries' },
      { href: '/dashboard/cell-groups', label: 'Cell Groups & Home Cells', icon: Home, perm: 'cell-groups' },
    ],
  },
  {
    title: 'Stewardship & Finance',
    items: [
      { href: '/dashboard/giving', label: 'Tithes, Offerings & M-Pesa', icon: DollarSign, perm: 'giving' },
      { href: '/dashboard/pledges', label: 'Pledges & Building Fund', icon: Target, perm: 'pledges' },
      { href: '/dashboard/finance', label: 'Expenses, Welfare & Payroll', icon: Wallet, perm: 'finance' },
    ],
  },
  {
    title: 'Ministry & Media',
    items: [
      { href: '/dashboard/pastoral-care', label: 'Pastoral Care & Sacraments', icon: Heart, perm: 'pastoral-care' },
      { href: '/dashboard/sermons', label: 'Sermons & Media', icon: BookOpen, perm: 'sermons' },
      { href: '/dashboard/events', label: 'Events & Conferences', icon: Calendar, perm: 'events' },
      { href: '/dashboard/communication', label: 'SMS & Announcements', icon: MessageSquare, perm: 'communication' },
    ],
  },
  {
    title: 'Operations & Admin',
    items: [
      { href: '/dashboard/assets', label: 'Church Assets', icon: Box, perm: 'assets' },
      { href: '/dashboard/users', label: 'Users, Roles & Audit', icon: Shield, perm: 'users' },
      { href: '/dashboard/settings', label: 'Settings & Backup', icon: Settings, perm: 'settings' },
    ],
  },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [quickOpen, setQuickOpen] = useState(false);
  const [clock, setClock] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('church_sidebar_collapsed');
      if (saved === '1') setCollapsed(true);
    } catch {}
  }, []);

  useEffect(() => {
    const tick = () =>
      setClock(new Date().toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }));
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    fetch('/api/auth/session', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (!res?.authenticated) {
          router.push('/');
        } else {
          setUser(res.user);
        }
      })
      .catch(() => router.push('/'));
  }, [router]);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem('church_sidebar_collapsed', next ? '1' : '0');
    } catch {}
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    localStorage.removeItem('church_user');
    toast.success('Signed out');
    router.push('/');
  };

  const role = user?.role || 'super_admin';

  const allAccessibleItems = useMemo(
    () =>
      NAV_GROUPS.flatMap((g) =>
        g.items.filter((i) => canRoleAccessModule(role, i.perm))
      ),
    [role]
  );

  const filteredPalette = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    if (!q) return allAccessibleItems;
    return allAccessibleItems.filter((i) => i.label.toLowerCase().includes(q));
  }, [allAccessibleItems, paletteQuery]);

  return (
    <div className="min-h-screen bg-[#f4f7fe] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Collapsible Sidebar with Chevron Toggle */}
      <aside
        className={`fixed lg:sticky top-0 h-screen z-50 bg-white/95 backdrop-blur-xl border-r border-slate-200/80 flex flex-col transition-all duration-300 ease-in-out no-print shadow-sm ${
          collapsed ? 'lg:w-20 w-72' : 'w-72'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Floating Edge Chevron Toggle (Desktop) */}
        <button
          onClick={toggleCollapsed}
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          className="hidden lg:flex items-center justify-center w-7 h-7 rounded-full bg-white border border-slate-200 shadow-md text-slate-600 hover:text-indigo-600 hover:border-indigo-300 hover:scale-105 transition absolute -right-3.5 top-12 z-50"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        {/* Brand Header */}
        <div className={`h-16 px-4 border-b border-slate-100 flex items-center ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 flex items-center justify-center text-amber-300 font-black shadow-md shadow-indigo-500/25 flex-shrink-0">
              ✝
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-sm font-black text-slate-900 leading-none truncate">AlphaChurch</div>
                <div className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider mt-1 truncate">
                  Ultra Sanctuary Suite
                </div>
              </div>
            )}
          </Link>
          {!collapsed && (
            <div className="flex items-center gap-1">
              <button
                onClick={toggleCollapsed}
                className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition"
                title="Collapse Sidebar"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
          )}
        </div>

        {/* Nav Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((i) => canRoleAccessModule(role, i.perm));
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.title}>
                {!collapsed ? (
                  <div className="px-3 mb-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                    {group.title}
                  </div>
                ) : (
                  <div className="mx-3 mb-2 border-t border-slate-100" />
                )}
                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const active = pathname === item.href;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        onClick={() => setSidebarOpen(false)}
                        className={`group flex items-center ${
                          collapsed ? 'justify-center px-2' : 'justify-between px-3'
                        } py-2.5 rounded-xl text-sm font-semibold transition-all ${
                          active
                            ? 'bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 text-white shadow-md shadow-indigo-500/20'
                            : 'text-slate-600 hover:bg-indigo-50/80 hover:text-indigo-700'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`w-4 h-4 flex-shrink-0 ${
                              active ? 'text-amber-300' : 'text-slate-400 group-hover:text-indigo-600'
                            }`}
                          />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </span>
                        {!collapsed && (item as any).badge && (
                          <span
                            className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                              active ? 'bg-amber-400 text-slate-950' : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {(item as any).badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Footer User Card */}
        <div className="p-2.5 border-t border-slate-100 bg-slate-50/70">
          {collapsed ? (
            <div className="flex flex-col items-center gap-2 py-1">
              <button
                onClick={toggleCollapsed}
                title="Expand Sidebar"
                className="p-2 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={handleLogout}
                title="Sign Out"
                className="p-2 rounded-xl text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-white border border-slate-200/70">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-black flex items-center justify-center text-sm shadow-sm">
                {(user?.full_name || 'P')[0]}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-900 truncate">{user?.full_name || 'Pastor'}</div>
                <div className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">
                  {role.replace('_', ' ')}
                </div>
              </div>
              <button onClick={handleLogout} title="Sign Out" className="p-2 rounded-lg text-rose-600 hover:bg-rose-50">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Pearl-White Aurora Navbar */}
        <header className="h-16 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 no-print shadow-[0_1px_12px_rgba(79,70,229,0.04)]">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={toggleCollapsed}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50/50 text-xs font-semibold transition"
              title={collapsed ? 'Expand Navigation' : 'Collapse Navigation'}
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              <span className="hidden xl:inline">{collapsed ? 'Expand' : 'Collapse'}</span>
            </button>

            <button
              onClick={() => setPaletteOpen(true)}
              className="hidden sm:flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-slate-100/80 hover:bg-slate-100 border border-slate-200/80 text-xs text-slate-500 transition w-60 justify-between"
            >
              <span className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-indigo-500" /> Quick jump modules...
              </span>
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold text-slate-500">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-[11px] font-bold text-indigo-700">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              _Church Live Sync
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-600">
              <Clock className="w-3.5 h-3.5 text-slate-400" /> {clock || '--:--'} EAT
            </span>

            {/* Quick Actions Menu */}
            <div className="relative">
              <button
                onClick={() => setQuickOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-sm hover:opacity-95"
              >
                <Zap className="w-3.5 h-3.5 text-amber-300" /> Quick Add
              </button>
              {quickOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-50 space-y-1"
                  onMouseLeave={() => setQuickOpen(false)}
                >
                  {[
                    ['/dashboard/giving', 'Record Tithe / Offering', 'text-emerald-600'],
                    ['/dashboard/members', 'Register New Member', 'text-indigo-600'],
                    ['/dashboard/visitors', 'Log First-Time Visitor', 'text-amber-600'],
                    ['/dashboard/attendance', 'Log Service Attendance', 'text-violet-600'],
                    ['/dashboard/pastoral-care', 'Add Prayer Request', 'text-rose-600'],
                    ['/dashboard/events', 'Schedule Church Event', 'text-teal-600'],
                  ].map(([href, label, cls]) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setQuickOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className={`w-3.5 h-3.5 ${cls}`} /> {label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/dashboard/communication"
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 relative"
              title="Announcements & SMS"
            >
              <Bell className="w-4 h-4" />
              <span className="w-2 h-2 rounded-full bg-emerald-500 absolute top-1.5 right-1.5" />
            </Link>

            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              title="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>

      {/* Command Palette Modal */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-start justify-center pt-20 p-4"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100">
              <Search className="w-4 h-4 text-indigo-600" />
              <input
                autoFocus
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                placeholder="Jump to any church module..."
                className="flex-1 text-sm focus:outline-none"
              />
              <button onClick={() => setPaletteOpen(false)} className="text-xs text-slate-400 hover:text-slate-600">
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {filteredPalette.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setPaletteOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <Icon className="w-4 h-4 text-indigo-500" />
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
