import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, space, useTheme } from '../constants/theme';

export const Screen = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => {
  const t = useTheme();
  return <SafeAreaView style={[{ flex: 1, backgroundColor: t.bg }, style]} edges={['top']}>{children}</SafeAreaView>;
};

export const Card = ({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) => {
  const t = useTheme();
  const body = [{ backgroundColor: t.card, borderRadius: radius.md, padding: space.md, marginBottom: space.md, shadowColor: '#7A3C14', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 }, style];
  return onPress ? <Pressable onPress={onPress} style={({ pressed }) => [...body, pressed && { transform: [{ scale: 0.98 }] }]}>{children}</Pressable> : <View style={body}>{children}</View>;
};

export const Button = ({ title, onPress, loading, disabled, variant = 'primary' }: { title: string; onPress: () => void; loading?: boolean; disabled?: boolean; variant?: 'primary' | 'soft' | 'danger' }) => {
  const t = useTheme();
  const bg = variant === 'primary' ? t.primary : variant === 'danger' ? t.danger : t.soft;
  return (
    <Pressable accessibilityRole="button" disabled={disabled || loading} onPress={onPress}
      style={({ pressed }) => ({ backgroundColor: bg, opacity: disabled ? 0.5 : 1, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', marginVertical: 4, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      {loading ? <ActivityIndicator color={variant === 'soft' ? t.primary : '#fff'} /> : <Text style={{ color: variant === 'soft' ? t.primary : '#fff', fontWeight: '700', fontSize: 16 }}>{title}</Text>}
    </Pressable>
  );
};

export const H1 = ({ children }: { children: React.ReactNode }) => <Text style={{ fontSize: 26, fontWeight: '800', color: useTheme().text, marginVertical: space.sm }}>{children}</Text>;
export const Muted = ({ children, style }: { children: React.ReactNode; style?: object }) => <Text style={[{ color: useTheme().muted, fontSize: 13 }, style]}>{children}</Text>;

export const Badge = ({ text, tone = 'primary' }: { text: string; tone?: 'primary' | 'success' | 'danger' }) => {
  const t = useTheme();
  const c = tone === 'success' ? t.success : tone === 'danger' ? t.danger : t.primary;
  return <View style={{ backgroundColor: t.soft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }}><Text style={{ color: c, fontWeight: '600', fontSize: 12 }}>{text}</Text></View>;
};

export const Skeleton = ({ height = 72, style }: { height?: number; style?: StyleProp<ViewStyle> }) => {
  const t = useTheme(); const o = useRef(new Animated.Value(0.4)).current;
  useEffect(() => { Animated.loop(Animated.sequence([Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: true }), Animated.timing(o, { toValue: 0.4, duration: 700, useNativeDriver: true })])).start(); }, [o]);
  return <Animated.View style={[{ height, borderRadius: radius.md, backgroundColor: t.border, opacity: o, marginBottom: space.md }, style]} />;
};
export const SkeletonList = ({ n = 4 }: { n?: number }) => <View>{Array.from({ length: n }, (_, i) => <Skeleton key={i} />)}</View>;

export const EmptyState = ({ icon = '🍽️', title, hint }: { icon?: string; title: string; hint?: string }) => (
  <View style={{ alignItems: 'center', padding: space.xl * 1.5 }}><Text style={{ fontSize: 54 }}>{icon}</Text><Text style={{ fontWeight: '700', fontSize: 17, color: useTheme().text, marginTop: 8 }}>{title}</Text>{hint ? <Muted style={{ textAlign: 'center', marginTop: 4 }}>{hint}</Muted> : null}</View>
);
export const ErrorState = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <View style={{ alignItems: 'center', padding: space.xl }}><Text style={{ fontSize: 44 }}>⚠️</Text><Muted style={{ textAlign: 'center', marginVertical: 8 }}>{message}</Muted>{onRetry ? <Button title="Try again" variant="soft" onPress={onRetry} /> : null}</View>
);
export const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 10 }, between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' } });
