import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeDashboardScreen from '../screens/HomeDashboardScreen';
import GivingScreen from '../screens/GivingScreen';
import MinistryCareScreen from '../screens/MinistryCareScreen';
import MediaEventsScreen from '../screens/MediaEventsScreen';
import FellowshipChatScreen from '../screens/FellowshipChatScreen';
import { T } from '../theme/PremiumTheme';

const Tab = createBottomTabNavigator();

export default function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTitleStyle: { fontWeight: '800', color: T.text, fontSize: 17 },
        tabBarActiveTintColor: T.indigo,
        tabBarInactiveTintColor: T.textDim,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: T.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeDashboardScreen}
        options={{ title: 'Sanctuary', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>⛪</Text> }}
      />
      <Tab.Screen
        name="Giving"
        component={GivingScreen}
        options={{ title: 'Giving', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>💸</Text> }}
      />
      <Tab.Screen
        name="Ministry"
        component={MinistryCareScreen}
        options={{ title: 'Ministry', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>🙏</Text> }}
      />
      <Tab.Screen
        name="Sermons"
        component={MediaEventsScreen}
        options={{ title: 'Sermons', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>📖</Text> }}
      />
      <Tab.Screen
        name="Fellowship"
        component={FellowshipChatScreen}
        options={{ title: 'Fellowship', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>💬</Text> }}
      />
    </Tab.Navigator>
  );
}
