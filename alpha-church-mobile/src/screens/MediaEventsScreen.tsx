import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Linking, Alert } from 'react-native';
import { T, cardStyle, fmtDate, fmtKES } from '../theme/PremiumTheme';
import { useChurchSession } from '../context/SessionContext';
import { postChurchAction } from '../lib/churchApi';

export default function MediaEventsScreen() {
  const { session, bundle, refreshBundle } = useChurchSession();

  const handleRsvp = async (eventId: number, title: string) => {
    if (!session) return;
    try {
      await postChurchAction(session.token, { action: 'rsvp_event', event_id: eventId, guests_count: 1 });
      Alert.alert('RSVP Confirmed', `You are registered for ${title}.`);
      await refreshBundle();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Sermons */}
      <View style={[cardStyle, { marginBottom: 14 }]}>
        <Text style={styles.title}>📖 Sermons &amp; Word Library</Text>
        {(bundle?.sermons || []).length === 0 ? (
          <Text style={styles.empty}>No sermons published yet.</Text>
        ) : (
          (bundle?.sermons || []).map((s: any) => (
            <View key={s.id} style={styles.row}>
              <Text style={styles.rowTitle}>{s.title}</Text>
              <Text style={styles.rowSub}>
                {s.preacher} · {s.scripture_reference || 'Word'} · {fmtDate(s.sermon_date)}
              </Text>
              {!!s.notes_summary && <Text style={styles.notes}>{s.notes_summary}</Text>}
              {!!s.video_url && (
                <TouchableOpacity onPress={() => Linking.openURL(s.video_url)} style={styles.watchBtn}>
                  <Text style={styles.watchText}>▶ Watch / Listen</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
      </View>

      {/* Events */}
      <View style={cardStyle}>
        <Text style={styles.title}>🎉 Events &amp; Conferences</Text>
        {(bundle?.events || []).length === 0 ? (
          <Text style={styles.empty}>No upcoming events scheduled.</Text>
        ) : (
          (bundle?.events || []).map((ev: any) => (
            <View key={ev.id} style={styles.row}>
              <Text style={styles.rowTitle}>{ev.title}</Text>
              <Text style={styles.rowSub}>
                {ev.location} · {fmtDate(ev.start_datetime)} ·{' '}
                {Number(ev.registration_fee) > 0 ? fmtKES(ev.registration_fee) : 'Free Entry'}
              </Text>
              {!!ev.description && <Text style={styles.notes}>{ev.description}</Text>}
              <TouchableOpacity onPress={() => handleRsvp(ev.id, ev.title)} style={styles.rsvpBtn}>
                <Text style={styles.rsvpText}>✓ Confirm RSVP</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  content: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 16, fontWeight: '800', color: T.text, marginBottom: 6 },
  row: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  rowTitle: { fontSize: 14, fontWeight: '800', color: T.text },
  rowSub: { fontSize: 12, color: T.indigo, fontWeight: '600', marginTop: 2 },
  notes: { fontSize: 12, color: T.textSub, marginTop: 4 },
  watchBtn: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: T.indigoLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  watchText: { color: T.indigo, fontWeight: '700', fontSize: 12 },
  rsvpBtn: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: T.green,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  rsvpText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  empty: { fontSize: 12, color: T.textDim },
});
