import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { FREE_ALLOWED_MODULES } from './config/themes';
import { detectInitialLocale, TRANSLATIONS } from './i18n/translations';
import { localLibrary } from './services/localLibrary';
import {
  AccountUser,
  demoUnlock,
  fetchMe,
  signOut,
} from './services/account';
import { gumroadConfig } from './services/gumroad';
import { PolarCheckoutError, startPolarCheckout } from './services/polar';
import { demoMode } from './services/account';
import {
  AppView,
  DownloadRecord,
  Locale,
  PlannerConfig,
  PlannerModuleId,
  SavedDraft,
  ThemeId,
} from './types/planner';
import { buildPreviewPages, createDefaultConfig } from './utils/plannerBuilder';
import { Header } from './components/Header';
import { LandingView } from './components/LandingView';
import { StudioView } from './components/StudioView';
import { PricingView } from './components/PricingView';
import { ExportModal } from './components/ExportModal';
import { LegalView, LegalSection } from './components/LegalView';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';

const DARK_KEY = 'planora_dark_mode';

type Route = { view: AppView; legalSection?: LegalSection };

const PATH_ROUTES: Record<string, Route> = {
  '/': { view: 'landing' },
  '/studio': { view: 'studio' },
  '/pricing': { view: 'pricing' },
  '/legal': { view: 'legal' },
  '/terms': { view: 'legal', legalSection: 'terms' },
  '/privacy': { view: 'legal', legalSection: 'privacy' },
  '/refunds': { view: 'legal', legalSection: 'refunds' },
};

function routeFromPath(pathname: string): Route {
  return PATH_ROUTES[pathname.replace(/\/+$/, '') || '/'] ?? { view: 'landing' };
}

function pathForRoute(view: AppView, legalSection?: LegalSection): string {
  if (view === 'landing') return '/';
  if (view === 'legal') return legalSection ? `/${legalSection}` : '/legal';
  return `/${view}`;
}

const ROUTE_TITLES: Record<string, string> = {
  '/pricing': 'Pricing — Planora Studio',
  '/terms': 'Terms of Service — Planora Studio',
  '/privacy': 'Privacy Policy — Planora Studio',
  '/refunds': 'Refund Policy — Planora Studio',
  '/legal': 'License, Terms, Privacy & Refunds — Planora Studio',
};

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

  const [route, setRoute] = useState<Route>(() =>
    typeof window === 'undefined' ? { view: 'landing' } : routeFromPath(window.location.pathname)
  );
  const activeView = route.view;
  const navigate = (view: AppView, legalSection?: LegalSection) => {
    setRoute({ view, legalSection });
    const path = pathForRoute(view, legalSection);
    if (window.location.pathname !== path) window.history.pushState(null, '', path);
  };
  const [config, setConfig] = useState<PlannerConfig>(() => createDefaultConfig(detectInitialLocale()));
  const [user, setUser] = useState<AccountUser | null>(null);
  const [drafts, setDrafts] = useState<SavedDraft[]>(() => localLibrary.getDrafts());
  const [history, setHistory] = useState<DownloadRecord[]>(() => localLibrary.getHistory());

  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState<string | null>(null);

  const t = TRANSLATIONS[locale];
  const currentPlan = user?.tier ?? 'free';
  const entitled = currentPlan !== 'free';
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
      const allowed = entitled || FREE_ALLOWED_MODULES.includes(moduleId);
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
        navigate('pricing');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    } else if (themeId) {
      setConfig((prev) => ({ ...prev, themeId }));
    }
    navigate('studio');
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
    const next = localLibrary.saveDraft(draft);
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
    navigate('studio');
  };

  const handleDeleteDraft = (id: string) => {
    setDrafts(localLibrary.deleteDraft(id));
  };

  const handleExportComplete = (record: DownloadRecord) => {
    setHistory(localLibrary.addHistory(record));
  };

  useEffect(() => {
    fetchMe().then(setUser).catch(() => setUser(null));
    // Polar success redirect: payment is proven by the webhook, not this
    // URL, so just re-read the account a few times while it lands.
    if (new URLSearchParams(window.location.search).get('polar') === 'success') {
      setCheckoutMessage(
        detectInitialLocale() === 'id'
          ? 'Pembayaran Polar diterima. Tier-mu diaktifkan otomatis di akun Google ini — bila belum berubah, tunggu sebentar lalu muat ulang halaman.'
          : 'Polar payment received. Your tier activates automatically on this Google account — if it has not changed yet, wait a moment and reload.'
      );
      const timers = [2000, 5000, 10000].map((ms) =>
        window.setTimeout(() => fetchMe().then(setUser).catch(() => {}), ms)
      );
      return () => timers.forEach((t) => window.clearTimeout(t));
    }
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(routeFromPath(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.title =
      ROUTE_TITLES[pathForRoute(route.view, route.legalSection)] ??
      'Planora Studio — Bilingual Digital Planner Generator (PDF & Word)';
  }, [route]);

  const handleBuy = async (tier: 'pro' | 'studio') => {
    const tierName = tier === 'studio' ? 'Studio Reseller' : 'Pro';
    setCheckoutMessage(null);
    if (demoMode) {
      try {
        setUser(await demoUnlock(tier));
        setCheckoutMessage(
          locale === 'id'
            ? `Mode demo: ${tierName} terbuka untuk akun demo. Tidak ada pembayaran yang diambil.`
            : `Demo mode: ${tierName} is unlocked for the demo account. No payment was taken.`
        );
        navigate('studio');
      } catch {
        setCheckoutMessage(locale === 'id' ? 'Unlock demo gagal.' : 'Demo unlock failed.');
      }
      return;
    }
    if (!user) {
      navigate('pricing');
      setCheckoutMessage(
        locale === 'id'
          ? `Masuk dengan Google dulu di halaman harga, lalu checkout ${tierName} lewat Polar agar aksesnya langsung aktif di akunmu.`
          : `Sign in with Google on the pricing page first, then check out ${tierName} with Polar so access activates on your account.`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    // Polar is the primary checkout: server-created session bound to this
    // Google account; the signed order.paid webhook activates the tier.
    setCheckoutBusy(true);
    try {
      const url = await startPolarCheckout(tier);
      setCheckoutMessage(
        locale === 'id'
          ? `Mengalihkan ke checkout Polar untuk ${tierName}. Sesudah membayar, ${tierName} aktif otomatis di akun Google-mu.`
          : `Redirecting to Polar checkout for ${tierName}. After paying, ${tierName} activates automatically on your Google account.`
      );
      window.location.href = url;
    } catch (err) {
      const reason = err instanceof PolarCheckoutError ? err.reason : 'polar_checkout_failed';
      if (reason === 'sign_in_required') {
        navigate('pricing');
        setCheckoutMessage(
          locale === 'id'
            ? 'Masuk dengan Google dulu, lalu coba checkout Polar lagi.'
            : 'Sign in with Google first, then try Polar checkout again.'
        );
      } else {
        // Polar unavailable/not configured yet: Gumroad stays a working
        // second route instead of a dead buy button.
        window.open(gumroadConfig.urls[tier], '_blank', 'noopener,noreferrer');
        setCheckoutMessage(
          locale === 'id'
            ? `Checkout Polar belum bisa dimulai, jadi checkout ${tierName} dibuka di Gumroad. Sesudah membayar, tempel licence key dari bukti pembelian Gumroad di kotak redeem di halaman harga untuk mengaktifkan ${tierName}.`
            : `Polar checkout could not be started, so ${tierName} checkout opened on Gumroad instead. After paying, paste the licence key from your Gumroad receipt into the redeem box on the pricing page to activate ${tierName}.`
        );
      }
    } finally {
      setCheckoutBusy(false);
    }
  };


  const handleSignOut = async () => {
    await signOut();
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
            navigate(v);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          entitled={entitled}
          tier={currentPlan}
          user={user}
          onUser={setUser}
          onSignOut={handleSignOut}
          drafts={drafts}
          history={history}
          onLoadDraft={handleLoadDraft}
          onDeleteDraft={handleDeleteDraft}
          onOpenUpgrade={() => navigate('pricing')}
        />

        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeView}-${route.legalSection ?? ''}`}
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
                  navigate('pricing');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenLegal={() => {
                  navigate('legal', 'terms');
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
                onRequestUpgrade={() => navigate('pricing')}
                onRequestStudioUpgrade={() => navigate('pricing')}
                onSaveDraft={handleSaveDraft}
                onOpenExport={() => setExportModalOpen(true)}
              />
            )}

            {activeView === 'pricing' && (
              <PricingView
                locale={locale}
                tier={currentPlan}
                user={user}
                onUser={setUser}
                checkoutBusy={checkoutBusy}
                checkoutMessage={checkoutMessage}
                onBuy={handleBuy}
                onOpenStudio={() => navigate('studio')}
                onOpenLegal={() => navigate('legal', 'terms')}
              />
            )}

            {activeView === 'legal' && <LegalView locale={locale} section={route.legalSection} />}
          </motion.div>
        </AnimatePresence>


        <ExportModal
          isOpen={exportModalOpen}
          onClose={() => setExportModalOpen(false)}
          t={t}
          config={config}
          pages={pages}
          showWatermark={!entitled}
          allowBranding={currentPlan === 'studio'}
          onExportComplete={handleExportComplete}
        />


        <PWAInstallPrompt t={t} />
      </div>
    </MotionConfig>
  );
}
