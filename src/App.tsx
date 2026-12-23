import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { FREE_ALLOWED_MODULES } from './config/themes';
import { detectInitialLocale, TRANSLATIONS } from './i18n/translations';
import { authService } from './services/authService';
import {
  AppView,
  DownloadRecord,
  Locale,
  PlannerConfig,
  PlannerModuleId,
  SavedDraft,
  ThemeId,
  UserPlan,
  UserProfile,
} from './types/planner';
import { buildPreviewPages, createDefaultConfig } from './utils/plannerBuilder';
import { Header } from './components/Header';
import { LandingView } from './components/LandingView';
import { StudioView } from './components/StudioView';
import { PricingView } from './components/PricingView';
import { ExportModal } from './components/ExportModal';
import { CheckoutModal } from './components/CheckoutModal';
import { AuthModal } from './components/AuthModal';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';

const DARK_KEY = 'planora_dark_mode';

export default function App() {
  const [locale, setLocale] = useState<Locale>(() => detectInitialLocale());
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = window.localStorage.getItem(DARK_KEY);
      if (saved === 'true' || saved === 'false') return saved === 'true';
    } catch {
      // ignore storage errors
    }
    return false;
  });

  const [activeView, setActiveView] = useState<AppView>('landing');
  const [config, setConfig] = useState<PlannerConfig>(() => createDefaultConfig(detectInitialLocale()));
  const [user, setUser] = useState<UserProfile | null>(() => authService.getSession());
  const [drafts, setDrafts] = useState<SavedDraft[]>(() => authService.getDrafts());
  const [history, setHistory] = useState<DownloadRecord[]>(() => authService.getHistory());

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<Exclude<UserPlan, 'free'> | null>(null);

  const t = TRANSLATIONS[locale];
  const currentPlan: UserPlan = user?.plan ?? 'free';
  const pages = useMemo(() => buildPreviewPages(config), [config]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(DARK_KEY, String(isDark));
    } catch {
      // ignore
    }
  }, [isDark]);

  const handleLocaleChange = (next: Locale) => {
    setLocale(next);
    document.documentElement.lang = next;
    try {
      window.localStorage.setItem('planora_locale', next);
    } catch {
      // ignore
    }
    // Keep planner default content locale synced if user hasn't customized it away
    setConfig((prev) => ({
      ...prev,
      contentLocale: next,
      title:
        prev.title === '2027 Focus Planner' || prev.title === 'Planner Fokus 2027'
          ? next === 'id'
            ? 'Planner Fokus 2027'
            : '2027 Focus Planner'
          : prev.title,
      subtitle:
        prev.subtitle === 'Daily Structure, Habits & Mindful Budgeting' ||
        prev.subtitle === 'Jadwal Harian, Kebiasaan & Anggaran Terpadu'
          ? next === 'id'
            ? 'Jadwal Harian, Kebiasaan & Anggaran Terpadu'
            : 'Daily Structure, Habits & Mindful Budgeting'
          : prev.subtitle,
    }));
  };

  const handleStartBuilding = (moduleId?: PlannerModuleId, themeId?: ThemeId) => {
    if (moduleId) {
      const allowed = currentPlan !== 'free' || FREE_ALLOWED_MODULES.includes(moduleId);
      setConfig((prev) => ({
        ...prev,
        themeId: themeId ?? prev.themeId,
        selectedModules: allowed
          ? prev.selectedModules.includes(moduleId)
            ? prev.selectedModules
            : [moduleId, ...prev.selectedModules]
          : prev.selectedModules,
      }));
      if (!allowed) {
        setCheckoutPlan('pro');
        return;
      }
    } else if (themeId) {
      setConfig((prev) => ({ ...prev, themeId }));
    }
    setActiveView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveDraft = () => {
    const draft: SavedDraft = {
      id: `draft_${Date.now()}`,
      name: config.title || (locale === 'id' ? 'Draf Planner' : 'Planner Draft'),
      updatedAt: new Date().toISOString(),
      config,
      pageCount: pages.length,
    };
    const next = authService.saveDraft(draft);
    setDrafts(next);
  };

  const handleLoadDraft = (draft: SavedDraft) => {
    const defaults = createDefaultConfig(draft.config.contentLocale);
    setConfig({
      ...defaults,
      ...draft.config,
      customBackground: {
        ...defaults.customBackground,
        ...(draft.config.customBackground || {}),
      },
      brandLogo: {
        ...defaults.brandLogo,
        ...(draft.config.brandLogo || {}),
      },
    });
    setActiveView('studio');
  };

  const handleDeleteDraft = (id: string) => {
    setDrafts(authService.deleteDraft(id));
  };

  const handleExportComplete = (record: DownloadRecord) => {
    setHistory(authService.addHistory(record));
  };

  const handleSelectPlan = (plan: UserPlan) => {
    if (plan === 'free') {
      setActiveView('studio');
      return;
    }
    setCheckoutPlan(plan);
  };

  const handleCheckoutSuccess = (planId: Exclude<UserPlan, 'free'>) => {
    const updatedUser = authService.updatePlan(planId);
    if (updatedUser) setUser(updatedUser);
  };

  const handleSignOut = () => {
    authService.signOut();
    setUser(null);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#0F0F0E] text-[#141413] dark:text-[#F4F3EF] transition-colors">
        <Header
          t={t}
          locale={locale}
          onChangeLocale={handleLocaleChange}
          isDark={isDark}
          onToggleDark={() => setIsDark((d) => !d)}
          activeView={activeView}
          onNavigate={(v) => {
            setActiveView(v);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          user={user}
          onOpenAuth={() => setAuthModalOpen(true)}
          onSignOut={handleSignOut}
          drafts={drafts}
          history={history}
          onLoadDraft={handleLoadDraft}
          onDeleteDraft={handleDeleteDraft}
          onOpenUpgrade={() => setActiveView('pricing')}
        />

        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            {activeView === 'landing' && (
              <LandingView
                t={t}
                locale={locale}
                onStartBuilding={handleStartBuilding}
                onViewPricing={() => {
                  setActiveView('pricing');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activeView === 'studio' && (
              <StudioView
                t={t}
                config={config}
                pages={pages}
                onChangeConfig={setConfig}
                userPlan={currentPlan}
                onRequestUpgrade={() => setActiveView('pricing')}
                onRequestStudioUpgrade={() => setCheckoutPlan('studio')}
                onSaveDraft={handleSaveDraft}
                onOpenExport={() => setExportModalOpen(true)}
              />
            )}

            {activeView === 'pricing' && (
              <PricingView
                t={t}
                locale={locale}
                currentPlan={currentPlan}
                onSelectPlan={handleSelectPlan}
              />
            )}
          </motion.div>
        </AnimatePresence>

        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          t={t}
          locale={locale}
          onAuthenticated={(u) => setUser(u)}
        />

        <ExportModal
          isOpen={exportModalOpen}
          onClose={() => setExportModalOpen(false)}
          t={t}
          config={config}
          pages={pages}
          showWatermark={currentPlan === 'free'}
          allowBranding={currentPlan === 'studio'}
          onExportComplete={handleExportComplete}
        />

        <CheckoutModal
          isOpen={checkoutPlan !== null}
          onClose={() => setCheckoutPlan(null)}
          planId={checkoutPlan ?? 'pro'}
          locale={locale}
          t={t}
          user={user}
          onSuccess={handleCheckoutSuccess}
        />

        <PWAInstallPrompt t={t} />
      </div>
    </MotionConfig>
  );
}
