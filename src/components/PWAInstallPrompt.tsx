import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { TranslationDict } from '../i18n/translations';

interface PWAInstallPromptProps {
  t: TranslationDict;
}

export const PWAInstallPrompt: React.FC<PWAInstallPromptProps> = ({ t }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [dismissed, setDismissed] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const showBanner = !isInstalled && !dismissed && (isInstallable || isIOS);

  return (
    <>
      <AnimatePresence>
        {!isOnline && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#141413] dark:bg-[#F4F3EF] text-[#F8F7F4] dark:text-[#141413] px-3.5 py-2 text-xs font-medium shadow-studio"
          >
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>{t.pwa.offlineBadge}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showBanner && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed bottom-20 md:bottom-5 right-4 z-40 max-w-xs w-[calc(100%-2rem)] rounded-2xl border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#181817] p-4 shadow-studio"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#5B5FEF]/10 text-[#5B5FEF] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#141413] dark:text-[#F4F3EF] leading-tight">
                  {t.pwa.installTitle}
                </div>
                <p className="text-xs text-[#5C5B57] dark:text-[#A1A09A] mt-1 leading-relaxed">
                  {t.pwa.installSubtitle}
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (isIOS && !isInstallable) {
                        setShowIOSGuide(true);
                      } else {
                        void install();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B5FEF] hover:bg-[#4B4FD8] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {t.pwa.installButton}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDismissed(true)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#5C5B57] dark:text-[#A1A09A] hover:bg-[#F0EFEA] dark:hover:bg-[#222220] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.pwa.dismiss}
                  </button>
                </div>
              </div>
              <button
                type="button"
                aria-label={t.pwa.close}
                onClick={() => setDismissed(true)}
                className="p-1 text-[#5C5B57] hover:text-[#141413] dark:text-[#A1A09A] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showIOSGuide && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#181817] p-6 shadow-studio"
            >
              <h3 className="text-lg font-bold text-[#141413] dark:text-[#F4F3EF]">
                {t.pwa.iosTitle}
              </h3>
              <div className="mt-3 space-y-2 text-sm text-[#5C5B57] dark:text-[#A1A09A] leading-relaxed">
                <p>{t.pwa.iosStep1}</p>
                <p>{t.pwa.iosStep2}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#141413] dark:bg-[#F4F3EF] text-white dark:text-[#141413] py-2.5 text-sm font-semibold cursor-pointer"
              >
                {t.pwa.close}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
