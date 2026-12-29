import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckSquare,
  DollarSign,
  Dumbbell,
  GraduationCap,
  Heart,
  LayoutGrid,
  Megaphone,
  Repeat,
  Sun,
  Utensils,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { ALL_MODULE_IDS, FREE_ALLOWED_MODULES, HERO_IMAGE, THEME_PRESETS } from '../config/themes';
import { TranslationDict } from '../i18n/translations';
import { Locale, PlannerConfig, PlannerModuleId, ThemeId } from '../types/planner';
import { buildPreviewPages, createDefaultConfig } from '../utils/plannerBuilder';
import { PlannerPageRenderer } from './PlannerPageRenderer';
import { SalesSections } from './SalesSections';

interface LandingViewProps {
  t: TranslationDict;
  locale: Locale;
  onStartBuilding: (moduleId?: PlannerModuleId, themeId?: ThemeId) => void;
  onViewPricing: () => void;
  onOpenLegal?: () => void;
}

const MODULE_ICONS: Record<PlannerModuleId, React.ReactNode> = {
  daily: <Sun className="w-5 h-5" />,
  weekly: <LayoutGrid className="w-5 h-5" />,
  monthly: <Calendar className="w-5 h-5" />,
  habit: <Repeat className="w-5 h-5" />,
  budget: <DollarSign className="w-5 h-5" />,
  meal: <Utensils className="w-5 h-5" />,
  fitness: <Dumbbell className="w-5 h-5" />,
  study: <GraduationCap className="w-5 h-5" />,
  wedding: <Heart className="w-5 h-5" />,
  content: <Megaphone className="w-5 h-5" />,
  gratitude: <BookOpen className="w-5 h-5" />,
  todo: <CheckSquare className="w-5 h-5" />,
};

export const LandingView: React.FC<LandingViewProps> = ({
  t,
  locale,
  onStartBuilding,
  onViewPricing,
  onOpenLegal,
}) => {
  const [heroTheme, setHeroTheme] = useState<ThemeId>('minimal-editorial');
  const [heroContentLocale, setHeroContentLocale] = useState<Locale>(locale);
  const [heroPageIdx, setHeroPageIdx] = useState(0);

  const previewConfig: PlannerConfig = {
    ...createDefaultConfig(heroContentLocale),
    themeId: heroTheme,
    title:
      heroContentLocale === 'id'
        ? 'Buku Fokus 2027'
        : '2027 Focus Book',
    selectedModules: ['daily', 'weekly', 'habit'],
    extras: { cover: true, toc: false, dailyQuote: true, notes: false },
  };
  const previewPages = buildPreviewPages(previewConfig);
  const currentPreviewPage = previewPages[heroPageIdx % previewPages.length];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-16 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left copy column */}
          <div className="lg:col-span-6">
            <div className="text-xs sm:text-sm font-semibold text-[#5B5FEF]">
              {t.hero.kicker}
            </div>
            <h1
              className="mt-3 font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF] leading-[1.05]"
              style={{
                fontSize: 'clamp(2.4rem, 4.5vw, 4rem)',
                textWrap: 'balance',
              }}
            >
              {t.hero.headline}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#5C5B57] dark:text-[#A1A09A] leading-relaxed max-w-xl">
              {t.hero.subheadline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onStartBuilding(undefined, heroTheme)}
                className="h-12 px-6 rounded-xl btn-tactile-primary text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.hero.primaryCta}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onViewPricing}
                className="h-12 px-6 rounded-xl btn-tactile-secondary text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.hero.secondaryCta}
              </button>
            </div>

            {/* Quiet unboxed capability list */}
            <div className="mt-8 pt-6 border-t border-[#E3E1D9] dark:border-[#2E2E2B] grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-4 text-sm text-[#5C5B57] dark:text-[#A1A09A]">
              {t.hero.proofItems.map((item) => (
                <div key={item} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right interactive live mockup column */}
          <div className="lg:col-span-6">
            <div className="bento-card rounded-3xl bg-[#EEECE4] dark:bg-[#181816] p-4 sm:p-6 relative overflow-hidden">
              {/* Interactive mini toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#1C1C1A]/12 dark:border-[#2E2E2B]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#5C5B57] dark:text-[#A6A59E]">
                    {t.hero.liveThemeLabel}
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {THEME_PRESETS.slice(0, 8).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        title={t.themes[preset.id].name}
                        aria-label={t.themes[preset.id].name}
                        onClick={() => setHeroTheme(preset.id)}
                        className={`w-5 h-5 rounded-full border-[1.5px] transition-transform cursor-pointer ${
                          heroTheme === preset.id
                            ? 'scale-115 border-[#141413] dark:border-white ring-2 ring-[#5B5FEF] ring-offset-2 ring-offset-[#EEECE4] dark:ring-offset-[#181816]'
                            : 'border-black/20 hover:scale-110'
                        }`}
                        style={{ backgroundColor: preset.coverBg }}
                      />
                    ))}
                  </div>
                </div>
                <div className="inline-flex items-center p-0.5 rounded-lg bg-white dark:bg-[#222220] border border-[#E3E1D9] dark:border-[#2E2E2B]">
                  {(['en', 'id'] as Locale[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setHeroContentLocale(code)}
                      className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer ${
                        heroContentLocale === code
                          ? 'bg-[#141413] dark:bg-[#5B5FEF] text-white'
                          : 'text-[#5C5B57] dark:text-[#A1A09A]'
                      }`}
                    >
                      {code.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Floating live paper page + editorial photo inset */}
              <div className="relative h-[430px] sm:h-[460px] flex items-start justify-center overflow-hidden rounded-2xl desk-grid pt-4">
                <motion.div
                  key={`${heroTheme}-${heroContentLocale}-${heroPageIdx}`}
                  initial={{ opacity: 0, y: 12, rotate: -0.6 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                  className="origin-top"
                >
                  <PlannerPageRenderer
                    config={previewConfig}
                    page={currentPreviewPage}
                    allPages={previewPages}
                    showWatermark={false}
                    scale={0.6}
                  />
                </motion.div>

                {/* Page selector buttons */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-white/95 dark:bg-[#181817]/95 backdrop-blur-sm px-2 py-1.5 rounded-xl border border-[#E3E1D9] dark:border-[#2E2E2B] shadow-studio">
                  {previewPages.map((pg, idx) => (
                    <button
                      key={pg.id}
                      type="button"
                      onClick={() => setHeroPageIdx(idx)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        heroPageIdx === idx
                          ? 'bg-[#5B5FEF] text-white'
                          : 'text-[#5C5B57] dark:text-[#A1A09A] hover:text-[#141413] dark:hover:text-white'
                      }`}
                    >
                      {pg.kind === 'cover' ? (heroContentLocale === 'id' ? 'Sampul' : 'Cover') : pg.title.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-[#5C5B57] dark:text-[#A1A09A]">
                <span className="font-semibold text-[#141413] dark:text-[#F4F3EF]">
                  {t.hero.floatingCardTitle}
                </span>
                <span>{t.hero.floatingCardMeta}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Photography Feature Strip */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 rounded-3xl overflow-hidden border border-[#E3E1D9] dark:border-[#2E2E2B] bg-[#F0EFEA] dark:bg-[#181817] min-h-[280px]">
            <img
              src={HERO_IMAGE}
              alt="Editorial printed daily and weekly planners on warm linen desk"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            {THEME_PRESETS.filter((p) => p.image).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onStartBuilding(undefined, preset.id)}
                className="group relative rounded-2xl overflow-hidden border border-[#E3E1D9] dark:border-[#2E2E2B] bg-[#F0EFEA] dark:bg-[#181817] aspect-[4/3] lg:aspect-auto text-left cursor-pointer"
              >
                <img
                  src={preset.image}
                  alt={t.themes[preset.id].name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <div className="text-xs font-bold leading-tight">{t.themes[preset.id].name}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works — 3 steps */}
      <section className="border-y border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#141413]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold text-[#5B5FEF]">{t.howItWorks.kicker}</div>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF]">
              {t.howItWorks.title}
            </h2>
            <p className="mt-3 text-base text-[#5C5B57] dark:text-[#A1A09A]">
              {t.howItWorks.subtitle}
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.howItWorks.steps.map((step) => (
              <div
                key={step.num}
                className="bento-card rounded-2xl bg-[#F6F5F0] dark:bg-[#181816] p-6 sm:p-7"
              >
                <div className="font-editorial text-4xl font-semibold text-[#5B5FEF]">
                  {step.num}
                </div>
                <h3 className="mt-4 text-xl font-bold text-[#141413] dark:text-[#F4F3EF]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-[#5C5B57] dark:text-[#A6A59E] leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bento Grid of All 12 Planner Modules */}
      <section id="templates-bento" className="max-w-[1380px] mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold text-[#FF6B57]">{t.bento.kicker}</div>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF]">
            {t.bento.title}
          </h2>
          <p className="mt-3 text-base text-[#5C5B57] dark:text-[#A1A09A]">
            {t.bento.subtitle}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ALL_MODULE_IDS.map((modId, idx) => {
            const isFree = FREE_ALLOWED_MODULES.includes(modId);
            const isFeatured = idx === 0 || idx === 4;
            return (
              <button
                key={modId}
                type="button"
                onClick={() => onStartBuilding(modId)}
                className={`bento-card bento-card-interactive group text-left rounded-2xl bg-white dark:bg-[#181816] p-5 sm:p-6 flex flex-col justify-between cursor-pointer ${
                  isFeatured ? 'lg:col-span-2' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        isFree
                          ? 'bg-[#10B981]/12 text-[#10B981]'
                          : 'bg-[#5B5FEF]/12 text-[#5B5FEF]'
                      }`}
                    >
                      {MODULE_ICONS[modId]}
                    </div>
                    <span className="text-xs font-medium text-[#5C5B57] dark:text-[#A1A09A]">
                      {t.modules[modId].tag} · {isFree ? t.bento.freeLabel : t.bento.proLabel}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-[#141413] dark:text-[#F4F3EF]">
                    {t.modules[modId].name}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#5C5B57] dark:text-[#A1A09A] leading-relaxed">
                    {t.modules[modId].shortDesc}
                  </p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#5B5FEF] group-hover:translate-x-0.5 transition-transform">
                  <span>{t.bento.tryModule}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Comparison Section */}
      <section className="border-t border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#141413]">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="text-center max-w-2xl mx-auto">
            <div className="text-xs font-semibold text-[#5B5FEF]">{t.comparison.kicker}</div>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF]">
              {t.comparison.title}
            </h2>
            <p className="mt-3 text-base text-[#5C5B57] dark:text-[#A1A09A]">
              {t.comparison.subtitle}
            </p>
          </div>

          <div className="mt-10 rounded-2xl border border-[#E3E1D9] dark:border-[#2E2E2B] overflow-hidden overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="bg-[#F0EFEA] dark:bg-[#1D1D1B] text-xs font-bold text-[#141413] dark:text-[#F4F3EF]">
                  <th className="p-4 sm:px-6">{t.comparison.colFeature}</th>
                  <th className="p-4 sm:px-6 text-[#5C5B57] dark:text-[#A1A09A]">{t.comparison.colManual}</th>
                  <th className="p-4 sm:px-6 text-[#5B5FEF]">{t.comparison.colPlanora}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E1D9] dark:divide-[#2E2E2B] text-sm">
                {t.comparison.rows.map((row) => (
                  <tr key={row.feature} className="bg-white dark:bg-[#181817]">
                    <td className="p-4 sm:px-6 font-semibold text-[#141413] dark:text-[#F4F3EF]">
                      {row.feature}
                    </td>
                    <td className="p-4 sm:px-6 text-[#5C5B57] dark:text-[#A1A09A]">{row.manual}</td>
                    <td className="p-4 sm:px-6 font-semibold text-[#10B981]">{row.planora}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => onStartBuilding()}
              className="h-12 px-7 rounded-xl btn-tactile-ink text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              {t.hero.primaryCta}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      <SalesSections locale={locale} onViewPricing={onViewPricing} />

      {/* Quiet Footer */}
      <footer className="border-t border-[#E3E1D9] dark:border-[#2E2E2B] bg-[#F8F7F4] dark:bg-[#0F0F0E] pb-20 md:pb-8">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="text-base font-extrabold text-[#141413] dark:text-[#F4F3EF]">
              Planora Studio
            </div>
            <p className="text-xs text-[#5C5B57] dark:text-[#A1A09A] mt-1 max-w-sm">
              {t.footer.tagline}
            </p>
          </div>
          <div className="text-xs text-[#5C5B57] dark:text-[#A1A09A] sm:text-right">
            <div className="font-semibold text-[#141413] dark:text-[#F4F3EF]">{t.footer.marketNote}</div>
            {onOpenLegal && (
              <button type="button" onClick={onOpenLegal} className="mt-1 text-[#5B5FEF] hover:underline cursor-pointer">
                License · Terms · Privacy · Refunds
              </button>
            )}
            <div className="mt-1">{t.footer.copyright}</div>
          </div>
        </div>
      </footer>
    </div>
  );
};
