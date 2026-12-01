'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Send } from 'lucide-react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { apiFetch, fetchTable } from '@/lib/client-api';
import { fmtDate } from '@/lib/church-utils';

export default function CommunicationPage() {
  const [tab, setTab] = useState<'announcements' | 'sms' | 'logs'>('announcements');
  const [group, setGroup] = useState('All Members');
  const [customPhones, setCustomPhones] = useState('');
  const [smsBody, setSmsBody] = useState('');
  const [sending, setSending] = useState(false);

  const sendBulkSms = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      let phones: string[] = [];
      if (customPhones.trim()) {
        phones = customPhones.split(',').map((p) => p.trim()).filter(Boolean);
      } else if (group === 'Visitors') {
        const visitors = await fetchTable('visitors_church');
        phones = visitors.map((v: any) => v.phone).filter(Boolean);
      } else {
        const members = await fetchTable('members_church');
        phones = members.map((m: any) => m.phone).filter(Boolean);
      }
      if (phones.length === 0) {
        toast.error('No valid phone numbers found for selected audience');
        return;
      }
      const res = await apiFetch('/api/church/sms', {
        method: 'POST',
        body: JSON.stringify({ phones, message: smsBody, recipient_group: group, channel: 'SMS' }),
      });
      toast.success(`Processed ${res.count} recipients: ${res.status}`);
      setSmsBody('');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 bg-white border border-slate-200 rounded-2xl p-2 w-fit shadow-sm no-print">
        {[
          ['announcements', 'Church Announcements'],
          ['sms', 'Send Bulk SMS'],
          ['logs', 'Broadcast Logs'],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === id ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'announcements' && (
        <ChurchCrudModule
          title="Sanctuary Announcements"
          subtitle="Publish notices pushed to Member Portal and Mobile APK"
          table="announcements_church"
          searchKeys={['title', 'message', 'target_audience']}
          columns={[
            { key: 'title', label: 'Title', render: (r) => <span className="font-bold text-slate-900">{r.title}</span> },
            { key: 'target_audience', label: 'Audience' },
            { key: 'priority', label: 'Priority' },
            { key: 'created_at', label: 'Posted', render: (r) => fmtDate(r.created_at) },
          ]}
          fields={[
            { name: 'title', label: 'Announcement Title', required: true },
            { name: 'target_audience', label: 'Target Audience', type: 'select', options: ['All Members', 'Youth', 'Leaders', 'Elders', 'Cell Groups'], defaultValue: 'All Members' },
            { name: 'priority', label: 'Priority', type: 'select', options: ['Normal', 'Urgent', 'Event'], defaultValue: 'Normal' },
            { name: 'is_pinned', label: 'Pin to Top', type: 'checkbox', defaultValue: false },
            { name: 'message', label: 'Announcement Message', type: 'textarea', required: true, colSpan: 2 },
          ]}
        />
      )}

      {tab === 'sms' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm max-w-2xl">
          <h2 className="text-lg font-bold text-slate-900">Bulk SMS &amp; Shepherd Broadcast</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">
            Send Sunday reminders, visitor welcome texts, or pledge updates via Africa&apos;s Talking
          </p>
          <form onSubmit={sendBulkSms} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Target Audience</label>
              <select value={group} onChange={(e) => setGroup(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                <option value="All Members">All Active Members</option>
                <option value="Visitors">First-Time Visitors</option>
                <option value="Custom">Custom Phone Numbers Below</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Custom Phones (comma-separated, optional)</label>
              <input
                value={customPhones}
                onChange={(e) => setCustomPhones(e.target.value)}
                placeholder="0712345678, 0722334455"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">SMS Message *</label>
              <textarea
                rows={4}
                required
                value={smsBody}
                onChange={(e) => setSmsBody(e.target.value)}
                placeholder="Shalom! Join us this Sunday at 9:30 AM at Alpha Grace Sanctuary..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700"
            >
              <Send className="w-4 h-4" /> {sending ? 'Sending...' : 'Send Broadcast'}
            </button>
          </form>
        </div>
      )}

      {tab === 'logs' && (
        <ChurchCrudModule
          title="SMS & Broadcast Delivery Logs"
          subtitle="History of outgoing congregation SMS and notifications"
          table="message_logs_church"
          searchKeys={['recipient_group', 'message_body', 'status', 'sent_by']}
          readOnly
          columns={[
            { key: 'created_at', label: 'Sent At', render: (r) => fmtDate(r.created_at) },
            { key: 'channel', label: 'Channel' },
            { key: 'recipient_group', label: 'Group' },
            { key: 'recipient_count', label: 'Recipients' },
            { key: 'message_body', label: 'Message', render: (r) => <span className="line-clamp-1 max-w-xs">{r.message_body}</span> },
            { key: 'status', label: 'Status' },
          ]}
          fields={[]}
        />
      )}
    </div>
  );
}
