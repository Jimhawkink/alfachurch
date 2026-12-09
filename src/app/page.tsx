'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Lock, User, Eye, EyeOff, ArrowRight, ShieldCheck, Smartphone,
  Calendar, CheckCircle2, Fingerprint, Layers, Check, Cloud,
  AlertCircle, Loader2, Sun, Sparkles, X, Shield,
} from 'lucide-react';
import { ChurchTradition, TRADITION_META } from '@/lib/tradition';
import { getActiveTradition, setActiveTradition } from '@/lib/client-api';
import { AlphaChurchBrandIcon, AlphaChurchSecureMark } from '@/components/AlphaChurchBrandIcon';
import { ChurchBottomTaskbar } from '@/components/ChurchBottomTaskbar';

const HERO_BULLETS = [
  'Sabbath & Sunday Worship Calendars',
  'Safaricom M-Pesa Paybill & Cash Units',
  'Biometric Kiosk & Attendance',
  'Clergy KRA Payroll & Treasury P&L',
];

const CAPABILITY_BADGES = [
  { label: 'Sabbath & Sunday Switch', icon: Calendar },
  { label: 'M-Pesa Paybill & Tills', icon: Smartphone },
  { label: 'Biometric Check-In', icon: Fingerprint },
  { label: 'Cloud Backup', icon: Cloud },
];

function getNextServiceDayInfo(tradition: ChurchTradition) {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 6 = Sat
  const targetDay = tradition === 'sunday' ? 0 : 6;
  const diff = (targetDay - day + 7) % 7;
  const nextDate = new Date(now);
  nextDate.setDate(now.getDate() + diff);
  return {
    isToday: diff === 0,
    daysUntil: diff,
    formattedDate: nextDate.toLocaleDateString('en-KE', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }),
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
  const [formError, setFormError] = useState<string | null>(null);
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  // Subtle interactive 5-tap SuperAdmin Sanctuary Info modal on emblem (matches Energy showcase touch)
  const [, setLogoTaps] = useState(0);
  const [showSanctuaryInfo, setShowSanctuaryInfo] = useState(false);

  useEffect(() => {
    setTraditionState(getActiveTradition());
  }, []);

  const chooseTradition = (next: ChurchTradition) => {
    const saved = setActiveTradition(next);
    setTraditionState(saved);
  };

  const meta = TRADITION_META[tradition] || TRADITION_META.sabbath;
  const nextWorship = useMemo(() => getNextServiceDayInfo(tradition), [tradition]);

  const handleEmblemClick = () => {
    setLogoTaps((prev) => {
      if (prev + 1 >= 5) {
        setShowSanctuaryInfo(true);
        return 0;
      }
      return prev + 1;
    });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!username.trim() || !password.trim()) {
      setFormError('Please enter your username and password or PIN.');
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
        const msg =
          json.error || `Server error (${res.status}). Check Vercel env vars & Supabase _Church SQL.`;
        setFormError(msg);
        toast.error(msg);
        return;
      }
      localStorage.setItem('church_user', JSON.stringify(json.user));
      toast.success(`Welcome to ${meta.label}, ${json.user.full_name}`);
      router.push('/dashboard');
    } catch {
      const msg = 'Unable to connect to server. Please try again.';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col justify-between bg-[#071426] text-white relative">
      {/* Main Full-Viewport Sanctuary Showcase & Sign-In Workspace */}
      <main className="relative flex-1 flex items-center overflow-hidden">
        {/* Background Illuminated Sanctuary Artwork on Center-Right + Seamless Dark Gradient Blend */}
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
          <img
            src="/sanctuary-hero-bg.jpg"
            alt="AlphaChurch Illuminated Sanctuary"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
            className="hidden md:block absolute right-[6%] lg:right-[12%] top-0 h-full w-[68%] object-cover object-center opacity-90"
          />
          {/* Smooth Obsidian Dark Gradient Scrim */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #071426 0%, #071426 28%, rgba(7,20,38,0.68) 46%, rgba(7,20,38,0.18) 68%, rgba(7,20,38,0.88) 92%, #071426 100%)',
            }}
          />

          {/* Signature Emerald & Amber Gold Curved Foreground Ribbon Swoosh */}
          <svg
            viewBox="0 0 1440 820"
            preserveAspectRatio="xMidYMid slice"
            className="hidden lg:block absolute inset-0 w-full h-full"
          >
            <defs>
              <linearGradient id="churchEmeraldSwoosh" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="55%" stopColor="#059669" />
                <stop offset="100%" stopColor="#22c55e" />
              </linearGradient>
              <linearGradient id="churchGoldSwoosh" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <path id="churchRibbonCurvePath" d="M 415 565 Q 690 735 1030 615" />
            </defs>

            {/* Outer Amber Gold Ring Arc */}
            <path
              d="M 555 -30 C 375 215, 360 545, 585 730 C 785 885, 1110 790, 1230 560"
              fill="none"
              stroke="url(#churchGoldSwoosh)"
              strokeWidth="22"
              strokeLinecap="round"
              opacity="0.92"
            />
            {/* Inner Bold Emerald Ribbon Arc */}
            <path
              d="M 595 -40 C 390 225, 395 570, 645 710 C 865 835, 1165 710, 1240 430"
              fill="none"
              stroke="url(#churchEmeraldSwoosh)"
              strokeWidth="36"
              strokeLinecap="round"
              opacity="0.96"
            />
            {/* Highlight Specular Edge */}
            <path
              d="M 595 -40 C 390 225, 395 570, 645 710 C 865 835, 1165 710, 1240 430"
              fill="none"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <text
              fill="#ffffff"
              fontSize="20"
              fontWeight="800"
              letterSpacing="0.5"
              fontFamily="Outfit, Inter, Segoe UI, sans-serif"
            >
              <textPath href="#churchRibbonCurvePath" startOffset="12%">
                Shepherd in Truth &amp; Grow with AlphaChurch
              </textPath>
            </text>
          </svg>
        </div>

        {/* Content Container: Hero Showcase Left + Crisp White Sign-In Card Right */}
        <div className="relative z-20 max-w-7xl w-full mx-auto px-5 sm:px-8 lg:px-10 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* LEFT SHOWCASE COLUMN */}
          <div className="lg:col-span-6 space-y-5 animate-fade-slide-left">
            {/* Brand Header Lockup */}
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={handleEmblemClick}
                className="group relative rounded-[18px] transition-transform duration-200 hover:scale-[1.04] active:scale-95 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                title="AlphaChurch Ultra Sanctuary Suite"
              >
                <AlphaChurchBrandIcon size={62} tradition={tradition} showGlow />
              </button>
              <div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-none">
                  Alpha<span className="text-emerald-400">Church</span>
                </h1>
                <p className="text-[11px] sm:text-xs font-extrabold tracking-[0.18em] text-slate-300 uppercase mt-1.5">
                  INTELLIGENT SANCTUARY SYSTEM
                </p>
              </div>
            </div>

            {/* Bold Main Headline */}
            <div className="space-y-3 max-w-md">
              <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-black tracking-tight text-white leading-[1.15]">
                Everything You Need
                <br />
                to Shepherd Your Church.
              </h2>

              <ul className="space-y-2 pt-1">
                {HERO_BULLETS.map((bullet) => (
                  <li key={bullet} className="flex items-center gap-2.5 text-sm sm:text-base font-bold text-slate-100">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-400 flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Script Glow Tagline */}
            <p
              className="text-2xl sm:text-3xl italic font-semibold text-emerald-400 tracking-wide drop-shadow-[0_0_16px_rgba(16,185,129,0.45)]"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              Smart Sanctuary...
              <span className="block pl-6 text-emerald-300">Spirit-Led Tomorrow!</span>
            </p>

            {/* 4 Premium Pill Badges */}
            <div className="flex flex-wrap gap-2.5 max-w-md pt-1">
              {CAPABILITY_BADGES.map((cap) => {
                const Icon = cap.icon;
                return (
                  <span
                    key={cap.label}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#0b1b33]/85 backdrop-blur-md border border-white/15 text-xs font-bold text-slate-100 shadow-sm hover:border-emerald-400/50 transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5 text-emerald-400" />
                    {cap.label}
                  </span>
                );
              })}
            </div>
          </div>

          {/* RIGHT CRISP FLOATING WHITE SIGN-IN CARD */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="w-full max-w-[408px] bg-white rounded-[24px] shadow-[0_28px_75px_rgba(0,0,0,0.55)] border border-white p-6 sm:p-7 text-slate-900 space-y-3.5 animate-fade-slide-up">
              {/* Secure Access Mini Header */}
              <div className="flex items-center justify-between gap-2 pb-0.5">
                <div className="flex items-center gap-3">
                  <AlphaChurchSecureMark size={40} />
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">
                      SECURE ACCESS
                    </p>
                    <p className="text-xs text-slate-500 font-medium">
                      Sign in to your AlphaChurch account
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[9.5px] font-black border shrink-0 ${
                    nextWorship.isToday
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {nextWorship.isToday ? 'Worship Today' : `${nextWorship.daysUntil}d · ${nextWorship.formattedDate}`}
                </span>
              </div>

              {/* Welcome Heading */}
              <div>
                <h3 className="text-2xl font-black tracking-tight text-slate-900">Welcome back</h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Sign in to continue to <strong className="text-slate-800">{meta.label}</strong>
                </p>
              </div>

              {/* Compact Sabbath vs Sunday Mode Selector Pill */}
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80">
                {([
                  { id: 'sabbath', label: 'Sabbath', sub: 'Saturday', Icon: Sparkles, activeCls: 'bg-emerald-600 text-white shadow-sm' },
                  { id: 'sunday', label: 'Sunday', sub: "Lord's Day", Icon: Sun, activeCls: 'bg-blue-600 text-white shadow-sm' },
                  { id: 'all', label: 'Combined', sub: 'Both', Icon: Layers, activeCls: 'bg-[#0d2240] text-white shadow-sm' },
                ] as const).map(({ id, label, Icon, activeCls }) => {
                  const active = tradition === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => chooseTradition(id)}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-black transition-all flex items-center justify-center gap-1 ${
                        active ? activeCls : 'text-slate-600 hover:bg-white hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Inline Error Banner */}
              {formError && (
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Credentials Form */}
              <form onSubmit={handleLogin} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => {
                        setFormError(null);
                        setUsername(e.target.value);
                      }}
                      placeholder="Enter your username (e.g. pastor)"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/70 focus:border-emerald-500 transition"
                      autoComplete="username"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-slate-500" />
                      Password or PIN
                    </label>
                    {capsLock && (
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                        Caps Lock ON
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setFormError(null);
                        setPassword(e.target.value);
                      }}
                      onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
                      placeholder="Enter your password or PIN"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/70 focus:border-emerald-500 transition"
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(!showPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-0.5">
                  <Link
                    href="/portal/login"
                    className="text-slate-600 hover:text-emerald-700 font-bold inline-flex items-center gap-1 transition-colors"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-emerald-600" /> Member Portal →
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowForgotHelp((v) => !v)}
                    className="text-blue-700 hover:text-blue-900 font-bold"
                  >
                    Forgot password?
                  </button>
                </div>

                {showForgotHelp && (
                  <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[11px] text-blue-800 font-medium">
                    Contact your Senior Pastor or Super Admin (+254 720 316 175) to reset your sanctuary credentials.
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-[#0d2240] hover:bg-gradient-to-r hover:from-[#0d2240] hover:to-emerald-700 text-white font-black text-sm shadow-lg shadow-slate-900/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Signing In...
                    </>
                  ) : (
                    <>
                      <ArrowRight className="w-4 h-4" />
                      Sign In to {meta.shortLabel}
                    </>
                  )}
                </button>
              </form>

              {/* Security Note & Card Footer */}
              <div className="space-y-2.5 pt-1">
                <p className="text-center text-[11px] text-slate-500 font-medium flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Your sanctuary data is protected and secure
                </p>
                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[10.5px] text-slate-400 font-semibold">
                  <span>© 2026 AlphaChurch Ultra</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span className="text-emerald-700 font-bold">Online</span>
                    <span>|</span>
                    <span>Cloud Ready</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Flush Obsidian Bottom Status Taskbar */}
      <ChurchBottomTaskbar />

      {/* Secret 5-Tap Sanctuary Diagnostic Quick-Info Modal */}
      {showSanctuaryInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4">
          <div className="bg-white rounded-[22px] p-5 w-full max-w-sm shadow-2xl border border-white text-slate-900 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-700">
                <Shield className="w-5 h-5" />
                <h3 className="font-black text-sm">Sanctuary Auth Telemetry</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSanctuaryInfo(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5 font-medium text-slate-600">
              <p>Active Tradition: <strong className="text-slate-900">{meta.label}</strong></p>
              <p>Schedule: <strong className="text-slate-900">{meta.scheduleSummary}</strong></p>
              <p>Auth Layer: <strong className="text-emerald-700">HMAC-SHA256 HttpOnly Cookie + CSRF</strong></p>
            </div>
            <button
              type="button"
              onClick={() => setShowSanctuaryInfo(false)}
              className="w-full py-2 rounded-xl bg-[#0d2240] text-white text-xs font-black"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
