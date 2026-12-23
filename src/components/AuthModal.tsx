import React, { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { TranslationDict } from '../i18n/translations';
import { Locale, UserProfile } from '../types/planner';
import { authService } from '../services/authService';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  t: TranslationDict;
  locale: Locale;
  onAuthenticated: (user: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  t,
  locale,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError(t.auth.errorRequired);
      return;
    }
    if (password.length < 6) {
      setError(t.auth.errorPassword);
      return;
    }
    setLoading(true);
    try {
      const user =
        mode === 'signin'
          ? await authService.signInWithEmail(email, password)
          : await authService.signUpWithEmail(name, email, password);
      onAuthenticated(user);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      const user = await authService.signInWithGoogle(locale);
      onAuthenticated(user);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setLoading(true);
    try {
      const user = await authService.startDemoSession(locale);
      onAuthenticated(user);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#181817] p-6 sm:p-7 shadow-studio relative"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-[#F0EFEA] dark:hover:bg-[#222220] flex items-center justify-center text-[#5C5B57] dark:text-[#A1A09A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="text-2xl font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF]">
              {mode === 'signin' ? t.auth.signInTitle : t.auth.signUpTitle}
            </h2>
            <p className="text-sm text-[#5C5B57] dark:text-[#A1A09A] mt-1">
              {mode === 'signin' ? t.auth.signInSubtitle : t.auth.signUpSubtitle}
            </p>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogle}
              className="mt-5 w-full h-11 rounded-xl border border-[#E3E1D9] dark:border-[#2E2E2B] bg-[#F8F7F4] dark:bg-[#222220] hover:bg-[#F0EFEA] dark:hover:bg-[#2A2A27] text-[#141413] dark:text-[#F4F3EF] text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
                />
              </svg>
              {t.auth.googleBtn}
            </button>

            <div className="my-4 flex items-center gap-3 text-xs text-[#5C5B57] dark:text-[#A1A09A]">
              <span className="h-px flex-1 bg-[#E3E1D9] dark:bg-[#2E2E2B]" />
              <span>{t.auth.orDivider}</span>
              <span className="h-px flex-1 bg-[#E3E1D9] dark:bg-[#2E2E2B]" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1">
                    {t.auth.nameLabel}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.auth.namePlaceholder}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#0F0F0E] text-sm text-[#141413] dark:text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#5B5FEF]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1">
                  {t.auth.emailLabel}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.emailPlaceholder}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#0F0F0E] text-sm text-[#141413] dark:text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#5B5FEF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1">
                  {t.auth.passwordLabel}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.auth.passwordPlaceholder}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#0F0F0E] text-sm text-[#141413] dark:text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#5B5FEF]"
                />
              </div>

              {error && (
                <p className="text-xs font-medium text-[#FF6B57]">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl btn-tactile-primary text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {mode === 'signin' ? t.auth.submitSignIn : t.auth.submitSignUp}
              </button>
            </form>

            <div className="mt-4 flex flex-col gap-2 text-center">
              <button
                type="button"
                onClick={handleDemo}
                disabled={loading}
                className="w-full py-2 rounded-lg text-xs font-semibold text-[#10B981] hover:bg-[#10B981]/10 transition-colors cursor-pointer"
              >
                {t.auth.demoQuickBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setMode(mode === 'signin' ? 'signup' : 'signin');
                }}
                className="text-xs font-medium text-[#5C5B57] dark:text-[#A1A09A] hover:text-[#141413] dark:hover:text-white cursor-pointer"
              >
                {mode === 'signin' ? t.auth.switchToSignUp : t.auth.switchToSignIn}
              </button>
              <p className="text-[11px] text-[#5C5B57] dark:text-[#A1A09A] pt-2 border-t border-[#E3E1D9] dark:border-[#2E2E2B]">
                {t.auth.demoNote}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
