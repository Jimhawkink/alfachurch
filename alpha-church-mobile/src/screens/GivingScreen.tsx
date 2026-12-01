import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { T, cardStyle, fmtKES, fmtDate } from '../theme/PremiumTheme';
import { useChurchSession } from '../context/SessionContext';
import { initiateChurchMpesa, postChurchAction } from '../lib/churchApi';
import { validateKenyanPhone } from '../lib/security';

const GIVING_TYPES = ['Tithe', 'Offering', 'Building Fund', 'Missions', 'Thanksgiving'];

export default function GivingScreen() {
  const { session, bundle, refreshBundle } = useChurchSession();
  const [phone, setPhone] = useState(session?.phone || '');
  const [amount, setAmount] = useState('1000');
  const [givingType, setGivingType] = useState('Tithe');
  const [donorName, setDonorName] = useState('');
  const [mpesaCode, setMpesaCode] = useState('');
  const [busy, setBusy] = useState(false);

  const role = (session?.user_type || 'member').toLowerCase();
  const isTreasurer = role === 'treasurer' || role === 'pastor';

  const handleStkGive = async () => {
    if (!session) return;
    if (!validateKenyanPhone(phone)) {
      Alert.alert('Invalid Phone', 'Enter a valid Kenyan phone number (07... or 254...).');
      return;
    }
    const amt = Number(amount);
    if (isNaN(amt) || amt < 10) {
      Alert.alert('Invalid Amount', 'Minimum giving is KES 10.');
      return;
    }
    setBusy(true);
    try {
      const res = await initiateChurchMpesa(session.token, {
        phone,
        amount: amt,
        giving_type: givingType,
        donor_name: session.full_name,
      });
      Alert.alert('M-Pesa Giving', res.message || 'STK prompt initiated.');
      await refreshBundle();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRecordOfficial = async () => {
    if (!session) return;
    const amt = Number(amount);
    if (isNaN(amt) || amt <= 0) {
      Alert.alert('Invalid Amount', 'Enter a valid amount.');
      return;
    }
    setBusy(true);
    try {
      await postChurchAction(session.token, {
        action: 'record_giving',
        donor_name: donorName.trim() || 'Congregation Member',
        donor_phone: phone.trim(),
        giving_type: givingType,
        amount: amt,
        payment_method: mpesaCode.trim() ? 'M-Pesa' : 'Cash',
        mpesa_code: mpesaCode.trim() || null,
      });
      Alert.alert('Recorded', 'Giving entry saved with official receipt.');
      setDonorName('');
      setMpesaCode('');
      await refreshBundle();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const history = isTreasurer ? bundle?.allGiving || [] : bundle?.myGiving || [];
  const pledges = isTreasurer ? bundle?.allPledges || [] : bundle?.myPledges || [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Give via M-Pesa */}
      <View style={[cardStyle, { marginBottom: 14 }]}>
        <Text style={styles.title}>💸 M-Pesa Tithe &amp; Offering</Text>
        <Text style={styles.sub}>Paybill: {bundle?.church?.mpesa_paybill || '522522'} · Instant STK Push</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 10 }}>
          {GIVING_TYPES.map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setGivingType(t)}
              style={[styles.pill, givingType === t && styles.pillActive]}
            >
              <Text style={[styles.pillText, givingType === t && styles.pillTextActive]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          placeholder="M-Pesa Phone (e.g. 0712345678)"
          keyboardType="phone-pad"
          placeholderTextColor={T.textDim}
        />
        <TextInput
          style={styles.input}
          value={amount}
          onChangeText={setAmount}
          placeholder="Amount (KES)"
          keyboardType="numeric"
          placeholderTextColor={T.textDim}
        />

        <TouchableOpacity style={styles.greenBtn} onPress={handleStkGive} disabled={busy}>
          <Text style={styles.btnText}>{busy ? 'Processing...' : `Give ${fmtKES(amount)} via M-Pesa`}</Text>
        </TouchableOpacity>
      </View>

      {/* Treasurer / Pastor Manual Entry */}
      {isTreasurer && (
        <View style={[cardStyle, { marginBottom: 14 }]}>
          <Text style={styles.title}>🧾 Treasurer Desk — Record Offering / Tithe</Text>
          <TextInput
            style={styles.input}
            value={donorName}
            onChangeText={setDonorName}
            placeholder="Donor Name (or Anonymous)"
            placeholderTextColor={T.textDim}
          />
          <TextInput
            style={styles.input}
            value={mpesaCode}
            onChangeText={setMpesaCode}
            placeholder="M-Pesa Code (leave blank for Cash)"
            placeholderTextColor={T.textDim}
          />
          <TouchableOpacity style={styles.indigoBtn} onPress={handleRecordOfficial} disabled={busy}>
            <Text style={styles.btnText}>Save Official Receipt</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Pledges */}
      <View style={[cardStyle, { marginBottom: 14 }]}>
        <Text style={styles.title}>🎯 {isTreasurer ? 'Campaign Pledges' : 'My Building Fund Pledges'}</Text>
        {pledges.length === 0 ? (
          <Text style={styles.empty}>No active pledges found.</Text>
        ) : (
          pledges.slice(0, 8).map((p: any) => (
            <View key={p.id} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{p.campaign_name}</Text>
                <Text style={styles.rowSub}>{p.pledger_name} · {p.status}</Text>
              </View>
              <Text style={styles.rowAmt}>
                {fmtKES(p.paid_amount)} / {fmtKES(p.pledged_amount)}
              </Text>
            </View>
          ))
        )}
      </View>

      {/* Giving Ledger */}
      <View style={cardStyle}>
        <Text style={styles.title}>📜 {isTreasurer ? 'Recent Church Receipts' : 'My Giving Receipts'}</Text>
        {history.length === 0 ? (
          <Text style={styles.empty}>No giving records yet.</Text>
        ) : (
          history.slice(0, 15).map((g: any) => (
            <View key={g.id} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{g.giving_type} · {g.donor_name}</Text>
                <Text style={styles.rowSub}>{g.receipt_number} · {g.payment_method} · {fmtDate(g.giving_date)}</Text>
              </View>
              <Text style={[styles.rowAmt, { color: T.green }]}>{fmtKES(g.amount)}</Text>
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
  title: { fontSize: 16, fontWeight: '800', color: T.text },
  sub: { fontSize: 12, color: T.textSub, marginTop: 2 },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99, backgroundColor: T.bgSoft, marginRight: 8 },
  pillActive: { backgroundColor: T.indigo },
  pillText: { fontSize: 12, fontWeight: '700', color: T.textSub },
  pillTextActive: { color: '#fff' },
  input: {
    borderWidth: 1,
    borderColor: T.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginTop: 10,
    backgroundColor: T.bg,
    color: T.text,
  },
  greenBtn: { backgroundColor: T.green, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 12 },
  indigoBtn: { backgroundColor: T.indigo, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 12 },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  rowTitle: { fontSize: 13, fontWeight: '700', color: T.text },
  rowSub: { fontSize: 11, color: T.textDim, marginTop: 2 },
  rowAmt: { fontSize: 13, fontWeight: '800', color: T.indigo },
  empty: { fontSize: 12, color: T.textDim, marginTop: 8 },
});
