import React, { useEffect, useRef, useState } from 'react';
import { Locale } from '../types/planner';
import {
  AccountUser,
  demoMode,
  googleClientId,
  renderGoogleButton,
  SignInError,
  signInDemo,
  signInWithGoogleCredential,
} from '../services/account';

interface AuthControlsProps {
  locale: Locale;
  user: AccountUser | null;
  onUser: (user: AccountUser) => void;
  compact?: boolean;
}

export const AuthControls: React.FC<AuthControlsProps> = ({ locale, user, onUser, compact }) => {
  const buttonRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user || !googleClientId || !buttonRef.current) return;
    renderGoogleButton(buttonRef.current, async (credential) => {
      setBusy(true);
      setError(null);
      try {
        onUser(await signInWithGoogleCredential(credential));
      } catch (err) {
        const status = err instanceof SignInError ? err.status : 0;
        if (status === 401 || status === 400) {
          setError(
            locale === 'id'
              ? 'Login Google gagal diverifikasi. Coba lagi.'
              : 'Google sign-in could not be verified. Please try again.'
          );
        } else if (status >= 500) {
          setError(
            locale === 'id'
              ? 'Server akun sedang bermasalah. Coba lagi sebentar lagi.'
              : 'The account server is having trouble. Please try again in a moment.'
          );
        } else {
          setError(
            locale === 'id'
              ? 'Login Google gagal. Periksa koneksi lalu coba lagi.'
              : 'Google sign-in failed. Check your connection and try again.'
          );
        }
      } finally {
        setBusy(false);
      }
    }).catch(() => {
      setError(
        locale === 'id'
          ? 'Tombol login Google tidak bisa dimuat.'
          : 'The Google sign-in button could not be loaded.'
      );
    });
  }, [user, locale, onUser]);

  if (user) {
    return (
      <div className="text-xs text-[#5C5B57] dark:text-[#A1A09A]">
        {locale === 'id' ? 'Masuk sebagai' : 'Signed in as'}{' '}
        <span className="font-semibold text-[#141413] dark:text-[#F4F3EF]">{user.email}</span>
        {user.tier !== 'free' && (
          <span className="ml-2 font-bold text-[#10B981]">
            {user.tier === 'studio' ? 'Studio Reseller' : 'Pro'}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {googleClientId ? (
        <div ref={buttonRef} className="min-h-[40px]" aria-label="Google sign-in" />
      ) : (
        <p className="text-xs text-[#B45309] dark:text-[#FBBF24] leading-relaxed">
          {locale === 'id'
            ? 'Login Google belum dikonfigurasi penjual (VITE_GOOGLE_CLIENT_ID kosong).'
            : 'Google sign-in is not configured yet by the seller (VITE_GOOGLE_CLIENT_ID is empty).'}
        </p>
      )}
      {demoMode && (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              onUser(await signInDemo());
            } catch {
              setError(locale === 'id' ? 'Login demo gagal.' : 'Demo sign-in failed.');
            } finally {
              setBusy(false);
            }
          }}
          className="px-3 py-2 rounded-lg border border-dashed border-[#B45309] text-[#B45309] dark:text-[#FBBF24] text-xs font-bold cursor-pointer disabled:opacity-60"
        >
          {locale === 'id' ? 'Mode demo: masuk tanpa Google' : 'Demo mode: sign in without Google'}
        </button>
      )}
      {error && <p className="text-xs text-[#FF6B57]">{error}</p>}
    </div>
  );
};
