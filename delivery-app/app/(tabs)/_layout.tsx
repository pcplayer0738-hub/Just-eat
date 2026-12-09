import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@justeat/shared';

const icon = (n: keyof typeof Ionicons.glyphMap) => ({ color, size }: { color: string; size: number }) => <Ionicons name={n} size={size} color={color} />;
export default function TabsLayout() {
  const t = useTheme();
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: t.primary, tabBarStyle: { backgroundColor: t.card, borderTopColor: t.border, height: 64, paddingBottom: 8 } }}>
    <Tabs.Screen name="index" options={{ title: 'Deliveries', tabBarIcon: icon('bicycle') }} />
    <Tabs.Screen name="history" options={{ title: 'History', tabBarIcon: icon('time') }} />
    <Tabs.Screen name="earnings" options={{ title: 'Earnings', tabBarIcon: icon('wallet') }} />
    <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person') }} />
  </Tabs>;
}
