import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as LocalAuthentication from 'expo-local-authentication';
import { T } from '../theme/PremiumTheme';
import { useChurchSession } from '../context/SessionContext';
import { loginChurchMobile } from '../lib/churchApi';
import {
  getApiBaseUrl,
  saveApiBaseUrl,
  isRateLimited,
  recordFailedAttempt,
  clearRateLimit,
  getSession,
} from '../lib/security';

export default function LoginScreen() {
  const { setSession } = useChurchSession();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [serverUrl, setServerUrl] = useState('https://alphachurch.vercel.app');
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getApiBaseUrl().then(setServerUrl).catch(() => {});
  }, []);

  const handleBiometricUnlock = async () => {
    try {
      const hasHw = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHw || !enrolled) {
        Alert.alert('Biometrics Unavailable', 'Set up fingerprint or Face ID on this device first.');
        return;
      }
      const existing = await getSession();
      if (!existing) {
        Alert.alert('Sign In Once First', 'Sign in with username & password once to enable biometric unlock.');
        return;
      }
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock AlphaChurch Sanctuary',
      });
      if (res.success) setSession(existing);
    } catch {
      Alert.alert('Biometric Error', 'Could not authenticate biometrics.');
    }
  };

  const handleLogin = async () => {
    const limit = await isRateLimited();
    if (limit.limited) {
      Alert.alert('Temporarily Locked', `Too many failed attempts. Try again in ${limit.minutesLeft} min.`);
      return;
    }
    if (!username.trim() || !password.trim()) {
      Alert.alert('Missing Credentials', 'Enter your username and password.');
      return;
    }
    setLoading(true);
    try {
      await saveApiBaseUrl(serverUrl);
      const session = await loginChurchMobile(username, password);
      await clearRateLimit();
      setSession(session);
    } catch (err: any) {
      const fail = await recordFailedAttempt();
      Alert.alert(
        'Sign In Failed',
        fail.locked
          ? 'Account locked for 15 minutes due to 5 failed attempts.'
          : `${err.message || 'Invalid credentials'} (${fail.attemptsLeft} attempts left)`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#1e1b4b', '#4f46e5', '#7c3aed']} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={styles.crest}>
              <Text style={styles.crestIcon}>✝</Text>
            </View>
            <Text style={styles.brand}>ALPHA CHURCH</Text>
            <Text style={styles.subtitle}>Super Sanctuary Mobile Companion</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Sign In to Sanctuary</Text>
            <Text style={styles.cardSub}>Pastors · Treasurers · Ministry Leaders · Members</Text>

            <Text style={styles.label}>Username</Text>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              placeholder="e.g. pastor, treasurer, leader, member"
              autoCapitalize="none"
              placeholderTextColor={T.textDim}
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Enter password"
              secureTextEntry
              placeholderTextColor={T.textDim}
            />

            <TouchableOpacity onPress={handleLogin} disabled={loading} activeOpacity={0.85}>
              <LinearGradient colors={T.gradPrimary} style={styles.btn}>
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.btnText}>Sign In →</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleBiometricUnlock} style={styles.bioBtn}>
              <Text style={styles.bioText}>🔐 Unlock with Fingerprint / Face ID</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setShowServerConfig(!showServerConfig)} style={styles.serverToggle}>
              <Text style={styles.serverToggleText}>
                {showServerConfig ? 'Hide Server URL ▲' : 'Configure Church API Server URL ▼'}
              </Text>
            </TouchableOpacity>

            {showServerConfig && (
              <View style={styles.serverBox}>
                <Text style={styles.label}>Web App URL (Vercel or Local IP)</Text>
                <TextInput
                  style={styles.input}
                  value={serverUrl}
                  onChangeText={setServerUrl}
                  autoCapitalize="none"
                  placeholder="https://your-church-app.vercel.app"
                  placeholderTextColor={T.textDim}
                />
              </View>
            )}
          </View>

          <Text style={styles.footer}>Hawkinsoft Solutions · _Church Shared DB</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  hero: { alignItems: 'center', marginBottom: 24 },
  crest: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 2,
    borderColor: '#fbbf24',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  crestIcon: { fontSize: 34, color: '#fde68a', fontWeight: '900' },
  brand: { fontSize: 26, fontWeight: '900', color: '#fff', letterSpacing: 1.5 },
  subtitle: { fontSize: 13, color: '#e0e7ff', marginTop: 4 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 22,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 10,
  },
  cardTitle: { fontSize: 20, fontWeight: '800', color: T.text },
  cardSub: { fontSize: 12, color: T.textSub, marginTop: 2, marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '700', color: T.textSub, marginBottom: 6, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: T.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: T.text,
    backgroundColor: T.bg,
  },
  btn: { borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 18 },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  bioBtn: {
    marginTop: 12,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: T.indigoLight,
    alignItems: 'center',
  },
  bioText: { color: T.indigo, fontWeight: '700', fontSize: 13 },
  serverToggle: { marginTop: 14, alignItems: 'center' },
  serverToggleText: { fontSize: 12, color: T.textDim, fontWeight: '600' },
  serverBox: { marginTop: 8 },
  footer: { textAlign: 'center', color: 'rgba(255,255,255,0.75)', fontSize: 11, marginTop: 22 },
});
