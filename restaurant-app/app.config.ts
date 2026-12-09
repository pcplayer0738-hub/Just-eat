import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Just Eat 18 Restaurant', slug: 'just-eat-18-restaurant', scheme: 'just-eat-18-restaurant', version: '1.0.0', orientation: 'portrait',
  userInterfaceStyle: 'automatic', newArchEnabled: true,
  ios: { bundleIdentifier: 'in.justeat18.restaurant', supportsTablet: false },
    android: { package: 'in.justeat18.restaurant' },
  plugins: ['expo-router', ['expo-location', { locationWhenInUsePermission: 'Allow Just Eat 18 to use your location for delivery.' }], ['expo-image-picker', { photosPermission: 'Allow photo access to add food pictures.' }]],
  experiments: { typedRoutes: true },
};
export default config;
