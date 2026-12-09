'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  HeartHandshake, Lock, User, Eye, EyeOff, ArrowRight, Sparkles,
  Check, ShieldCheck, CheckCircle2, Loader2, AlertCircle, BookOpen, Calendar, Smartphone,
} from 'lucide-react';
import { getActiveTradition } from '@/lib/client-api';
import { TRADITION_META } from '@/lib/tradition';
import { AlphaChurchBrandIcon, AlphaChurchSecureMark } from '@/components/AlphaChurchBrandIcon';
import { ChurchBottomTaskbar } from '@/components/ChurchBottomTaskbar';

const PORTAL_BULLETS = [
  'Personal Tithes & Giving Receipts',
  'Active Pledge Fulfillment & Statements',
  'Sabbath & Sunday Sermon Archive',
  'Family Prayer Altar & Pastoral Care',
];

export default function MemberPortalLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [tradLabel, setTradLabel] = useState('Sabbath & Sunday Fellowship');

  useEffect(() => {
    const t = getActiveTradition();
    setTradLabel(TRADITION_META[t].label);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/portal-login', {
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
        const msg = json.error || `Server error (${res.status})`;
        setFormError(msg);
        toast.error(msg);
        return;
      }
      localStorage.setItem('church_portal_user', JSON.stringify(json.user));
      toast.success(`Welcome, ${json.user.full_name}`);
      router.push('/portal/member');
    } catch {
      const msg = 'Network error while connecting to Member Portal';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col justify-between bg-[#071426] text-white relative">
      <main className="relative flex-1 flex items-center overflow-hidden">
        {/* Background Sanctuary Artwork + Gradient Blend */}
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
          <img
            src="/sanctuary-hero-bg.jpg"
            alt="AlphaChurch Sanctuary"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
            className="hidden md:block absolute right-[6%] lg:right-[12%] top-0 h-full w-[68%] object-cover object-center opacity-90"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #071426 0%, #071426 28%, rgba(7,20,38,0.68) 46%, rgba(7,20,38,0.18) 68%, rgba(7,20,38,0.88) 92%, #071426 100%)',
            }}
          />

          <svg
            viewBox="0 0 1440 820"
            preserveAspectRatio="xMidYMid slice"
            className="hidden lg:block absolute inset-0 w-full h-full"
          >
            <defs>
              <linearGradient id="portalEmeraldSwoosh" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="55%" stopColor="#059669" />
                <stop offset="100%" stopColor="#22c55e" />
              </linearGradient>
              <linearGradient id="portalGoldSwoosh" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <path id="portalRibbonPath" d="M 415 565 Q 690 735 1030 615" />
            </defs>
            <path
              d="M 555 -30 C 375 215, 360 545, 585 730 C 785 885, 1110 790, 1230 560"
              fill="none"
              stroke="url(#portalGoldSwoosh)"
              strokeWidth="22"
              strokeLinecap="round"
              opacity="0.92"
            />
            <path
              d="M 595 -40 C 390 225, 395 570, 645 710 C 865 835, 1165 710, 1240 430"
              fill="none"
              stroke="url(#portalEmeraldSwoosh)"
              strokeWidth="36"
              strokeLinecap="round"
              opacity="0.96"
            />
            <text
              fill="#ffffff"
              fontSize="20"
              fontWeight="800"
              letterSpacing="0.5"
              fontFamily="Outfit, Inter, Segoe UI, sans-serif"
            >
              <textPath href="#portalRibbonPath" startOffset="12%">
                Stay Connected in Fellowship · AlphaChurch
              </textPath>
            </text>
          </svg>
        </div>

        {/* Content Split */}
        <div className="relative z-20 max-w-7xl w-full mx-auto px-5 sm:px-8 lg:px-10 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left Fellowship Hero */}
          <div className="lg:col-span-6 space-y-5 animate-fade-slide-left">
            <div className="flex items-center gap-4">
              <AlphaChurchBrandIcon size={62} showGlow />
              <div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-none">
                  Alpha<span className="text-emerald-400">Fellowship</span>
                </h1>
                <p className="text-[11px] sm:text-xs font-extrabold tracking-[0.18em] text-slate-300 uppercase mt-1.5">
                  MEMBER &amp; CELL LEADER PORTAL
                </p>
              </div>
            </div>

            <div className="space-y-3 max-w-md">
              <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-black tracking-tight text-white leading-[1.15]">
                Your Sanctuary Life,
                <br />
                Unified in One Portal.
              </h2>

              <ul className="space-y-2 pt-1">
                {PORTAL_BULLETS.map((bullet) => (
                  <li key={bullet} className="flex items-center gap-2.5 text-sm sm:text-base font-bold text-slate-100">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-400 flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-2.5 max-w-md pt-1">
              {[
                { label: tradLabel, icon: Sparkles },
                { label: 'M-Pesa Giving', icon: Smartphone },
                { label: 'Sermon Library', icon: BookOpen },
                { label: 'Worship Events', icon: Calendar },
              ].map((b) => {
                const Icon = b.icon;
                return (
                  <span
                    key={b.label}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#0b1b33]/85 backdrop-blur-md border border-white/15 text-xs font-bold text-slate-100"
                  >
                    <Icon className="w-3.5 h-3.5 text-emerald-400" />
                    {b.label}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Right Crisp Sign-In Card */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="w-full max-w-[404px] bg-white rounded-[24px] shadow-[0_28px_75px_rgba(0,0,0,0.55)] border border-white p-6 sm:p-7 text-slate-900 space-y-4 animate-fade-slide-up">
              <div className="flex items-center gap-3">
                <AlphaChurchSecureMark size={40} />
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">
                    FELLOWSHIP ACCESS
                  </p>
                  <p className="text-xs text-slate-500 font-medium">{tradLabel}</p>
                </div>
              </div>

              <div>
                <h3 className="text-2xl font-black tracking-tight text-slate-900 flex items-center gap-2">
                  Member Portal <HeartHandshake className="w-5 h-5 text-emerald-600" />
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  View your tithes, pledges, sermons &amp; prayer requests
                </p>
              </div>

              {formError && (
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-500" /> Portal Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={username}
                      onChange={(e) => {
                        setFormError(null);
                        setUsername(e.target.value);
                      }}
                      placeholder="e.g. member or cell-leader"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/70 focus:border-emerald-500 transition"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-slate-500" /> Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setFormError(null);
                        setPassword(e.target.value);
                      }}
                      placeholder="Enter password"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/70 focus:border-emerald-500 transition"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-[#0d2240] hover:bg-gradient-to-r hover:from-[#0d2240] hover:to-emerald-700 text-white font-black text-sm shadow-lg shadow-slate-900/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Signing In...
                    </>
                  ) : (
                    <>
                      <ArrowRight className="w-4 h-4" />
                      Enter Member Portal
                    </>
                  )}
                </button>
              </form>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-slate-500 font-medium text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Encrypted Portal
                </span>
                <Link href="/" className="text-blue-700 font-bold hover:underline inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Clergy &amp; Staff Login →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <ChurchBottomTaskbar brandHighlight="Fellowship" tagline="Walk Together. Grow Stronger." />
    </div>
  );
}
