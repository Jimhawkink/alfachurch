import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import { ChurchUserSession, getSession, clearSession } from './src/lib/security';
import { ChurchMobileBundle, fetchChurchBundle } from './src/lib/churchApi';
import { SessionContext } from './src/context/SessionContext';
import LoginScreen from './src/screens/LoginScreen';
import MainTabNavigator from './src/navigation/MainTabNavigator';

const Stack = createNativeStackNavigator();

function SplashScreen() {
  return (
    <LinearGradient colors={['#1e1b4b', '#4f46e5', '#7c3aed']} style={styles.splash}>
      <Text style={styles.emoji}>✝</Text>
      <Text style={styles.title}>ALPHA CHURCH</Text>
      <Text style={styles.sub}>Super Sanctuary Mobile</Text>
      <ActivityIndicator size="large" color="#fde68a" style={{ marginTop: 20 }} />
    </LinearGradient>
  );
}

export default function App() {
  const [session, setSessionState] = useState<ChurchUserSession | null>(null);
  const [bundle, setBundle] = useState<ChurchMobileBundle | null>(null);
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshBundle = useCallback(async (activeSession?: ChurchUserSession | null) => {
    const s = activeSession ?? session;
    if (!s) return;
    try {
      const res = await fetchChurchBundle(s.token);
      setBundle(res.data);
      setOffline(res.offline);
    } catch {
      // keep existing bundle if unreachable
    }
  }, [session]);

  useEffect(() => {
    getSession()
      .then(async (saved) => {
        if (saved) {
          setSessionState(saved);
          await refreshBundle(saved);
        }
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setSession = useCallback((s: ChurchUserSession | null) => {
    setSessionState(s);
    if (!s) {
      setBundle(null);
      clearSession();
    } else {
      refreshBundle(s);
    }
  }, [refreshBundle]);

  if (loading) return <SplashScreen />;

  return (
    <SafeAreaProvider>
      <SessionContext.Provider value={{ session, setSession, bundle, offline, refreshBundle: () => refreshBundle() }}>
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            {!session ? (
              <Stack.Screen name="Login" component={LoginScreen} />
            ) : (
              <Stack.Screen name="Main" component={MainTabNavigator} />
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </SessionContext.Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 54, color: '#fde68a', fontWeight: '900' },
  title: { fontSize: 28, fontWeight: '900', color: '#fff', letterSpacing: 2, marginTop: 10 },
  sub: { fontSize: 13, color: '#e0e7ff', marginTop: 4 },
});
