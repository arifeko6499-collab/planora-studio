export type Locale = 'en' | 'id';
export type Currency = 'USD' | 'IDR';
export type PaperSize = 'A4' | 'A5' | 'LETTER';
export type Orientation = 'portrait' | 'landscape';
export type StartDay = 'monday' | 'sunday';
export type FontStyle = 'editorial' | 'modern' | 'classic';
export type UserPlan = 'free' | 'pro' | 'studio';
export type PaidTier = 'pro' | 'studio';
export type AppView = 'landing' | 'studio' | 'pricing' | 'legal';

export type PlannerModuleId =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'habit'
  | 'budget'
  | 'meal'
  | 'fitness'
  | 'study'
  | 'wedding'
  | 'content'
  | 'gratitude'
  | 'todo';

export type ThemeCategory = 'minimal' | 'warm' | 'botanical' | 'dark' | 'vibrant';

export type ThemeId =
  | 'minimal-editorial'
  | 'pastel-aesthetic'
  | 'botanical-sage'
  | 'dark-luxe'
  | 'retro-pop'
  | 'corporate-clean'
  | 'terracotta-warm'
  | 'ocean-mist'
  | 'sakura-blush'
  | 'espresso-craft'
  | 'lavender-cloud'
  | 'monochrome-ink';

export interface ThemePreset {
  id: ThemeId;
  paperBg: string;
  coverBg: string;
  coverText: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
  line: string;
  surfaceTint: string;
  image?: string;
  isDarkCover: boolean;
  category: ThemeCategory;
}

export interface PlannerExtras {
  cover: boolean;
  toc: boolean;
  dailyQuote: boolean;
  notes: boolean;
}

export type BgPlacement = 'cover' | 'inner' | 'both' | 'header';
export type BgFit = 'cover' | 'contain' | 'tile';
export type BgOverlayTint = 'none' | 'light' | 'dark';
export type LogoPlacement = 'cover_footer' | 'cover' | 'footer';
export type LogoAlign = 'left' | 'center' | 'right';

export interface RecentPhoto {
  id: string;
  name: string;
  dataUrl: string;
}

export interface CustomBackgroundSettings {
  enabled: boolean;
  dataUrl: string | null;
  fileName: string;
  placement: BgPlacement;
  fit: BgFit;
  coverOpacity: number; // 5-100
  innerOpacity: number; // 5-100 (defaults low ~16% for print legibility)
  blur: number; // 0-10 px
  overlayTint: BgOverlayTint;
  extractedPalette: string[];
  recentPhotos: RecentPhoto[];
}

export interface BrandLogoSettings {
  dataUrl: string | null;
  fileName: string;
  handleText: string;
  placement: LogoPlacement;
  align: LogoAlign;
  size: number; // 24-88 px height
  opacity: number; // 15-100
}

export interface PlannerConfig {
  title: string;
  subtitle: string;
  brandName: string;
  year: number;
  monthIndex: number; // 0-11
  contentLocale: Locale;
  themeId: ThemeId;
  customAccent: string | null;
  fontStyle: FontStyle;
  paperSize: PaperSize;
  orientation: Orientation;
  startDay: StartDay;
  selectedModules: PlannerModuleId[];
  extras: PlannerExtras;
  customBackground: CustomBackgroundSettings;
  brandLogo: BrandLogoSettings;
}

export interface PreviewPage {
  id: string;
  kind: 'cover' | 'toc' | 'module' | 'notes';
  moduleId?: PlannerModuleId;
  title: string;
  sectionNumber: number;
  pageNumber: number;
}

export interface SavedDraft {
  id: string;
  name: string;
  updatedAt: string;
  config: PlannerConfig;
  pageCount: number;
}

export interface DownloadRecord {
  id: string;
  title: string;
  format: 'PDF' | 'DOCX' | 'BUNDLE';
  pageCount: number;
  downloadedAt: string;
  paperSize: PaperSize;
  contentLocale: Locale;
}


