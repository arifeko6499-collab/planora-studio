import { PlannerConfig, PreviewPage } from '../types/planner';
import { TRANSLATIONS } from '../i18n/translations';

export function buildPreviewPages(config: PlannerConfig): PreviewPage[] {
  const dict = TRANSLATIONS[config.contentLocale];
  const pages: PreviewPage[] = [];
  let pageNum = 1;
  let sectionNum = 1;

  if (config.extras.cover) {
    pages.push({
      id: 'cover',
      kind: 'cover',
      title: config.title || (config.contentLocale === 'id' ? 'Buku Planner' : 'Planner Book'),
      sectionNumber: 0,
      pageNumber: pageNum++,
    });
  }

  if (config.extras.toc) {
    pages.push({
      id: 'toc',
      kind: 'toc',
      title: dict.plannerContent.tocTitle,
      sectionNumber: 0,
      pageNumber: pageNum++,
    });
  }

  for (const modId of config.selectedModules) {
    pages.push({
      id: `mod-${modId}`,
      kind: 'module',
      moduleId: modId,
      title: dict.modules[modId].name,
      sectionNumber: sectionNum++,
      pageNumber: pageNum++,
    });
  }

  if (config.extras.notes) {
    pages.push({
      id: 'notes',
      kind: 'notes',
      title: dict.plannerContent.notesTitle,
      sectionNumber: sectionNum++,
      pageNumber: pageNum++,
    });
  }

  return pages;
}

export function getMonthCalendarCells(year: number, monthIndex: number, startDay: 'monday' | 'sunday'): (number | null)[] {
  const firstDay = new Date(year, monthIndex, 1).getDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const offset = startDay === 'monday' ? (firstDay === 0 ? 6 : firstDay - 1) : firstDay;
  const cells: (number | null)[] = [];

  for (let i = 0; i < offset; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(d);
  }
  while (cells.length < 35) {
    cells.push(null);
  }
  if (cells.length > 35 && cells.length < 42) {
    while (cells.length < 42) {
      cells.push(null);
    }
  }
  return cells;
}

export function createDefaultConfig(locale: 'en' | 'id'): PlannerConfig {
  return {
    title: locale === 'id' ? 'Planner Fokus 2027' : '2027 Focus Planner',
    subtitle:
      locale === 'id'
        ? 'Jadwal Harian, Kebiasaan & Anggaran Terpadu'
        : 'Daily Structure, Habits & Mindful Budgeting',
    brandName: locale === 'id' ? 'Karya Ruang Studio' : 'Planora Studio Goods',
    year: 2027,
    monthIndex: 0,
    contentLocale: locale,
    themeId: 'minimal-editorial',
    customAccent: null,
    fontStyle: 'editorial',
    paperSize: 'A4',
    orientation: 'portrait',
    startDay: 'monday',
    selectedModules: ['daily', 'weekly', 'habit'],
    extras: {
      cover: true,
      toc: true,
      dailyQuote: true,
      notes: true,
    },
    customBackground: {
      enabled: false,
      dataUrl: null,
      fileName: '',
      placement: 'both',
      fit: 'cover',
      coverOpacity: 85,
      innerOpacity: 16,
      blur: 0,
      overlayTint: 'light',
      extractedPalette: [],
      recentPhotos: [],
    },
    brandLogo: {
      dataUrl: null,
      fileName: '',
      handleText: '',
      placement: 'cover_footer',
      align: 'right',
      size: 42,
      opacity: 90,
    },
  };
}
