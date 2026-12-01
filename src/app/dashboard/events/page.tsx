'use client';

import React, { useState } from 'react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { fmtDate, fmtKES } from '@/lib/church-utils';

export default function EventsPage() {
  const [tab, setTab] = useState<'events' | 'rsvp'>('events');

  return (
    <div className="space-y-4">
      <div className="flex gap-2 bg-white border border-slate-200 rounded-2xl p-2 w-fit shadow-sm no-print">
        <button
          onClick={() => setTab('events')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            tab === 'events' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Church Events &amp; Conferences
        </button>
        <button
          onClick={() => setTab('rsvp')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            tab === 'rsvp' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Event Registrations / RSVPs
        </button>
      </div>

      {tab === 'events' ? (
        <ChurchCrudModule
          title="Church Calendar & Special Events"
          subtitle="Manage conferences, youth camps, crusades, leadership trainings, and seminars"
          table="events_church"
          searchKeys={['title', 'category', 'location', 'organizer']}
          filterField={{ key: 'category', label: 'Category', options: ['Service', 'Conference', 'Youth Camp', 'Crusade', 'Leadership Training', 'Seminar', 'Fellowship'] }}
          columns={[
            { key: 'title', label: 'Event Title', render: (r) => <span className="font-bold text-slate-900">{r.title}</span> },
            { key: 'category', label: 'Category' },
            { key: 'start_datetime', label: 'Date', render: (r) => fmtDate(r.start_datetime) },
            { key: 'location', label: 'Venue' },
            { key: 'capacity', label: 'Capacity' },
            { key: 'registration_fee', label: 'Fee', render: (r) => (Number(r.registration_fee) > 0 ? fmtKES(r.registration_fee) : 'Free') },
          ]}
          fields={[
            { name: 'title', label: 'Event Title', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Service', 'Conference', 'Youth Camp', 'Crusade', 'Leadership Training', 'Seminar', 'Fellowship'], defaultValue: 'Conference' },
            { name: 'start_datetime', label: 'Start Date & Time', type: 'datetime-local', required: true },
            { name: 'location', label: 'Venue / Sanctuary', defaultValue: 'Main Sanctuary' },
            { name: 'organizer', label: 'Organizer / Ministry' },
            { name: 'capacity', label: 'Capacity (0 = unlimited)', type: 'number', defaultValue: 500 },
            { name: 'registration_fee', label: 'Registration Fee (KES)', type: 'number', defaultValue: 0 },
            { name: 'is_published', label: 'Publish to Mobile & Portal', type: 'checkbox', defaultValue: true },
            { name: 'description', label: 'Event Details', type: 'textarea', colSpan: 2 },
          ]}
        />
      ) : (
        <ChurchCrudModule
          title="Event Registrations & Check-In"
          subtitle="View RSVPs submitted from the Member Portal and Mobile App"
          table="event_registrations_church"
          searchKeys={['attendee_name', 'attendee_phone', 'payment_status']}
          columns={[
            { key: 'event_id', label: 'Event ID' },
            { key: 'attendee_name', label: 'Attendee Name', render: (r) => <span className="font-bold text-slate-900">{r.attendee_name}</span> },
            { key: 'attendee_phone', label: 'Phone' },
            { key: 'guests_count', label: 'Guests' },
            { key: 'payment_status', label: 'Status' },
          ]}
          fields={[
            { name: 'event_id', label: 'Event ID', type: 'number', required: true },
            { name: 'attendee_name', label: 'Attendee Name', required: true },
            { name: 'attendee_phone', label: 'Phone' },
            { name: 'attendee_email', label: 'Email' },
            { name: 'guests_count', label: 'Guests Count', type: 'number', defaultValue: 1 },
            { name: 'payment_status', label: 'Payment Status', type: 'select', options: ['Free', 'Pending', 'Paid'], defaultValue: 'Free' },
          ]}
        />
      )}
    </div>
  );
}
