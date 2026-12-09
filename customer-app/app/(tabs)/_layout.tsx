import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@justeat/shared';

const icon = (n: keyof typeof Ionicons.glyphMap) => ({ color, size }: { color: string; size: number }) => <Ionicons name={n} size={size} color={color} />;
export default function TabsLayout() {
  const t = useTheme();
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: t.primary, tabBarStyle: { backgroundColor: t.card, borderTopColor: t.border, height: 64, paddingBottom: 8 } }}>
    <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home') }} />
    <Tabs.Screen name="search" options={{ title: 'Search', tabBarIcon: icon('search') }} />
    <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarIcon: icon('receipt') }} />
    <Tabs.Screen name="favorites" options={{ title: 'Saved', tabBarIcon: icon('heart') }} />
    <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person') }} />
  </Tabs>;
}
