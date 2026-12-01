import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { T, cardStyle } from '../theme/PremiumTheme';
import { useChurchSession } from '../context/SessionContext';
import { postChurchAction } from '../lib/churchApi';

export default function FellowshipChatScreen() {
  const { session, setSession, bundle, refreshBundle } = useChurchSession();
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);

  const sendMessage = async () => {
    if (!session || !msg.trim()) return;
    setSending(true);
    try {
      await postChurchAction(session.token, {
        action: 'send_chat',
        room_key: 'general_church',
        message_text: msg.trim(),
      });
      setMsg('');
      await refreshBundle();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Digital Member Card */}
      <LinearGradient colors={['#1e1b4b', '#4338ca']} style={styles.idCard}>
        <Text style={styles.idHeader}>DIGITAL SANCTUARY CARD</Text>
        <Text style={styles.idName}>{session?.full_name}</Text>
        <Text style={styles.idRole}>
          {(session?.user_type || 'member').toUpperCase()} · {session?.member_number || `@${session?.username}`}
        </Text>
        <TouchableOpacity onPress={() => setSession(null)} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </LinearGradient>

      {/* Fellowship Wall / Chat */}
      <View style={cardStyle}>
        <Text style={styles.title}>💬 Sanctuary Fellowship Wall</Text>
        <Text style={styles.sub}>Encouragement, testimonies &amp; church family updates</Text>

        <View style={{ marginVertical: 10 }}>
          {(bundle?.chatMessages || []).length === 0 ? (
            <Text style={styles.empty}>Be the first to share an encouragement today!</Text>
          ) : (
            (bundle?.chatMessages || []).map((c: any) => (
              <View key={c.id} style={styles.msgBubble}>
                <Text style={styles.msgSender}>
                  {c.sender_name} · <Text style={styles.msgRole}>{c.sender_role}</Text>
                </Text>
                <Text style={styles.msgText}>{c.message_text}</Text>
              </View>
            ))
          )}
        </View>

        <View style={styles.composer}>
          <TextInput
            style={styles.input}
            value={msg}
            onChangeText={setMsg}
            placeholder="Share a testimony or greeting..."
            placeholderTextColor={T.textDim}
          />
          <TouchableOpacity style={styles.sendBtn} onPress={sendMessage} disabled={sending}>
            <Text style={styles.sendText}>{sending ? '...' : 'Send'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  content: { padding: 16, paddingBottom: 32 },
  idCard: { borderRadius: 20, padding: 18, marginBottom: 14 },
  idHeader: { color: '#fde68a', fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  idName: { color: '#fff', fontSize: 20, fontWeight: '900', marginTop: 6 },
  idRole: { color: '#c7d2fe', fontSize: 12, fontWeight: '600', marginTop: 2 },
  logoutBtn: {
    alignSelf: 'flex-start',
    marginTop: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  logoutText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  title: { fontSize: 16, fontWeight: '800', color: T.text },
  sub: { fontSize: 12, color: T.textSub, marginTop: 2 },
  msgBubble: { backgroundColor: T.bgSoft, borderRadius: 12, padding: 10, marginTop: 8 },
  msgSender: { fontSize: 11, fontWeight: '800', color: T.indigo },
  msgRole: { color: T.textDim, fontWeight: '600', textTransform: 'uppercase' },
  msgText: { fontSize: 13, color: T.text, marginTop: 3 },
  composer: { flexDirection: 'row', gap: 8, marginTop: 10 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: T.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: T.bg,
    fontSize: 13,
  },
  sendBtn: { backgroundColor: T.indigo, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' },
  sendText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  empty: { fontSize: 12, color: T.textDim, paddingVertical: 12 },
});
