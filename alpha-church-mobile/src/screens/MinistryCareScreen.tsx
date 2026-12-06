import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { T, cardStyle, fmtDate } from '../theme/PremiumTheme';
import { useChurchSession } from '../context/SessionContext';
import { postChurchAction } from '../lib/churchApi';

export default function MinistryCareScreen() {
  const { session, bundle, refreshBundle } = useChurchSession();
  const role = (session?.user_type || 'member').toLowerCase();
  const isLeaderOrPastor = ['pastor', 'leader', 'treasurer'].includes(role);

  const [prayerText, setPrayerText] = useState('');
  const [prayerCat, setPrayerCat] = useState('Healing');
  const [men, setMen] = useState('0');
  const [women, setWomen] = useState('0');
  const [youth, setYouth] = useState('0');
  const [children, setChildren] = useState('0');
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');

  const submitPrayer = async () => {
    if (!session || !prayerText.trim()) return;
    try {
      await postChurchAction(session.token, {
        action: 'submit_prayer',
        category: prayerCat,
        request_text: prayerText.trim(),
      });
      setPrayerText('');
      Alert.alert('Submitted', 'Your prayer request has been received by our Pastoral Team.');
      await refreshBundle();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const logAttendance = async () => {
    if (!session) return;
    try {
      await postChurchAction(session.token, {
        action: 'record_service_attendance',
        service_name: session?.church?.worship_tradition === 'sunday' ? 'Sunday Celebration Service' : 'Sabbath Divine Service',
        service_type: session?.church?.worship_tradition === 'sunday' ? 'Sunday Service' : 'Divine Service',
        men_count: Number(men || 0),
        women_count: Number(women || 0),
        youth_count: Number(youth || 0),
        children_count: Number(children || 0),
      });
      Alert.alert('Saved', 'Service attendance headcount recorded.');
      setMen('0'); setWomen('0'); setYouth('0'); setChildren('0');
      await refreshBundle();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const logVisitor = async () => {
    if (!session || !visitorName.trim() || !visitorPhone.trim()) {
      Alert.alert('Missing Info', 'Enter visitor name and phone.');
      return;
    }
    try {
      await postChurchAction(session.token, {
        action: 'add_visitor',
        full_name: visitorName.trim(),
        phone: visitorPhone.trim(),
      });
      setVisitorName(''); setVisitorPhone('');
      Alert.alert('Visitor Logged', 'First-timer added to pastoral follow-up pipeline.');
      await refreshBundle();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Submit Prayer Request */}
      <View style={[cardStyle, { marginBottom: 14 }]}>
        <Text style={styles.title}>🙏 Submit Prayer Request</Text>
        <View style={styles.chipRow}>
          {['Healing', 'Family', 'Breakthrough', 'Guidance'].map((c) => (
            <TouchableOpacity
              key={c}
              onPress={() => setPrayerCat(c)}
              style={[styles.chip, prayerCat === c && styles.chipActive]}
            >
              <Text style={[styles.chipText, prayerCat === c && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TextInput
          style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
          multiline
          value={prayerText}
          onChangeText={setPrayerText}
          placeholder="Write your prayer request..."
          placeholderTextColor={T.textDim}
        />
        <TouchableOpacity style={styles.primaryBtn} onPress={submitPrayer}>
          <Text style={styles.btnText}>Send to Pastoral Altar</Text>
        </TouchableOpacity>
      </View>

      {/* Pastor / Leader Service Attendance & First-Timer Capture */}
      {isLeaderOrPastor && (
        <>
          <View style={[cardStyle, { marginBottom: 14 }]}>
            <Text style={styles.title}>📊 Record Worship Service Headcount</Text>
            <View style={styles.grid2}>
              <TextInput style={styles.halfInput} value={men} onChangeText={setMen} keyboardType="numeric" placeholder="Men" />
              <TextInput style={styles.halfInput} value={women} onChangeText={setWomen} keyboardType="numeric" placeholder="Women" />
              <TextInput style={styles.halfInput} value={youth} onChangeText={setYouth} keyboardType="numeric" placeholder="Youth" />
              <TextInput style={styles.halfInput} value={children} onChangeText={setChildren} keyboardType="numeric" placeholder="Children" />
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={logAttendance}>
              <Text style={styles.btnText}>Save Service Attendance</Text>
            </TouchableOpacity>
          </View>

          <View style={[cardStyle, { marginBottom: 14 }]}>
            <Text style={styles.title}>👋 Register First-Time Visitor</Text>
            <TextInput style={styles.input} value={visitorName} onChangeText={setVisitorName} placeholder="Visitor Full Name" />
            <TextInput style={styles.input} value={visitorPhone} onChangeText={setVisitorPhone} placeholder="Phone Number" keyboardType="phone-pad" />
            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: T.teal }]} onPress={logVisitor}>
              <Text style={styles.btnText}>Save Visitor for Follow-Up</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Cell Groups & Ministries */}
      <View style={[cardStyle, { marginBottom: 14 }]}>
        <Text style={styles.title}>🏡 Home Cell Fellowships</Text>
        {(bundle?.cellGroups || []).map((c: any) => (
          <View key={c.id} style={styles.row}>
            <Text style={styles.rowTitle}>{c.cell_name} ({c.zone})</Text>
            <Text style={styles.rowSub}>{c.meeting_day}s {c.meeting_time} · Leader: {c.leader_name}</Text>
          </View>
        ))}
      </View>

      <View style={cardStyle}>
        <Text style={styles.title}>🤝 Church Ministries &amp; Duty Roster</Text>
        {(bundle?.ministries || []).map((m: any) => (
          <View key={m.id} style={styles.row}>
            <Text style={styles.rowTitle}>{m.ministry_name}</Text>
            <Text style={styles.rowSub}>{m.leader_name} · {m.meeting_schedule || m.category}</Text>
          </View>
        ))}
        {(bundle?.rosterList || []).slice(0, 5).map((r: any) => (
          <View key={`r-${r.id}`} style={styles.row}>
            <Text style={styles.rowTitle}>{r.duty_role}: {r.volunteer_name}</Text>
            <Text style={styles.rowSub}>{r.service_name} · {fmtDate(r.service_date)}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  content: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 16, fontWeight: '800', color: T.text, marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, backgroundColor: T.bgSoft },
  chipActive: { backgroundColor: T.indigo },
  chipText: { fontSize: 11, fontWeight: '700', color: T.textSub },
  chipTextActive: { color: '#fff' },
  input: {
    borderWidth: 1,
    borderColor: T.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginTop: 8,
    backgroundColor: T.bg,
    color: T.text,
  },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  halfInput: {
    width: '48%',
    borderWidth: 1,
    borderColor: T.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: T.bg,
  },
  primaryBtn: { backgroundColor: T.indigo, borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 12 },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  row: { paddingVertical: 9, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  rowTitle: { fontSize: 13, fontWeight: '700', color: T.text },
  rowSub: { fontSize: 11, color: T.textDim, marginTop: 2 },
});
