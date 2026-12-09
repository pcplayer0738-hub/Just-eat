import { useColorScheme } from 'react-native';

export const brand = { name: 'Just Eat ¹⁸', primary: '#F2480A', primarySoft: '#FFE3CF', accent: '#FF8A00', dark: '#1A1210' };
export const light = { bg: '#FFF7EF', card: '#FFFFFF', text: '#1D1410', muted: '#7D6B62', border: '#F0DCCD', primary: brand.primary, soft: brand.primarySoft, success: '#1F9D55', danger: '#D93025' };
export const dark: typeof light = { bg: '#17100D', card: '#271B16', text: '#FBEEE6', muted: '#B8A398', border: '#43302A', primary: '#FF6A2B', soft: '#44291D', success: '#3DDC84', danger: '#FF6B5E' };
export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 10, md: 16, lg: 22, pill: 999 };
