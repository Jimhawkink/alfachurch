'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Lock, User, Eye, EyeOff, ArrowRight, ShieldCheck, Smartphone, Sparkles,
  Sun, Calendar, CheckCircle2, Clock, Fingerprint, Layers, BarChart3, HeartHandshake,
} from 'lucide-react';
import { ChurchTradition, TRADITION_META } from '@/lib/tradition';
import { getActiveTradition, setActiveTradition } from '@/lib/client-api';

function PearlSanctuaryCrest({ tradition }: { tradition: ChurchTradition }) {
  const isSabbath = tradition === 'sabbath';
  return (
    <div
      className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-[0_10px_28px_rgba(16,185,129,0.28)] border border-white/80 shrink-0"
      style={{
        background: isSabbath
          ? 'linear-gradient(135deg, #059669 0%, #0d9488 55%, #071b45 100%)'
          : tradition === 'sunday'
            ? 'linear-gradient(135deg, #2563eb 0%, #4f46e5 55%, #071b45 100%)'
            : 'linear-gradient(135deg, #059669 0%, #2563eb 55%, #7c3aed 100%)',
      }}
    >
      ✝
    </div>
  );
}

function getNextServiceDayInfo(tradition: ChurchTradition) {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 6 = Sat
  const targetDay = tradition === 'sunday' ? 0 : 6;
  const diff = (targetDay - day + 7) % 7;
  const nextDate = new Date(now);
  nextDate.setDate(now.getDate() + diff);
  const isToday = diff === 0;
  return {
    isToday,
    daysUntil: diff,
    formattedDate: nextDate.toLocaleDateString('en-KE', { weekday: 'long', month: 'short', day: 'numeric' }),
  };
}

export default function ChurchLoginPage() {
  const router = useRouter();
  const [tradition, setTraditionState] = useState<ChurchTradition>('sabbath');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [loading, setLoading] = useState(false);
  const [clock, setClock] = useState('');

  useEffect(() => {
    setTraditionState(getActiveTradition());
    const updateClock = () => {
      setClock(
        new Date().toLocaleTimeString('en-KE', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

  const chooseTradition = (next: ChurchTradition) => {
    const saved = setActiveTradition(next);
    setTraditionState(saved);
  };

  const meta = TRADITION_META[tradition] || TRADITION_META.sabbath;
  const nextWorship = useMemo(() => getNextServiceDayInfo(tradition), [tradition]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast.error('Enter username and password');
      return;
    }
    setActiveTradition(tradition);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const raw = await res.text();
      let json: any = {};
      try {
        json = raw ? JSON.parse(raw) : {};
      } catch {
        json = {};
      }
      if (!res.ok) {
        toast.error(json.error || `Server error (${res.status}). Check Vercel env vars & Supabase _Church SQL.`);
        return;
      }
      localStorage.setItem('church_user', JSON.stringify(json.user));
      toast.success(`Welcome to ${meta.label}, ${json.user.full_name}`);
      router.push('/dashboard');
    } catch {
      toast.error('Network error while signing in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen relative overflow-hidden flex flex-col justify-between p-4 sm:p-7 text-slate-800"
      style={{
        background: 'linear-gradient(155deg, #eaf3ff 0%, #f5f9ff 42%, #ffffff 74%, #ecfdf5 100%)',
        fontFamily: "'Outfit', 'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Subtle Light Pearl-Aurora Mesh Accents */}
      <div
        className="absolute inset-0 opacity-[0.35] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, #cbd5e1 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />
      <div className="absolute -top-36 -left-32 w-[460px] h-[460px] rounded-full bg-blue-300/25 blur-3xl pointer-events-none" />
      <div className="absolute top-1/4 -right-36 w-[440px] h-[440px] rounded-full bg-emerald-300/25 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 left-1/3 w-[380px] h-[380px] rounded-full bg-amber-200/30 blur-3xl pointer-events-none" />

      {/* Top Floating Pearl Navbar */}
      <header className="relative z-10 max-w-6xl w-full mx-auto bg-white/90 backdrop-blur-xl rounded-[22px] border border-white shadow-[0_10px_34px_rgba(15,40,90,0.08)] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <PearlSanctuaryCrest tradition={tradition} />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                Intelligent Sanctuary Suite
              </span>
              <span className="hidden md:inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Cloud Ready
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-0.5">
              ALPHA GRACE SANCTUARY
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f3f7fd] border border-slate-200/90 text-xs font-mono font-bold text-slate-700">
            <Clock className="w-3.5 h-3.5 text-blue-600" />
            {clock || '--:--:--'} EAT
          </span>
          <Link
            href="/portal/login"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-300" /> Member Portal
          </Link>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="relative z-10 max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-7 items-center my-6 sm:my-8">
        {/* Left: Light Intelligent System & Sabbath/Sunday Sanctuary Preview */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-blue-200/80 shadow-sm text-blue-700 text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Dual-Congregation Intelligence · Sabbath Church &amp; Sunday Church
            </div>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 leading-[1.08]">
              Shepherd Every Service with{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-blue-600 to-indigo-600">
                Precision &amp; Grace
              </span>
            </h2>
            <p className="text-slate-600 text-sm sm:text-base max-w-xl leading-relaxed">
              Dedicated support for <strong className="text-emerald-700">Sabbath Services</strong> (Sabbath School, Divine Service, AY &amp; Friday Vespers)
              and <strong className="text-blue-700">Sunday Worship</strong> — with isolated data partitioning, biometric kiosk check-in, M-Pesa stewardship, and payroll.
            </p>
          </div>

          {/* Live Next Worship Calendar Intelligence Card */}
          <div className="bg-white/90 backdrop-blur-xl rounded-[24px] border border-white shadow-[0_12px_36px_rgba(20,50,120,0.07)] p-4 sm:p-5 space-y-3.5 max-w-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900">Active Sanctuary Schedule Preview</p>
                  <p className="text-[11px] text-slate-500 font-medium">{meta.scheduleSummary}</p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-[10px] font-black border ${
                  nextWorship.isToday
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : 'bg-blue-50 text-blue-700 border-blue-200'
                }`}
              >
                {nextWorship.isToday ? 'Today is Worship Day' : `${nextWorship.daysUntil}d to ${nextWorship.formattedDate}`}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { icon: Fingerprint, title: 'Biometric Kiosk', desc: 'WebAuthn & ZKTeco auto-sync', tone: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
                { icon: BarChart3, title: 'Ultra Finance & P&L', desc: 'Tithes, M-Pesa & KRA Payroll', tone: 'text-blue-600 bg-blue-50 border-blue-100' },
                { icon: HeartHandshake, title: 'Sabbath & Sunday', desc: 'Isolated Calendar & Roster', tone: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
              ].map((feat) => {
                const FIcon = feat.icon;
                return (
                  <div key={feat.title} className="p-3 rounded-2xl bg-[#f8fbff] border border-slate-200/75">
                    <div className={`w-7 h-7 rounded-lg border flex items-center justify-center mb-1.5 ${feat.tone}`}>
                      <FIcon className="w-3.5 h-3.5" />
                    </div>
                    <p className="text-[11px] font-black text-slate-800">{feat.title}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">{feat.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Light Crystal Frosted Sign-In Card */}
        <div className="lg:col-span-5">
          <div className="bg-white/95 backdrop-blur-2xl rounded-[30px] shadow-[0_24px_70px_rgba(15,40,90,0.12)] border border-white p-6 sm:p-8 space-y-5">
            {/* Sanctuary Header inside card */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-md"
                  style={{ background: meta.gradient }}
                >
                  <ShieldCheck className="w-6 h-6 text-amber-300" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Clergy &amp; Admin Sign In</h3>
                  <p className="text-xs text-slate-500 font-medium">Select church mode &amp; authenticate</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black">
                v2.0 Ultra
              </span>
            </div>

            {/* Interactive Sabbath vs Sunday Entry Selector */}
            <div className="bg-[#f4f8ff] p-2 rounded-2xl border border-slate-200/80 space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1 block">
                Enter Workspace As
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'sabbath', label: '🕯️ Sabbath', sub: 'Saturday', activeCls: 'bg-emerald-600 text-white shadow-md' },
                  { id: 'sunday', label: '⛪ Sunday', sub: 'Lord Day', activeCls: 'bg-blue-600 text-white shadow-md' },
                  { id: 'all', label: '🌐 Combined', sub: 'Both', activeCls: 'bg-indigo-600 text-white shadow-md' },
                ] as const).map((opt) => {
                  const Icon = opt.id === 'sabbath' ? Sparkles : opt.id === 'sunday' ? Sun : Layers;
                  const active = tradition === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => chooseTradition(opt.id)}
                      className={`p-2 rounded-xl text-left transition-all border ${
                        active
                          ? `${opt.activeCls} border-transparent`
                          : 'bg-white border-slate-200/90 text-slate-700 hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-center gap-1 text-[11px] font-black">
                        <Icon className="w-3 h-3" />
                        <span>{opt.label.replace(/^.+\s/, '')}</span>
                      </div>
                      <span className={`text-[9px] font-semibold block ${active ? 'text-white/80' : 'text-slate-400'}`}>
                        {opt.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">Username</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. pastor, treasurer, secretary"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-[#f8fbff] text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-500">Password</label>
                  {capsLock && (
                    <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      Caps Lock ON
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
                    placeholder="Enter sanctuary password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-[#f8fbff] text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl text-white font-black text-sm shadow-[0_10px_28px_rgba(37,99,235,0.28)] hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60"
                style={{ background: meta.gradient }}
              >
                <CheckCircle2 className="w-4 h-4" />
                {loading ? 'Authenticating...' : `Enter ${meta.label}`}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Congregation Member / Leader?</span>
              <Link href="/portal/login" className="text-blue-600 font-extrabold hover:underline">
                Member Portal →
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between text-xs text-slate-500 font-medium gap-2">
        <span>AlphaChurch Ultra Suite · Hawkinsoft Solutions</span>
        <span>HMAC-SHA256 Session Security · Sabbath &amp; Sunday Ready</span>
      </footer>
    </div>
  );
}
