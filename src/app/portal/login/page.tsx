'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { HeartHandshake, Lock, User, Eye, EyeOff, ArrowRight, Sparkles } from 'lucide-react';
import { getActiveTradition } from '@/lib/client-api';
import { TRADITION_META } from '@/lib/tradition';

export default function MemberPortalLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tradLabel, setTradLabel] = useState('Sabbath & Sunday Fellowship');

  useEffect(() => {
    const t = getActiveTradition();
    setTradLabel(TRADITION_META[t].label);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
        toast.error(json.error || `Server error (${res.status})`);
        return;
      }
      localStorage.setItem('church_portal_user', JSON.stringify(json.user));
      toast.success(`Welcome, ${json.user.full_name}`);
      router.push('/portal/member');
    } catch {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen relative overflow-hidden flex items-center justify-center p-4 text-slate-800"
      style={{
        background: 'linear-gradient(155deg, #eaf3ff 0%, #f5f9ff 48%, #ffffff 78%, #ecfdf5 100%)',
      }}
    >
      <div className="bg-white/95 backdrop-blur-2xl rounded-[28px] shadow-[0_24px_70px_rgba(15,40,90,0.12)] border border-white w-full max-w-md p-8 space-y-6 relative z-10">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-lg">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3" /> {tradLabel}
            </span>
            <h1 className="text-xl font-black text-slate-900 mt-1">Member Fellowship Portal</h1>
            <p className="text-xs text-slate-500 font-medium">Tithes, pledges, sermons &amp; prayer altar</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">Portal Username</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. member or leader"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-[#f8fbff] text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-[#f8fbff] text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg hover:opacity-95"
          >
            {loading ? 'Signing in...' : 'Enter Member Portal'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 text-center">
          <Link href="/" className="text-xs text-blue-600 font-bold hover:underline">
            ← Back to Clergy &amp; Staff Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
