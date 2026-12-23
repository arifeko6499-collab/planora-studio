import React, { useEffect, useRef, useState } from 'react';
import {
  CreditCard,
  Download,
  FileText,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  Sun,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { TranslationDict } from '../i18n/translations';
import { AppView, DownloadRecord, Locale, SavedDraft, UserProfile } from '../types/planner';

interface HeaderProps {
  t: TranslationDict;
  locale: Locale;
  onChangeLocale: (next: Locale) => void;
  isDark: boolean;
  onToggleDark: () => void;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  user: UserProfile | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  drafts: SavedDraft[];
  history: DownloadRecord[];
  onLoadDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
  onOpenUpgrade: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  t,
  locale,
  onChangeLocale,
  isDark,
  onToggleDark,
  activeView,
  onNavigate,
  user,
  onOpenAuth,
  onSignOut,
  drafts,
  history,
  onLoadDraft,
  onDeleteDraft,
  onOpenUpgrade,
}) => {
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileTab, setProfileTab] = useState<'drafts' | 'history'>('drafts');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navItems: { id: AppView; label: string; icon: React.ReactNode }[] = [
    { id: 'landing', label: t.nav.home, icon: <Home className="w-4 h-4" /> },
    { id: 'studio', label: t.nav.studio, icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'pricing', label: t.nav.pricing, icon: <CreditCard className="w-4 h-4" /> },
  ];

  const planLabel =
    user?.plan === 'studio'
      ? 'Studio'
      : user?.plan === 'pro'
      ? 'Pro'
      : locale === 'id'
      ? 'Gratis'
      : 'Free';

  return (
    <>
      <header className="sticky top-0 z-30 h-16 border-b-[1.5px] border-[#1C1C1A]/18 dark:border-[#2E2E2B] bg-[#F6F5F0]/94 dark:bg-[#0E0E0D]/94 backdrop-blur-md">
        <div className="max-w-[1380px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Zone 1: Single clean wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-lg font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF] whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
          >
            <span className="w-6 h-6 rounded-md bg-[#5B5FEF] inline-flex items-center justify-center shrink-0">
              <span className="w-2.5 h-3.5 rounded-[2px] bg-[#F8F7F4]" />
            </span>
            <span>Planora Studio</span>
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7">
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#141413] dark:text-[#F4F3EF]'
                      : 'text-[#5C5B57] dark:text-[#A1A09A] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="header-nav-underline"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute left-0 right-0 -bottom-[20px] h-[2px] bg-[#5B5FEF]"
                    />
                  )}
                </button>
              );
            })}
            <a
              href="#templates-bento"
              onClick={(e) => {
                if (activeView !== 'landing') {
                  e.preventDefault();
                  onNavigate('landing');
                  setTimeout(() => {
                    document.getElementById('templates-bento')?.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }
              }}
              className="py-1.5 text-sm font-semibold text-[#5C5B57] dark:text-[#A1A09A] hover:text-[#141413] dark:hover:text-[#F4F3EF] transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.templates}
            </a>
          </nav>

          {/* Zone 3: Language switcher, Theme toggle, Account / Primary action */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Instant EN / ID Switcher */}
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center p-0.5 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#181817]"
            >
              {(['en', 'id'] as Locale[]).map((code) => {
                const active = locale === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeLocale(code)}
                    className={`relative px-2 py-1 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'text-white'
                        : 'text-[#5C5B57] dark:text-[#A1A09A] hover:text-[#141413] dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="header-lang-pill"
                        transition={{ type: 'spring', stiffness: 500, damping: 34 }}
                        className="absolute inset-0 rounded-md bg-[#141413] dark:bg-[#5B5FEF]"
                      />
                    )}
                    <span className="relative z-10">{code.toUpperCase()}</span>
                  </button>
                );
              })}
            </div>

            {/* Light / Dark Toggle */}
            <button
              type="button"
              onClick={onToggleDark}
              aria-label="Toggle theme"
              className="btn-tactile-sm w-9 h-9 rounded-lg bg-white dark:bg-[#181817] text-[#141413] dark:text-[#F4F3EF] flex items-center justify-center shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* User Profile / Sign In */}
            {user ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  className="h-9 pl-1.5 pr-3 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#181817] hover:bg-[#F0EFEA] dark:hover:bg-[#222220] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-md bg-[#5B5FEF] text-white text-[11px] font-bold flex items-center justify-center">
                    {user.avatarInitials}
                  </span>
                  <span className="hidden sm:inline text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] max-w-[90px] truncate">
                    {user.name}
                  </span>
                </button>

                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.97 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#181817] shadow-studio p-4 z-50"
                    >
                      <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E3E1D9] dark:border-[#2E2E2B]">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#141413] dark:text-[#F4F3EF] truncate">
                            {user.name}
                          </div>
                          <div className="text-xs text-[#5C5B57] dark:text-[#A1A09A] truncate">
                            {user.email}
                          </div>
                          <div className="text-xs font-semibold text-[#5B5FEF] mt-1">
                            {t.auth.profilePlan}: {planLabel}
                          </div>
                        </div>
                        {user.plan === 'free' && (
                          <button
                            type="button"
                            onClick={() => {
                              setProfileOpen(false);
                              onOpenUpgrade();
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#5B5FEF] text-white text-[11px] font-semibold hover:bg-[#4B4FD8] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {t.auth.profileUpgrade}
                          </button>
                        )}
                      </div>

                      <div className="flex gap-1 p-1 rounded-lg bg-[#F0EFEA] dark:bg-[#222220] mt-3">
                        <button
                          type="button"
                          onClick={() => setProfileTab('drafts')}
                          className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                            profileTab === 'drafts'
                              ? 'bg-white dark:bg-[#181817] text-[#141413] dark:text-white shadow-sm'
                              : 'text-[#5C5B57] dark:text-[#A1A09A]'
                          }`}
                        >
                          {t.auth.profileDrafts} ({drafts.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setProfileTab('history')}
                          className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                            profileTab === 'history'
                              ? 'bg-white dark:bg-[#181817] text-[#141413] dark:text-white shadow-sm'
                              : 'text-[#5C5B57] dark:text-[#A1A09A]'
                          }`}
                        >
                          {t.auth.profileHistory} ({history.length})
                        </button>
                      </div>

                      <div className="mt-2.5 max-h-48 overflow-y-auto studio-scroll space-y-1.5">
                        {profileTab === 'drafts' ? (
                          drafts.length === 0 ? (
                            <p className="text-xs text-[#5C5B57] dark:text-[#A1A09A] py-4 text-center">
                              {t.auth.profileNoDrafts}
                            </p>
                          ) : (
                            drafts.map((d) => (
                              <div
                                key={d.id}
                                className="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-[#F8F7F4] dark:hover:bg-[#222220]"
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] truncate">
                                    {d.name}
                                  </div>
                                  <div className="text-[11px] text-[#5C5B57] dark:text-[#A1A09A]">
                                    {d.pageCount}p · {d.config.paperSize} · {d.config.contentLocale.toUpperCase()}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onLoadDraft(d);
                                      setProfileOpen(false);
                                    }}
                                    className="px-2 py-1 rounded text-[11px] font-semibold bg-[#5B5FEF]/10 text-[#5B5FEF] hover:bg-[#5B5FEF]/20 cursor-pointer"
                                  >
                                    {t.auth.loadDraft}
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={t.auth.deleteDraft}
                                    onClick={() => onDeleteDraft(d.id)}
                                    className="p-1 text-[#5C5B57] hover:text-[#FF6B57] cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))
                          )
                        ) : history.length === 0 ? (
                          <p className="text-xs text-[#5C5B57] dark:text-[#A1A09A] py-4 text-center">
                            {t.auth.profileNoHistory}
                          </p>
                        ) : (
                          history.map((h) => (
                            <div
                              key={h.id}
                              className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F8F7F4] dark:bg-[#222220]"
                            >
                              <div className="min-w-0 flex items-center gap-2">
                                {h.format === 'PDF' ? (
                                  <FileText className="w-3.5 h-3.5 text-[#FF6B57] shrink-0" />
                                ) : (
                                  <Download className="w-3.5 h-3.5 text-[#5B5FEF] shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] truncate">
                                    {h.title}
                                  </div>
                                  <div className="text-[11px] text-[#5C5B57] dark:text-[#A1A09A]">
                                    {h.format} · {h.paperSize} · {h.pageCount}p
                                  </div>
                                </div>
                              </div>
                              <span className="text-[10px] font-mono-nums text-[#5C5B57] dark:text-[#A1A09A] shrink-0">
                                {h.contentLocale.toUpperCase()}
                              </span>
                            </div>
                          ))
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onSignOut();
                          setProfileOpen(false);
                        }}
                        className="mt-3 pt-2.5 border-t border-[#E3E1D9] dark:border-[#2E2E2B] w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-[#5C5B57] dark:text-[#A1A09A] hover:text-[#FF6B57] cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        {t.auth.profileSignOut}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-lg btn-tactile-ink text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-3.5 h-3.5" />
                {t.nav.signIn}
              </button>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              aria-label="Menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden w-9 h-9 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#181817] flex items-center justify-center text-[#141413] dark:text-[#F4F3EF] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile slide-down drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="md:hidden border-b border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#181817] px-4 py-4 shadow-studio space-y-2"
            >
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                    activeView === item.id
                      ? 'bg-[#5B5FEF]/10 text-[#5B5FEF]'
                      : 'text-[#141413] dark:text-[#F4F3EF]'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
              {!user && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuth();
                  }}
                  className="w-full mt-2 py-2.5 rounded-lg bg-[#141413] dark:bg-[#F4F3EF] text-white dark:text-[#141413] text-sm font-bold cursor-pointer"
                >
                  {t.nav.signIn}
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Bottom Navigation Bar (compact height <= 60px to stay under 15% sticky cap) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 pb-safe border-t border-[#E3E1D9] dark:border-[#2E2E2B] bg-[#F8F7F4]/95 dark:bg-[#0F0F0E]/95 backdrop-blur-md grid grid-cols-3 items-center"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 h-full transition-colors cursor-pointer ${
                isActive ? 'text-[#5B5FEF]' : 'text-[#5C5B57] dark:text-[#A1A09A]'
              }`}
            >
              {item.icon}
              <span className="text-[10px] font-semibold whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
