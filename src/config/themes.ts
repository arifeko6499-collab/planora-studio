import { PlannerModuleId, ThemePreset, ThemeId } from '../types/planner';

export const HERO_IMAGE = '/src/assets/images/hero_planner_flatlay_1798001845849.jpg';

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'minimal-editorial',
    paperBg: '#FFFFFF',
    coverBg: '#F4F2ED',
    coverText: '#141413',
    ink: '#141413',
    muted: '#6B6A65',
    accent: '#5B5FEF',
    accentSoft: '#EEEEFF',
    line: '#E2E0D8',
    surfaceTint: '#FAF9F6',
    image: '/src/assets/images/showcase_minimal_editorial_1798001848351.jpg',
    isDarkCover: false,
    category: 'minimal',
  },
  {
    id: 'monochrome-ink',
    paperBg: '#FFFFFF',
    coverBg: '#FFFFFF',
    coverText: '#0F0F0E',
    ink: '#0F0F0E',
    muted: '#666663',
    accent: '#141413',
    accentSoft: '#F1F0EC',
    line: '#D6D5D0',
    surfaceTint: '#F8F8F6',
    isDarkCover: false,
    category: 'minimal',
  },
  {
    id: 'pastel-aesthetic',
    paperBg: '#FFFDFB',
    coverBg: '#F5EEFA',
    coverText: '#2A2233',
    ink: '#2A2233',
    muted: '#746A80',
    accent: '#9B6EE8',
    accentSoft: '#F2E9FE',
    line: '#E9DFF2',
    surfaceTint: '#FCF8FF',
    image: '/src/assets/images/showcase_pastel_desk_1798001846810.jpg',
    isDarkCover: false,
    category: 'vibrant',
  },
  {
    id: 'sakura-blush',
    paperBg: '#FFFCFC',
    coverBg: '#F9E6EA',
    coverText: '#3A2329',
    ink: '#3A2329',
    muted: '#82646D',
    accent: '#C95474',
    accentSoft: '#FDECEF',
    line: '#ECD8DD',
    surfaceTint: '#FEF6F8',
    isDarkCover: false,
    category: 'warm',
  },
  {
    id: 'terracotta-warm',
    paperBg: '#FFFDF9',
    coverBg: '#A64D36',
    coverText: '#FAF4EE',
    ink: '#2B1F1B',
    muted: '#786259',
    accent: '#C45B3F',
    accentSoft: '#F9ECE7',
    line: '#E6D8D1',
    surfaceTint: '#FAF5F0',
    isDarkCover: true,
    category: 'warm',
  },
  {
    id: 'espresso-craft',
    paperBg: '#FCF9F3',
    coverBg: '#3A2B23',
    coverText: '#F7EFE5',
    ink: '#2A1F1A',
    muted: '#716157',
    accent: '#9F6A43',
    accentSoft: '#F4EBE1',
    line: '#DFD4C7',
    surfaceTint: '#F6EFE6',
    isDarkCover: true,
    category: 'warm',
  },
  {
    id: 'botanical-sage',
    paperBg: '#FCFBF7',
    coverBg: '#2F4237',
    coverText: '#F4F5F0',
    ink: '#1F2B24',
    muted: '#5D6E64',
    accent: '#3F6A52',
    accentSoft: '#E6EFEA',
    line: '#D8DFD9',
    surfaceTint: '#F4F7F4',
    image: '/src/assets/images/showcase_botanical_sage_1798001846196.jpg',
    isDarkCover: true,
    category: 'botanical',
  },
  {
    id: 'ocean-mist',
    paperBg: '#FBFDFF',
    coverBg: '#1F3A4D',
    coverText: '#F1F6FA',
    ink: '#182A36',
    muted: '#5B707F',
    accent: '#2B7A9E',
    accentSoft: '#E5F2F8',
    line: '#D2E0E8',
    surfaceTint: '#F1F6FA',
    isDarkCover: true,
    category: 'botanical',
  },
  {
    id: 'lavender-cloud',
    paperBg: '#FDFCFF',
    coverBg: '#3B3561',
    coverText: '#F5F3FB',
    ink: '#24203B',
    muted: '#696285',
    accent: '#6E63D6',
    accentSoft: '#EEECFA',
    line: '#DDD9EE',
    surfaceTint: '#F5F3FC',
    isDarkCover: true,
    category: 'vibrant',
  },
  {
    id: 'retro-pop',
    paperBg: '#FFFDF7',
    coverBg: '#FACC15',
    coverText: '#141413',
    ink: '#141413',
    muted: '#5C5749',
    accent: '#FF6B57',
    accentSoft: '#FFEBE8',
    line: '#E6DFC8',
    surfaceTint: '#FFF9E8',
    isDarkCover: false,
    category: 'vibrant',
  },
  {
    id: 'dark-luxe',
    paperBg: '#FFFFFF',
    coverBg: '#141413',
    coverText: '#F8F7F4',
    ink: '#141413',
    muted: '#5F5E5B',
    accent: '#B8893D',
    accentSoft: '#F7F0E2',
    line: '#DDDAD2',
    surfaceTint: '#F8F7F4',
    image: '/src/assets/images/showcase_dark_luxe_1798001845840.jpg',
    isDarkCover: true,
    category: 'dark',
  },
  {
    id: 'corporate-clean',
    paperBg: '#FFFFFF',
    coverBg: '#112238',
    coverText: '#F5F7FA',
    ink: '#112238',
    muted: '#5B6B7F',
    accent: '#1D5FD6',
    accentSoft: '#E8F0FE',
    line: '#D8E0EB',
    surfaceTint: '#F4F7FB',
    isDarkCover: true,
    category: 'dark',
  },
];

export const ALL_MODULE_IDS: PlannerModuleId[] = [
  'daily',
  'weekly',
  'monthly',
  'habit',
  'budget',
  'meal',
  'fitness',
  'study',
  'wedding',
  'content',
  'gratitude',
  'todo',
];

export const FREE_ALLOWED_MODULES: PlannerModuleId[] = ['daily', 'weekly', 'habit'];

export const DEFAULT_CUSTOM_ACCENTS = [
  '#5B5FEF',
  '#FF6B57',
  '#10B981',
  '#F59E0B',
  '#112238',
  '#9B6EE8',
  '#3F6A52',
  '#C45B3F',
];

export function getThemePreset(themeId: ThemeId): ThemePreset {
  return THEME_PRESETS.find((t) => t.id === themeId) ?? THEME_PRESETS[0];
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const PAPER_DIMENSIONS_MM = {
  A4: { width: 210, height: 297 },
  A5: { width: 148, height: 210 },
  LETTER: { width: 215.9, height: 279.4 },
};
