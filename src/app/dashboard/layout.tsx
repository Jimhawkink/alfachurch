'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  LayoutDashboard, Users, UserPlus, CalendarCheck, HeartHandshake, Home,
  DollarSign, Target, Wallet, Heart, BookOpen, Calendar, MessageSquare,
  Box, Shield, Settings, LogOut, Menu, X, Maximize2, Minimize2, Plus, Sparkles,
} from 'lucide-react';
import { canRoleAccessModule } from '@/lib/church-utils';

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { href: '/dashboard', label: 'Sanctuary Dashboard', icon: LayoutDashboard, perm: 'dashboard' },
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
  const [isFullscreen, setIsFullscreen] = useState(false);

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

  return (
    <div className="min-h-screen bg-[#f8faff] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-5 border-b border-slate-100 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-700 flex items-center justify-center text-amber-300 font-black shadow-md">
              ✝
            </div>
            <div>
              <div className="text-sm font-extrabold text-slate-900 leading-none">AlphaChurch</div>
              <div className="text-[10px] font-semibold text-indigo-600 uppercase tracking-wider mt-0.5">
                Super Sanctuary Suite
              </div>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((i) => canRoleAccessModule(role, i.perm));
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.title}>
                <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {group.title}
                </div>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const active = pathname === item.href;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                          active
                            ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/20'
                            : 'text-slate-600 hover:bg-indigo-50/70 hover:text-indigo-700'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${active ? 'text-amber-200' : 'text-slate-400'}`} />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Footer User Card */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/60">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-sm">
              {(user?.full_name || 'P')[0]}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-900 truncate">{user?.full_name || 'Pastor'}</div>
              <div className="text-[11px] text-slate-500 uppercase">{role.replace('_', ' ')}</div>
            </div>
            <button onClick={handleLogout} title="Sign Out" className="p-2 rounded-lg text-rose-600 hover:bg-rose-50">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Pearl-White Aurora Navbar */}
        <header className="h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-xs font-semibold text-indigo-700">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Alpha Grace Sanctuary · Live _Church DB
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/giving"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold hover:bg-emerald-100"
            >
              <Plus className="w-3.5 h-3.5" /> Record Tithe
            </Link>
            <Link
              href="/dashboard/members"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold hover:bg-indigo-100"
            >
              <Plus className="w-3.5 h-3.5" /> Add Member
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

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
