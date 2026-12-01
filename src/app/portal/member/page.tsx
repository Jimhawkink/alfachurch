'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Heart, BookOpen, Calendar, DollarSign, LogOut, Send, Smartphone } from 'lucide-react';
import { apiFetch } from '@/lib/client-api';
import { fmtKES, fmtDate } from '@/lib/church-utils';

export default function MemberPortalPage() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [prayerText, setPrayerText] = useState('');
  const [prayerCat, setPrayerCat] = useState('Healing');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [mpesaAmt, setMpesaAmt] = useState('1000');
  const [givingType, setGivingType] = useState('Tithe');

  const load = async () => {
    try {
      const res = await apiFetch('/api/church/mobile');
      setData(res);
    } catch {
      router.push('/portal/login');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitPrayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prayerText.trim()) return;
    try {
      await apiFetch('/api/church/mobile', {
        method: 'POST',
        body: JSON.stringify({ action: 'submit_prayer', category: prayerCat, request_text: prayerText }),
      });
      toast.success('Prayer request submitted to Pastoral Team');
      setPrayerText('');
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const giveMpesa = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/church/mpesa/stk-push', {
        method: 'POST',
        body: JSON.stringify({ phone: mpesaPhone, amount: Number(mpesaAmt), giving_type: givingType }),
      });
      toast.success(res.message);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/portal/login');
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading Sanctuary Portal...</div>;

  return (
    <div className="min-h-screen bg-[#f8faff] p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div>
            <div className="text-xs font-bold uppercase text-teal-600">Member Self-Service Portal</div>
            <h1 className="text-2xl font-extrabold text-slate-900">{data?.church?.church_name || 'Alpha Grace Sanctuary'}</h1>
          </div>
          <button onClick={logout} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* M-Pesa Give Now */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 text-emerald-600 font-bold mb-3">
              <Smartphone className="w-5 h-5" /> Give via M-Pesa STK Push
            </div>
            <form onSubmit={giveMpesa} className="space-y-3">
              <select value={givingType} onChange={(e) => setGivingType(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                <option>Tithe</option>
                <option>Offering</option>
                <option>Building Fund</option>
                <option>Missions</option>
                <option>Thanksgiving</option>
              </select>
              <input value={mpesaPhone} onChange={(e) => setMpesaPhone(e.target.value)} placeholder="M-Pesa Phone (07...)" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" required />
              <input type="number" value={mpesaAmt} onChange={(e) => setMpesaAmt(e.target.value)} placeholder="Amount KES" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" required />
              <button className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700">
                Send M-Pesa Prompt
              </button>
            </form>
          </div>

          {/* Prayer Request */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 text-indigo-600 font-bold mb-3">
              <Heart className="w-5 h-5" /> Submit Prayer Request
            </div>
            <form onSubmit={submitPrayer} className="space-y-3">
              <select value={prayerCat} onChange={(e) => setPrayerCat(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                <option>Healing</option>
                <option>Family</option>
                <option>Financial Breakthrough</option>
                <option>Guidance</option>
                <option>Thanksgiving</option>
              </select>
              <textarea rows={3} value={prayerText} onChange={(e) => setPrayerText(e.target.value)} placeholder="Share your prayer need with our pastors..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" required />
              <button className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-indigo-700">
                <Send className="w-4 h-4" /> Send Prayer Request
              </button>
            </form>
          </div>

          {/* My Giving Summary */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 text-violet-600 font-bold mb-3">
              <DollarSign className="w-5 h-5" /> My Recent Giving &amp; Pledges
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {(data?.myGiving || []).length === 0 ? (
                <p className="text-xs text-slate-400">No linked giving records yet.</p>
              ) : (
                (data?.myGiving || []).map((g: any) => (
                  <div key={g.id} className="flex justify-between items-center text-xs p-2.5 rounded-xl bg-slate-50">
                    <div>
                      <div className="font-semibold text-slate-800">{g.giving_type}</div>
                      <div className="text-slate-400">{fmtDate(g.giving_date)} · {g.receipt_number}</div>
                    </div>
                    <div className="font-bold text-emerald-600">{fmtKES(g.amount)}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Sermons */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 font-bold text-slate-800 mb-3">
              <BookOpen className="w-5 h-5 text-indigo-600" /> Latest Sermons
            </div>
            <div className="space-y-3">
              {(data?.sermons || []).map((s: any) => (
                <div key={s.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="font-bold text-sm text-slate-900">{s.title}</div>
                  <div className="text-xs text-slate-500">{s.preacher} · {s.scripture_reference} · {fmtDate(s.sermon_date)}</div>
                  <p className="text-xs text-slate-600 mt-1">{s.notes_summary}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Events */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 font-bold text-slate-800 mb-3">
              <Calendar className="w-5 h-5 text-amber-600" /> Upcoming Church Events
            </div>
            <div className="space-y-3">
              {(data?.events || []).map((ev: any) => (
                <div key={ev.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex justify-between items-center gap-3">
                  <div>
                    <div className="font-bold text-sm text-slate-900">{ev.title}</div>
                    <div className="text-xs text-slate-500">{ev.location} · {fmtDate(ev.start_datetime)}</div>
                  </div>
                  <button
                    onClick={async () => {
                      await apiFetch('/api/church/mobile', {
                        method: 'POST',
                        body: JSON.stringify({ action: 'rsvp_event', event_id: ev.id }),
                      });
                      toast.success('RSVP confirmed!');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                  >
                    RSVP
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
