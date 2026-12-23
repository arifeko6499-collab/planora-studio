import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  Palette,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
  ZoomIn,
  ZoomOut,
  Eye,
  Layers,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ALL_MODULE_IDS,
  DEFAULT_CUSTOM_ACCENTS,
  FREE_ALLOWED_MODULES,
  THEME_PRESETS,
} from '../config/themes';
import { TRANSLATIONS, TranslationDict } from '../i18n/translations';
import {
  FontStyle,
  Locale,
  Orientation,
  PaperSize,
  PlannerConfig,
  PlannerModuleId,
  PreviewPage,
  StartDay,
  ThemeCategory,
  UserPlan,
} from '../types/planner';
import { PlannerPageRenderer } from './PlannerPageRenderer';
import { DesignMediaControls } from './DesignMediaControls';

interface StudioViewProps {
  t: TranslationDict;
  config: PlannerConfig;
  pages: PreviewPage[];
  onChangeConfig: (updater: (prev: PlannerConfig) => PlannerConfig) => void;
  userPlan: UserPlan;
  onRequestUpgrade: () => void;
  onRequestStudioUpgrade: () => void;
  onSaveDraft: () => void;
  onOpenExport: () => void;
}

type ControlTab = 'content' | 'design' | 'pages';

export const StudioView: React.FC<StudioViewProps> = ({
  t,
  config,
  pages,
  onChangeConfig,
  userPlan,
  onRequestUpgrade,
  onRequestStudioUpgrade,
  onSaveDraft,
  onOpenExport,
}) => {
  const [controlTab, setControlTab] = useState<ControlTab>('content');
  const [mobileMode, setMobileMode] = useState<'controls' | 'preview'>('controls');
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [zoom, setZoom] = useState(0.88);
  const [savedNotice, setSavedNotice] = useState(false);
  const [themeFilter, setThemeFilter] = useState<'all' | ThemeCategory>('all');

  const filteredThemes =
    themeFilter === 'all'
      ? THEME_PRESETS
      : THEME_PRESETS.filter((preset) => preset.category === themeFilter);

  const isUnlocked = userPlan !== 'free';
  const showWatermark = userPlan === 'free';
  const monthNames = TRANSLATIONS[config.contentLocale].plannerContent.months;

  useEffect(() => {
    if (activePageIdx >= pages.length) {
      setActivePageIdx(Math.max(0, pages.length - 1));
    }
  }, [pages.length, activePageIdx]);

  const toggleModule = (modId: PlannerModuleId) => {
    const allowed = isUnlocked || FREE_ALLOWED_MODULES.includes(modId);
    if (!allowed) {
      onRequestUpgrade();
      return;
    }
    onChangeConfig((prev) => {
      const exists = prev.selectedModules.includes(modId);
      const next = exists
        ? prev.selectedModules.filter((id) => id !== modId)
        : [...prev.selectedModules, modId];
      return { ...prev, selectedModules: next };
    });
  };

  const moveModule = (index: number, delta: number) => {
    onChangeConfig((prev) => {
      const next = [...prev.selectedModules];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, selectedModules: next };
    });
  };

  const removeModule = (modId: PlannerModuleId) => {
    onChangeConfig((prev) => ({
      ...prev,
      selectedModules: prev.selectedModules.filter((id) => id !== modId),
    }));
  };

  const handleSave = () => {
    onSaveDraft();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const safePageIdx = pages.length > 0 ? Math.min(activePageIdx, pages.length - 1) : 0;
  const currentPage = pages[safePageIdx];

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col lg:flex-row pb-16 lg:pb-0">
      {/* Mobile Controls vs Preview Toggle Bar */}
      <div className="lg:hidden sticky top-16 z-20 px-4 py-2.5 bg-[#F8F7F4]/95 dark:bg-[#0F0F0E]/95 backdrop-blur-md border-b border-[#E3E1D9] dark:border-[#2E2E2B] flex items-center gap-2">
        <div className="flex-1 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F0EFEA] dark:bg-[#181817]">
          <button
            type="button"
            onClick={() => setMobileMode('controls')}
            className={`py-2 text-xs font-bold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileMode === 'controls'
                ? 'bg-white dark:bg-[#222220] text-[#141413] dark:text-white shadow-sm'
                : 'text-[#5C5B57] dark:text-[#A1A09A]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {t.studio.sidebarTitle}
          </button>
          <button
            type="button"
            onClick={() => setMobileMode('preview')}
            className={`py-2 text-xs font-bold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileMode === 'preview'
                ? 'bg-white dark:bg-[#222220] text-[#141413] dark:text-white shadow-sm'
                : 'text-[#5C5B57] dark:text-[#A1A09A]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {t.studio.tabPreview} ({pages.length})
          </button>
        </div>
        <button
          type="button"
          onClick={onOpenExport}
          className="h-10 px-3.5 rounded-xl btn-tactile-primary text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          PDF
        </button>
      </div>

      {/* Left Controls Sidebar */}
      <aside
        className={`${
          mobileMode === 'controls' ? 'flex' : 'hidden'
        } lg:flex flex-col w-full lg:w-[400px] xl:w-[430px] shrink-0 border-r-[1.5px] border-[#1C1C1A]/20 dark:border-[#2E2E2B] bg-white dark:bg-[#141413] lg:h-[calc(100vh-64px)] lg:sticky lg:top-16`}
      >
        {/* Tabs header */}
        <div className="p-4 border-b border-[#E3E1D9] dark:border-[#2E2E2B]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h1 className="text-base font-extrabold text-[#141413] dark:text-[#F4F3EF]">
              {t.studio.sidebarTitle}
            </h1>
            <button
              type="button"
              onClick={handleSave}
              className="btn-tactile-sm bg-[#F8F7F4] dark:bg-[#222220] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#141413] dark:text-[#F4F3EF] cursor-pointer"
            >
              {savedNotice ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5 text-[#10B981]" />
                  {t.studio.draftSaved}
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  {t.studio.saveDraft}
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F0EFEA] dark:bg-[#1E1E1C]">
            {(
              [
                { id: 'content', label: t.studio.tabContent, icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
                { id: 'design', label: t.studio.tabDesign, icon: <Palette className="w-3.5 h-3.5" /> },
                { id: 'pages', label: t.studio.tabPages, icon: <Layers className="w-3.5 h-3.5" /> },
              ] as { id: ControlTab; label: string; icon: React.ReactNode }[]
            ).map((tab) => {
              const active = controlTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setControlTab(tab.id)}
                  className={`relative py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    active ? 'text-[#141413] dark:text-white' : 'text-[#5C5B57] dark:text-[#A1A09A]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="studio-sidebar-tab"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-[#2A2A27] shadow-sm"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {tab.icon}
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable control body */}
        <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-5">
          {controlTab === 'content' && (
            <>
              {/* Quick Cover Theme Picker directly inside Setup */}
              <div className="p-3.5 rounded-2xl border-[1.5px] border-[#262623]/20 dark:border-[#353531] bg-[#F6F5F0] dark:bg-[#1A1A18]">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-bold text-[#141413] dark:text-[#F4F3EF]">
                    {t.studio.themeQuickPick}
                  </span>
                  <button
                    type="button"
                    onClick={() => setControlTab('design')}
                    className="text-[11px] font-bold text-[#5B5FEF] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    {t.studio.themeSeeAll} →
                  </button>
                </div>
                <div className="grid grid-cols-6 gap-2">
                  {THEME_PRESETS.slice(0, 6).map((preset) => {
                    const active = config.themeId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={t.themes[preset.id].name}
                        aria-label={t.themes[preset.id].name}
                        onClick={() =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            themeId: preset.id,
                            customAccent: null,
                          }))
                        }
                        className={`relative h-9 rounded-lg border-[1.5px] overflow-hidden transition-transform cursor-pointer ${
                          active
                            ? 'border-[#141413] dark:border-white -translate-y-0.5 shadow-[0_2px_0_#141413] dark:shadow-[0_2px_0_#5B5FEF]'
                            : 'border-[#141413]/25 dark:border-white/20 hover:-translate-y-0.5'
                        }`}
                        style={{ backgroundColor: preset.coverBg }}
                      >
                        <span
                          className="absolute bottom-0 left-0 right-0 h-2"
                          style={{ backgroundColor: preset.accent }}
                        />
                        {active && (
                          <span
                            className="absolute inset-0 flex items-center justify-center pb-1.5"
                            style={{ color: preset.isDarkCover ? '#FFFFFF' : '#141413' }}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 text-[11px] font-medium text-[#5C5B57] dark:text-[#A6A59E] truncate">
                  {t.themes[config.themeId].name}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1">
                    {t.studio.plannerTitle}
                  </label>
                  <input
                    type="text"
                    value={config.title}
                    onChange={(e) => onChangeConfig((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder={t.studio.plannerTitlePlaceholder}
                    className="w-full h-10 px-3 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-[#F8F7F4] dark:bg-[#1E1E1C] text-sm text-[#141413] dark:text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#5B5FEF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1">
                    {t.studio.plannerSubtitle}
                  </label>
                  <input
                    type="text"
                    value={config.subtitle}
                    onChange={(e) => onChangeConfig((prev) => ({ ...prev, subtitle: e.target.value }))}
                    placeholder={t.studio.plannerSubtitlePlaceholder}
                    className="w-full h-10 px-3 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-[#F8F7F4] dark:bg-[#1E1E1C] text-sm text-[#141413] dark:text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#5B5FEF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1">
                    {t.studio.brandName}
                  </label>
                  <input
                    type="text"
                    value={config.brandName}
                    onChange={(e) => onChangeConfig((prev) => ({ ...prev, brandName: e.target.value }))}
                    placeholder={t.studio.brandNamePlaceholder}
                    className="w-full h-10 px-3 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-[#F8F7F4] dark:bg-[#1E1E1C] text-sm text-[#141413] dark:text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#5B5FEF]"
                  />
                </div>
              </div>

              {/* Independent planner content language */}
              <div className="pt-4 border-t border-[#E3E1D9] dark:border-[#2E2E2B]">
                <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1.5">
                  {t.studio.contentLanguage}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['en', 'id'] as Locale[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onChangeConfig((prev) => ({ ...prev, contentLocale: code }))}
                      className={`h-9 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                        config.contentLocale === code
                          ? 'border-[#5B5FEF] bg-[#5B5FEF] text-white'
                          : 'border-[#E3E1D9] dark:border-[#2E2E2B] text-[#141413] dark:text-[#F4F3EF] hover:bg-[#F0EFEA] dark:hover:bg-[#222220]'
                      }`}
                    >
                      {code === 'en' ? 'English' : 'Bahasa Indonesia'}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#5C5B57] dark:text-[#A1A09A] mt-1.5 leading-relaxed">
                  {t.studio.contentLanguageHint}
                </p>
              </div>

              {/* Date range */}
              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#E3E1D9] dark:border-[#2E2E2B]">
                <div>
                  <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1">
                    {t.studio.month}
                  </label>
                  <select
                    value={config.monthIndex}
                    onChange={(e) => onChangeConfig((prev) => ({ ...prev, monthIndex: Number(e.target.value) }))}
                    className="w-full h-10 px-2.5 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-[#F8F7F4] dark:bg-[#1E1E1C] text-sm text-[#141413] dark:text-[#F4F3EF]"
                  >
                    {monthNames.map((m, idx) => (
                      <option key={m} value={idx}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1">
                    {t.studio.year}
                  </label>
                  <input
                    type="number"
                    min={2024}
                    max={2035}
                    value={config.year}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({ ...prev, year: Number(e.target.value) || 2027 }))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-[#F8F7F4] dark:bg-[#1E1E1C] text-sm font-mono-nums text-[#141413] dark:text-[#F4F3EF]"
                  />
                </div>
              </div>

              {/* Paper size, orientation, start day */}
              <div className="space-y-3 pt-4 border-t border-[#E3E1D9] dark:border-[#2E2E2B]">
                <div>
                  <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1.5">
                    {t.studio.paperSize}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['A4', 'A5', 'LETTER'] as PaperSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => onChangeConfig((prev) => ({ ...prev, paperSize: sz }))}
                        className={`h-9 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                          config.paperSize === sz
                            ? 'border-[#141413] dark:border-[#5B5FEF] bg-[#141413] dark:bg-[#5B5FEF] text-white'
                            : 'border-[#E3E1D9] dark:border-[#2E2E2B] text-[#141413] dark:text-[#F4F3EF]'
                        }`}
                      >
                        {sz === 'LETTER' ? 'US Letter' : sz}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1.5">
                      {t.studio.orientation}
                    </label>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F0EFEA] dark:bg-[#1E1E1C]">
                      {(['portrait', 'landscape'] as Orientation[]).map((ori) => (
                        <button
                          key={ori}
                          type="button"
                          onClick={() => onChangeConfig((prev) => ({ ...prev, orientation: ori }))}
                          className={`py-1.5 rounded-md text-[11px] font-bold cursor-pointer ${
                            config.orientation === ori
                              ? 'bg-white dark:bg-[#2A2A27] text-[#141413] dark:text-white shadow-sm'
                              : 'text-[#5C5B57] dark:text-[#A1A09A]'
                          }`}
                        >
                          {ori === 'portrait' ? t.studio.portrait : t.studio.landscape}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1.5">
                      {t.studio.startDay}
                    </label>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F0EFEA] dark:bg-[#1E1E1C]">
                      {(['monday', 'sunday'] as StartDay[]).map((sd) => (
                        <button
                          key={sd}
                          type="button"
                          onClick={() => onChangeConfig((prev) => ({ ...prev, startDay: sd }))}
                          className={`py-1.5 rounded-md text-[11px] font-bold cursor-pointer ${
                            config.startDay === sd
                              ? 'bg-white dark:bg-[#2A2A27] text-[#141413] dark:text-white shadow-sm'
                              : 'text-[#5C5B57] dark:text-[#A1A09A]'
                          }`}
                        >
                          {sd === 'monday' ? t.studio.monday : t.studio.sunday}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {controlTab === 'design' && (
            <>
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="text-xs font-bold text-[#141413] dark:text-[#F4F3EF]">
                    {t.studio.themePresets}
                  </div>
                  <span className="text-[11px] font-mono-nums text-[#5C5B57] dark:text-[#A6A59E]">
                    {filteredThemes.length}
                  </span>
                </div>

                {/* Theme category filter tabs */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {(['all', 'minimal', 'warm', 'botanical', 'dark', 'vibrant'] as const).map((cat) => {
                    const active = themeFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setThemeFilter(cat)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#141413] dark:bg-[#5B5FEF] text-white border-[1.5px] border-[#141413] dark:border-[#5B5FEF] shadow-[0_2px_0_rgba(20,20,19,0.35)]'
                            : 'bg-[#F6F5F0] dark:bg-[#1E1E1C] text-[#5C5B57] dark:text-[#A6A59E] border border-[#DEDBD2] dark:border-[#32322F] hover:text-[#141413] dark:hover:text-white'
                        }`}
                      >
                        {t.studio.themeCategories[cat]}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {filteredThemes.map((preset) => {
                    const active = config.themeId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            themeId: preset.id,
                            customAccent: null,
                          }))
                        }
                        className={`p-3 rounded-xl text-left transition-all cursor-pointer relative ${
                          active
                            ? 'border-[1.5px] border-[#141413] dark:border-[#7377FF] bg-[#5B5FEF]/8 dark:bg-[#5B5FEF]/15 shadow-[0_3px_0_#141413] dark:shadow-[0_3px_0_#5B5FEF] -translate-y-0.5'
                            : 'border-[1.5px] border-[#DEDBD2] dark:border-[#2E2E2B] bg-white dark:bg-[#181816] hover:border-[#141413]/50 dark:hover:border-[#5B5FEF]/60 hover:-translate-y-0.5'
                        }`}
                      >
                        {/* Mini cover preview swatch */}
                        <div
                          className="h-12 rounded-lg border border-black/10 p-2 flex flex-col justify-between mb-2 relative overflow-hidden"
                          style={{ backgroundColor: preset.coverBg, color: preset.coverText }}
                        >
                          <div className="w-6 h-1 rounded-full" style={{ backgroundColor: preset.accent }} />
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-bold tracking-wider opacity-85">2027</span>
                            <span
                              className="w-3.5 h-3.5 rounded-sm border border-black/15"
                              style={{ backgroundColor: preset.paperBg }}
                            />
                          </div>
                        </div>
                        <div className="flex items-start justify-between gap-1">
                          <div className="text-xs font-bold text-[#141413] dark:text-[#F4F3EF] leading-tight">
                            {t.themes[preset.id].name}
                          </div>
                          {active && (
                            <Check className="w-3.5 h-3.5 text-[#5B5FEF] shrink-0 stroke-[2.5]" />
                          )}
                        </div>
                        <div className="text-[10.5px] text-[#5C5B57] dark:text-[#A6A59E] mt-0.5 leading-snug line-clamp-2">
                          {t.themes[preset.id].desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-[#E3E1D9] dark:border-[#2E2E2B]">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF]">
                    {t.studio.customAccent}
                  </label>
                  {config.customAccent && (
                    <button
                      type="button"
                      onClick={() => onChangeConfig((prev) => ({ ...prev, customAccent: null }))}
                      className="text-[11px] font-semibold text-[#5B5FEF] cursor-pointer"
                    >
                      {t.studio.resetAccent}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {DEFAULT_CUSTOM_ACCENTS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={hex}
                      onClick={() => onChangeConfig((prev) => ({ ...prev, customAccent: hex }))}
                      className={`w-7 h-7 rounded-full border border-black/10 transition-transform cursor-pointer ${
                        config.customAccent === hex ? 'scale-110 ring-2 ring-offset-2 ring-[#141413] dark:ring-white' : ''
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <label className="w-7 h-7 rounded-full border border-dashed border-[#5C5B57] flex items-center justify-center text-xs cursor-pointer overflow-hidden">
                    <input
                      type="color"
                      value={config.customAccent || '#5B5FEF'}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({ ...prev, customAccent: e.target.value }))
                      }
                      className="w-10 h-10 -m-2 cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E3E1D9] dark:border-[#2E2E2B]">
                <div className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-2">
                  {t.studio.fontStyle}
                </div>
                <div className="space-y-2">
                  {(
                    [
                      { id: 'editorial', label: t.studio.fontEditorial, sample: 'font-editorial' },
                      { id: 'modern', label: t.studio.fontModern, sample: 'font-sans' },
                      { id: 'classic', label: t.studio.fontClassic, sample: 'font-editorial tracking-tight' },
                    ] as { id: FontStyle; label: string; sample: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onChangeConfig((prev) => ({ ...prev, fontStyle: f.id }))}
                      className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between cursor-pointer ${
                        config.fontStyle === f.id
                          ? 'border-[#5B5FEF] bg-[#5B5FEF]/8 dark:bg-[#5B5FEF]/15'
                          : 'border-[#E3E1D9] dark:border-[#2E2E2B]'
                      }`}
                    >
                      <span className={`text-base font-bold text-[#141413] dark:text-[#F4F3EF] ${f.sample}`}>
                        {f.label}
                      </span>
                      {config.fontStyle === f.id && <Check className="w-4 h-4 text-[#5B5FEF]" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Planner Background Photo, Auto Palette Extraction & Studio Reseller Logo */}
              <DesignMediaControls
                t={t}
                config={config}
                onChangeConfig={onChangeConfig}
                userPlan={userPlan}
                onRequestStudioUpgrade={onRequestStudioUpgrade}
              />
            </>
          )}

          {controlTab === 'pages' && (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF]">
                    {t.studio.modulesHeading}
                  </div>
                  <span className="text-[11px] font-mono-nums text-[#5C5B57] dark:text-[#A1A09A]">
                    {config.selectedModules.length}/12
                  </span>
                </div>
                <p className="text-[11px] text-[#5C5B57] dark:text-[#A1A09A] mt-0.5">
                  {t.studio.modulesHint}
                </p>

                {!isUnlocked && (
                  <div className="mt-2.5 p-2.5 rounded-xl bg-[#FACC15]/15 border border-[#FACC15]/40 text-[11px] text-[#141413] dark:text-[#F4F3EF] flex items-center justify-between gap-2">
                    <span>{t.studio.lockedFreeHint}</span>
                    <button
                      type="button"
                      onClick={onRequestUpgrade}
                      className="font-bold text-[#5B5FEF] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {t.studio.upgradeToUnlock}
                    </button>
                  </div>
                )}

                <div className="mt-3 grid grid-cols-1 gap-1.5">
                  {ALL_MODULE_IDS.map((modId) => {
                    const selected = config.selectedModules.includes(modId);
                    const locked = !isUnlocked && !FREE_ALLOWED_MODULES.includes(modId);
                    return (
                      <button
                        key={modId}
                        type="button"
                        onClick={() => toggleModule(modId)}
                        className={`w-full px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#5B5FEF] bg-[#5B5FEF]/8 dark:bg-[#5B5FEF]/15'
                            : 'border-[#E3E1D9] dark:border-[#2E2E2B] hover:border-[#5B5FEF]/40'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#141413] dark:text-[#F4F3EF] truncate">
                            {t.modules[modId].name}
                          </div>
                          <div className="text-[11px] text-[#5C5B57] dark:text-[#A1A09A] truncate">
                            {t.modules[modId].tag}
                          </div>
                        </div>
                        {locked ? (
                          <Lock className="w-3.5 h-3.5 text-[#5C5B57] shrink-0" />
                        ) : selected ? (
                          <span className="w-5 h-5 rounded-md bg-[#5B5FEF] text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </span>
                        ) : (
                          <span className="w-5 h-5 rounded-md border border-[#E3E1D9] dark:border-[#2E2E2B] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Extras toggles */}
              <div className="pt-4 border-t border-[#E3E1D9] dark:border-[#2E2E2B]">
                <div className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-2">
                  {t.studio.extrasHeading}
                </div>
                <div className="space-y-2">
                  {(
                    [
                      { key: 'cover', label: t.studio.extraCover },
                      { key: 'toc', label: t.studio.extraToc },
                      { key: 'dailyQuote', label: t.studio.extraQuote },
                      { key: 'notes', label: t.studio.extraNotes },
                    ] as const
                  ).map((item) => {
                    const checked = config.extras[item.key];
                    return (
                      <label
                        key={item.key}
                        className="flex items-center justify-between gap-2 text-xs font-medium text-[#141413] dark:text-[#F4F3EF] cursor-pointer py-1"
                      >
                        <span>{item.label}</span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            onChangeConfig((prev) => ({
                              ...prev,
                              extras: { ...prev.extras, [item.key]: e.target.checked },
                            }))
                          }
                          className="w-4 h-4 accent-[#5B5FEF] rounded cursor-pointer"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Reorder active modules */}
              {config.selectedModules.length > 0 && (
                <div className="pt-4 border-t border-[#E3E1D9] dark:border-[#2E2E2B]">
                  <div className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-2">
                    {t.studio.pageOrderHeading}
                  </div>
                  <div className="space-y-1.5">
                    {config.selectedModules.map((modId, idx) => (
                      <div
                        key={modId}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E1C] border border-[#E3E1D9] dark:border-[#2E2E2B]"
                      >
                        <span className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] truncate">
                          {idx + 1}. {t.modules[modId].name}
                        </span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            aria-label={t.studio.moveUp}
                            disabled={idx === 0}
                            onClick={() => moveModule(idx, -1)}
                            className="p-1 text-[#5C5B57] hover:text-[#141413] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={t.studio.moveDown}
                            disabled={idx === config.selectedModules.length - 1}
                            onClick={() => moveModule(idx, 1)}
                            className="p-1 text-[#5C5B57] hover:text-[#141413] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={t.studio.remove}
                            onClick={() => removeModule(modId)}
                            className="p-1 text-[#5C5B57] hover:text-[#FF6B57] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Export Bar */}
        <div className="p-4 border-t border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#141413]">
          {showWatermark && (
            <div className="text-[11px] text-[#5C5B57] dark:text-[#A1A09A] mb-2">
              {t.studio.freeWatermarkNote}
            </div>
          )}
          <button
            type="button"
            disabled={pages.length === 0}
            onClick={onOpenExport}
            className="w-full h-11 rounded-xl btn-tactile-primary text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {t.studio.exportBtn} ({pages.length}p)
          </button>
        </div>
      </aside>

      {/* Right Live Paper Preview Desk */}
      <main
        className={`${
          mobileMode === 'preview' ? 'flex' : 'hidden'
        } lg:flex flex-1 flex-col desk-grid bg-[#F0EFEA] dark:bg-[#0D0D0C] min-h-[calc(100vh-120px)] lg:min-h-[calc(100vh-64px)]`}
      >
        {/* Preview toolbar */}
        <div className="px-4 sm:px-6 py-3 border-b border-[#E3E1D9] dark:border-[#2E2E2B] bg-[#F8F7F4]/90 dark:bg-[#141413]/90 backdrop-blur-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={t.studio.prevPage}
              disabled={safePageIdx === 0 || pages.length === 0}
              onClick={() => setActivePageIdx(Math.max(0, safePageIdx - 1))}
              className="w-8 h-8 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#1E1E1C] flex items-center justify-center text-[#141413] dark:text-[#F4F3EF] disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono-nums font-semibold text-[#141413] dark:text-[#F4F3EF] min-w-[78px] text-center">
              {pages.length > 0 ? safePageIdx + 1 : 0} {t.studio.pageOf} {pages.length}
            </span>
            <button
              type="button"
              aria-label={t.studio.nextPage}
              disabled={safePageIdx >= pages.length - 1 || pages.length === 0}
              onClick={() => setActivePageIdx(Math.min(pages.length - 1, safePageIdx + 1))}
              className="w-8 h-8 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#1E1E1C] flex items-center justify-center text-[#141413] dark:text-[#F4F3EF] disabled:opacity-35 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {currentPage && (
              <span className="hidden sm:inline text-xs font-semibold text-[#5C5B57] dark:text-[#A1A09A] ml-2 truncate max-w-[200px]">
                {currentPage.title}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label={t.studio.zoomOut}
              onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
              className="w-8 h-8 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#1E1E1C] flex items-center justify-center text-[#141413] dark:text-[#F4F3EF] cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono-nums w-11 text-center text-[#141413] dark:text-[#F4F3EF]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label={t.studio.zoomIn}
              onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
              className="w-8 h-8 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#1E1E1C] flex items-center justify-center text-[#141413] dark:text-[#F4F3EF] cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label={t.studio.fitView}
              onClick={() => setZoom(0.88)}
              className="w-8 h-8 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#1E1E1C] flex items-center justify-center text-[#141413] dark:text-[#F4F3EF] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Paper stage */}
        <div className="flex-1 overflow-auto studio-scroll p-6 sm:p-10 flex flex-col items-center">
          {!currentPage ? (
            <div className="my-auto text-center max-w-sm bg-white dark:bg-[#181817] border border-[#E3E1D9] dark:border-[#2E2E2B] rounded-2xl p-8">
              <h3 className="text-lg font-bold text-[#141413] dark:text-[#F4F3EF]">
                {t.studio.emptyPagesTitle}
              </h3>
              <p className="text-sm text-[#5C5B57] dark:text-[#A1A09A] mt-2">
                {t.studio.emptyPagesDesc}
              </p>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    selectedModules: ['daily', 'weekly', 'habit'],
                    extras: { ...prev.extras, cover: true, toc: true },
                  }))
                }
                className="mt-5 px-5 py-2.5 rounded-xl bg-[#5B5FEF] text-white text-xs font-bold cursor-pointer"
              >
                {t.studio.addStarterBtn}
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center w-full">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${currentPage.id}-${config.themeId}-${config.contentLocale}-${config.orientation}-${config.paperSize}-${config.customBackground?.enabled}-${config.customBackground?.placement}-${config.customBackground?.dataUrl ? 'bg' : 'nobg'}`}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -18 }}
                  transition={{ duration: 0.2 }}
                  style={{ marginBottom: `${zoom < 1 ? -(1 - zoom) * 180 : 24}px` }}
                >
                  <PlannerPageRenderer
                    config={config}
                    page={currentPage}
                    allPages={pages}
                    showWatermark={showWatermark}
                    allowBranding={userPlan === 'studio'}
                    scale={zoom}
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Bottom quick page strip */}
        {pages.length > 0 && (
          <div className="px-4 py-3 border-t border-[#E3E1D9] dark:border-[#2E2E2B] bg-[#F8F7F4]/90 dark:bg-[#141413]/90 backdrop-blur-sm overflow-x-auto studio-scroll">
            <div className="flex items-center gap-2 w-max mx-auto">
              {pages.map((pg, idx) => (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => setActivePageIdx(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    idx === safePageIdx
                      ? 'bg-[#141413] dark:bg-[#5B5FEF] text-white'
                      : 'bg-white dark:bg-[#1E1E1C] border border-[#E3E1D9] dark:border-[#2E2E2B] text-[#5C5B57] dark:text-[#A1A09A] hover:text-[#141413] dark:hover:text-white'
                  }`}
                >
                  <span className="font-mono-nums mr-1 opacity-75">{pg.pageNumber}.</span>
                  {pg.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
