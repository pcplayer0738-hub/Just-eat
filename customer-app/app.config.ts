import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Just Eat 18', slug: 'just-eat-18-customer', scheme: 'just-eat-18-customer', version: '1.0.0', orientation: 'portrait',
  userInterfaceStyle: 'automatic', newArchEnabled: true,
  ios: { bundleIdentifier: 'in.justeat18.customer', supportsTablet: false, config: { googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY } },
    android: { package: 'in.justeat18.customer', config: { googleMaps: { apiKey: process.env.GOOGLE_MAPS_API_KEY } } },
  plugins: ['expo-router', ['expo-location', { locationWhenInUsePermission: 'Allow Just Eat 18 to use your location for delivery.' }]],
  experiments: { typedRoutes: true },
};
export default config;
