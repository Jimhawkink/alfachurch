'use client';

import React from 'react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { fmtDate } from '@/lib/church-utils';

export default function SermonsPage() {
  return (
    <ChurchCrudModule
      title="Sermons & Media Archive"
      subtitle="Publish Sunday sermons, Bible study outlines, scripture references, and YouTube livestream links"
      table="sermons_church"
      searchKeys={['title', 'series_name', 'preacher', 'scripture_reference']}
      columns={[
        { key: 'sermon_date', label: 'Date', render: (r) => fmtDate(r.sermon_date) },
        { key: 'title', label: 'Sermon Title', render: (r) => <span className="font-bold text-slate-900">{r.title}</span> },
        { key: 'series_name', label: 'Series' },
        { key: 'preacher', label: 'Preacher' },
        { key: 'scripture_reference', label: 'Scripture' },
        { key: 'duration_minutes', label: 'Duration (min)' },
      ]}
      fields={[
        { name: 'title', label: 'Sermon Title', required: true },
        { name: 'series_name', label: 'Series Name', defaultValue: 'Sunday Word' },
        { name: 'preacher', label: 'Preacher', required: true },
        { name: 'scripture_reference', label: 'Scripture Reference', placeholder: 'Romans 8:28' },
        { name: 'sermon_date', label: 'Date Preached', type: 'date', required: true, defaultValue: new Date().toISOString().slice(0, 10) },
        { name: 'duration_minutes', label: 'Duration (minutes)', type: 'number', defaultValue: 45 },
        { name: 'video_url', label: 'YouTube / Video URL', colSpan: 2 },
        { name: 'audio_url', label: 'Audio / Podcast URL', colSpan: 2 },
        { name: 'notes_summary', label: 'Sermon Outline & Notes', type: 'textarea', colSpan: 2 },
        { name: 'is_featured', label: 'Featured on Member Portal & Mobile', type: 'checkbox', defaultValue: false },
      ]}
    />
  );
}
