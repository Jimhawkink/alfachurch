'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Lock, User, Eye, EyeOff, ArrowRight, ShieldCheck, Smartphone, Sparkles } from 'lucide-react';

function ChurchGoldenCrest() {
  return (
    <svg className="w-16 h-16 drop-shadow-xl" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="royalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="54" fill="url(#royalGrad)" stroke="url(#goldGrad)" strokeWidth="4" />
      <circle cx="60" cy="60" r="46" stroke="#fde68a" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 4" />
      {/* Radiant Cross */}
      <rect x="55" y="24" width="10" height="72" rx="4" fill="url(#goldGrad)" />
      <rect x="34" y="43" width="52" height="10" rx="4" fill="url(#goldGrad)" />
      {/* Halo Glow */}
      <circle cx="60" cy="48" r="16" stroke="#fef08a" strokeOpacity="0.5" strokeWidth="2" />
    </svg>
  );
}

export default function ChurchLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [clock, setClock] = useState('');

  useEffect(() => {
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast.error('Enter username and password');
      return;
    }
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
      toast.success(`Welcome back, ${json.user.full_name}`);
      router.push('/dashboard');
    } catch {
      toast.error('Network error while signing in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-indigo-950 via-violet-900 to-slate-900 flex flex-col justify-between p-4 sm:p-8">
      {/* Decorative Sanctuary Aurora */}
      <div className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-indigo-500/25 blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-32 w-[460px] h-[460px] rounded-full bg-amber-400/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 left-1/3 w-[420px] h-[420px] rounded-full bg-teal-400/15 blur-3xl pointer-events-none" />

      {/* Top Sanctuary Header */}
      <header className="relative z-10 max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <ChurchGoldenCrest />
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
              Super Church Management System
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              ALPHA GRACE SANCTUARY
            </h1>
            <p className="text-xs text-indigo-200">Rooted in Christ · Serving Humanity</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-mono text-amber-200">
            {clock || '--:--:--'} EAT
          </span>
          <Link
            href="/portal/login"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-semibold backdrop-blur-md transition"
          >
            <Smartphone className="w-3.5 h-3.5 text-amber-300" /> Member Portal
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-8">
        {/* Left Highlights */}
        <div className="lg:col-span-7 text-white space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-200 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" /> Powered by AlphaChurch · Shared _Church PostgreSQL Suite
          </div>
          <h2 className="text-3xl sm:text-5xl font-black leading-tight">
            Shepherd Your Congregation with{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-teal-300">
              Clarity &amp; Grace
            </span>
          </h2>
          <p className="text-indigo-100/90 text-sm sm:text-base max-w-xl leading-relaxed">
            Unified pastoral administration, members &amp; families directory, first-timer follow-up,
            Sunday &amp; cell group attendance, M-Pesa tithes &amp; building fund pledges, church payroll,
            sermon media, and companion Android APK.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-xl">
            {[
              ['Members & Visitors', 'Families, Cell Groups & Follow-Up'],
              ['Tithes & M-Pesa', 'Receipts, Pledges & Building Fund'],
              ['Pastoral & Care', 'Prayers, Visits & Sacraments'],
              ['Ministries & Roster', 'Worship, Ushers & Sunday School'],
              ['Church Payroll', 'PAYE, SHIF, NSSF & Welfare'],
              ['Mobile APK', 'Pastor, Treasurer, Leader & Member'],
            ].map(([h, sub]) => (
              <div key={h} className="rounded-2xl bg-white/10 border border-white/10 backdrop-blur-md p-3.5">
                <div className="text-xs font-bold text-amber-300">{h}</div>
                <div className="text-[11px] text-indigo-100/80 mt-0.5">{sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Glassmorphic Login Card */}
        <div className="lg:col-span-5">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/60 p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-700 flex items-center justify-center shadow-lg">
                <ShieldCheck className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Clergy &amp; Staff Sign In</h3>
                <p className="text-xs text-slate-500">Enter your sanctuary credentials</p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Username</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. pastor or treasurer"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/30 hover:opacity-95 transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading ? 'Authenticating...' : 'Authenticate & Enter Sanctuary'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Congregation Member?</span>
              <Link href="/portal/login" className="text-indigo-600 font-semibold hover:underline">
                Open Member Portal →
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between text-xs text-indigo-200/80 gap-2">
        <span>AlphaChurch Ultra Management System · Hawkinsoft Solutions</span>
        <span>HMAC-SHA256 Secured · _Church Schema</span>
      </footer>
    </div>
  );
}
