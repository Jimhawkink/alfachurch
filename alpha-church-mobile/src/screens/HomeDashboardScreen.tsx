import React from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { T, cardStyle, fmtKES, fmtDate } from '../theme/PremiumTheme';
import { useChurchSession } from '../context/SessionContext';

export default function HomeDashboardScreen({ navigation }: any) {
  const { session, bundle, offline, refreshBundle } = useChurchSession();
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshBundle();
    setRefreshing(false);
  };

  const role = (session?.user_type || 'member').toLowerCase();
  const stats = bundle?.adminStats || {};
  const isStaff = ['pastor', 'treasurer', 'leader'].includes(role);
  const myTotalGiven = (bundle?.myGiving || []).reduce((s, g) => s + Number(g.amount || 0), 0);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {offline && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineText}>Offline Mode — Showing cached sanctuary data</Text>
        </View>
      )}

      <LinearGradient colors={T.gradPrimary} style={styles.hero}>
        <Text style={styles.roleBadge}>{role.toUpperCase()} PORTAL</Text>
        <Text style={styles.welcome}>Shalom, {session?.full_name}</Text>
        <Text style={styles.churchName}>{bundle?.church?.church_name || 'Alpha Grace Sanctuary'}</Text>
        <Text style={styles.motto}>{bundle?.church?.motto || 'Rooted in Christ, Serving Humanity'}</Text>
      </LinearGradient>

      {/* Role-Aware KPI Cards */}
      <View style={styles.kpiRow}>
        {isStaff ? (
          <>
            <View style={[cardStyle, styles.kpiCard]}>
              <Text style={styles.kpiLabel}>Members</Text>
              <Text style={[styles.kpiVal, { color: T.indigo }]}>{stats.membersCount ?? 0}</Text>
              <Text style={styles.kpiSub}>{stats.visitorsPending ?? 0} new visitors</Text>
            </View>
            <View style={[cardStyle, styles.kpiCard]}>
              <Text style={styles.kpiLabel}>
                {role === 'treasurer' ? 'Total Giving' : 'Last Service'}
              </Text>
              <Text style={[styles.kpiVal, { color: T.green }]}>
                {role === 'treasurer' ? fmtKES(stats.totalGiving) : stats.latestAttendance ?? 0}
              </Text>
              <Text style={styles.kpiSub}>
                {role === 'treasurer' ? `Exp: ${fmtKES(stats.totalExpenses)}` : `${stats.prayersActive ?? 0} active prayers`}
              </Text>
            </View>
          </>
        ) : (
          <>
            <View style={[cardStyle, styles.kpiCard]}>
              <Text style={styles.kpiLabel}>My Total Giving</Text>
              <Text style={[styles.kpiVal, { color: T.green }]}>{fmtKES(myTotalGiven)}</Text>
              <Text style={styles.kpiSub}>{(bundle?.myGiving || []).length} receipts</Text>
            </View>
            <View style={[cardStyle, styles.kpiCard]}>
              <Text style={styles.kpiLabel}>My Pledges</Text>
              <Text style={[styles.kpiVal, { color: T.purple }]}>{(bundle?.myPledges || []).length}</Text>
              <Text style={styles.kpiSub}>{session?.baptism_status || 'Member'}</Text>
            </View>
          </>
        )}
      </View>

      {/* Quick Actions */}
      <View style={[cardStyle, { marginBottom: 14 }]}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity style={styles.actionChip} onPress={() => navigation.navigate('Giving')}>
            <Text style={styles.actionText}>💸 Give / M-Pesa</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionChip} onPress={() => navigation.navigate('Ministry')}>
            <Text style={styles.actionText}>🙏 Prayer &amp; Care</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionChip} onPress={() => navigation.navigate('Sermons')}>
            <Text style={styles.actionText}>📖 Sermons &amp; Events</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionChip} onPress={() => navigation.navigate('Fellowship')}>
            <Text style={styles.actionText}>💬 Fellowship Chat</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Announcements */}
      <View style={[cardStyle, { marginBottom: 14 }]}>
        <Text style={styles.sectionTitle}>📢 Church Announcements</Text>
        {(bundle?.announcements || []).slice(0, 4).map((a: any) => (
          <View key={a.id} style={styles.itemRow}>
            <Text style={styles.itemTitle}>{a.title}</Text>
            <Text style={styles.itemBody}>{a.message}</Text>
            <Text style={styles.itemMeta}>{a.target_audience} · {fmtDate(a.created_at)}</Text>
          </View>
        ))}
        {(bundle?.announcements || []).length === 0 && (
          <Text style={styles.empty}>No announcements right now.</Text>
        )}
      </View>

      {/* Upcoming Events */}
      <View style={cardStyle}>
        <Text style={styles.sectionTitle}>📅 Upcoming Sanctuary Events</Text>
        {(bundle?.events || []).slice(0, 3).map((ev: any) => (
          <View key={ev.id} style={styles.itemRow}>
            <Text style={styles.itemTitle}>{ev.title}</Text>
            <Text style={styles.itemMeta}>{ev.location} · {fmtDate(ev.start_datetime)}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  content: { padding: 16, paddingBottom: 32 },
  offlineBanner: { backgroundColor: T.amberLight, padding: 10, borderRadius: 12, marginBottom: 12 },
  offlineText: { color: T.amber, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  hero: { borderRadius: 22, padding: 20, marginBottom: 14 },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    color: '#fde68a',
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  welcome: { fontSize: 22, fontWeight: '900', color: '#fff', marginTop: 8 },
  churchName: { fontSize: 14, fontWeight: '700', color: '#e0e7ff', marginTop: 2 },
  motto: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  kpiRow: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  kpiCard: { flex: 1 },
  kpiLabel: { fontSize: 11, fontWeight: '700', color: T.textSub, textTransform: 'uppercase' },
  kpiVal: { fontSize: 20, fontWeight: '900', marginTop: 4 },
  kpiSub: { fontSize: 11, color: T.textDim, marginTop: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: T.text, marginBottom: 10 },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionChip: {
    backgroundColor: T.indigoLight,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    width: '48%',
  },
  actionText: { color: T.indigo, fontWeight: '700', fontSize: 12 },
  itemRow: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  itemTitle: { fontSize: 14, fontWeight: '700', color: T.text },
  itemBody: { fontSize: 12, color: T.textSub, marginTop: 2 },
  itemMeta: { fontSize: 11, color: T.textDim, marginTop: 3 },
  empty: { fontSize: 12, color: T.textDim },
});
