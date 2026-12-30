import React, { useState } from 'react';
import { Check, ChevronDown, Lock, ShieldCheck, Sparkles, Store } from 'lucide-react';
import { Locale } from '../types/planner';
import { gumroadConfig, PaidTier, redeemGumroadLicenseKey } from '../services/gumroad';
import { demoMode } from '../services/account';
import { AccountTier, AccountUser } from '../services/account';
import { AuthControls } from './AuthControls';

interface PricingViewProps {
  locale: Locale;
  tier: AccountTier;
  user: AccountUser | null;
  onUser: (user: AccountUser) => void;
  checkoutBusy: boolean;
  checkoutMessage: string | null;
  onBuy: (tier: PaidTier) => void;
  onOpenStudio: () => void;
  onOpenLegal: () => void;
}

const COPY = {
  en: {
    kicker: 'One-time purchase · No subscription',
    title: 'Free, Pro $14.99, or Studio Reseller $29.99',
    subtitle:
      'Start with the free builder. Unlock Pro for personal and creator use, or Studio Reseller for commercial rights and white-label branding. Sign in with Google, pay once through Polar checkout, and your tier activates automatically on your account. Gumroad licence-key purchase is also available below. Taxes are calculated at checkout where applicable.',
    accountTitle: 'Your access account',
    accountBody:
      'Planora is sold as app access, not files or source code. Sign in with Google so your purchase is linked to your account and works on other devices.',
    freeName: 'Free builder',
    freePrice: '$0',
    freeCadence: 'in your browser',
    freeFeatures: [
      '3 core modules: Daily, Weekly, Habit Tracker',
      'All 12 cover themes, EN & ID planner content',
      'A4, A5 & US Letter, portrait or landscape',
      'PDF & Word (.docx) export with a small corner credit',
    ],
    freeCta: 'Open the free builder',
    proName: 'Pro One-Time Pass',
    proTagline: 'For creators & daily productivity enthusiasts',
    proPrice: '$14.99',
    proCadence: 'one-time payment via Polar',
    proBadge: 'Most popular',
    proFeatures: [
      'All 12 planner modules & unlimited bundles',
      'No watermark on PDF or Word exports',
      '12 built-in themes, brand colors & your own cover text (no custom logo or background photo)',
      'Local draft library & full export history',
      'Personal / creator use — no resale rights',
    ],
    proCta: 'Unlock Pro Pass',
    proOwned: 'Pro is active — open Studio',
    studioName: 'Studio Reseller',
    studioTagline: 'For Etsy, Gumroad & Lynk.id digital sellers',
    studioPrice: '$29.99',
    studioCadence: 'one-time commercial license via Polar',
    studioFeatures: [
      'Everything in Pro One-Time Pass',
      'Commercial rights to sell exported planners',
      'Clean white-label cover & footer formatting',
      'Custom logo & gallery background photo, brand handle on covers and footers',
      'Priority template updates for 2027+',
    ],
    studioCta: 'Get Studio License',
    studioOwned: 'Studio Reseller is active — open Studio',
    upgradeCta: 'Upgrade to Studio Reseller',
    demoCta: (name: string) => `Demo mode: unlock ${name} locally (no payment)`,
    demoNote:
      'Demo mode is on for testing. This unlocks the tier on this device only and takes no payment.',
    redeemTitle: 'Already bought on Gumroad?',
    redeemBody:
      'Sign in with Google above, paste the licence key from your Gumroad receipt, and your tier activates on this account. One key activates one account.',
    redeemPlaceholder: 'Paste your Gumroad licence key',
    redeemCta: 'Redeem licence key',
    redeemSignInFirst: 'Sign in with Google first, then redeem your licence key.',
    redeemSuccess: (name: string) => `${name} is active on your Google account. Happy planning!`,
    secureNote:
      'Payment is processed by Polar (or Gumroad if you choose that route). Available payment methods are shown at checkout.',
    legalLink: 'License, terms, privacy & refunds',
    faqTitle: 'Common questions',
    faqs: [
      {
        q: 'Is this a subscription?',
        a: 'No. Pro is a one-time $14.99 purchase and Studio Reseller is a one-time $29.99 purchase. There is no recurring charge for either.',
      },
      {
        q: 'What is the difference between Pro and Studio Reseller?',
        a: 'Pro unlocks all modules, watermark-free exports, the 12 built-in themes and brand colors for your own personal or creator use — without custom logo upload or custom background photos. Studio Reseller adds custom logo upload and gallery background photos, the commercial license to sell the planners you export, plus clean white-label cover and footer formatting with your shop logo and handle.',
      },
      {
        q: 'Can I upgrade from Pro to Studio later?',
        a: 'Yes. Buy Studio Reseller on the same Google account and your access upgrades automatically. Your Pro purchase stays on record, so refunding one tier never removes the other.',
      },
      {
        q: 'How does unlocking work?',
        a: 'Sign in with Google here and check out through Polar; your tier activates automatically on your account after payment. If you buy on Gumroad instead, paste the licence key from your receipt in the redeem box on this page. Sign in with the same account on another device and your tier is already there.',
      },
      {
        q: 'Can I sell the planners I make?',
        a: 'Only with Studio Reseller. Pro and Free are for personal use and do not include resale rights. No tier allows reselling or sharing access to the Planora app itself.',
      },
      {
        q: 'What is the refund policy?',
        a: 'If the app does not work as described, contact the seller within 14 days of purchase for a refund through the checkout you used (Polar or Gumroad). A refund deactivates only the refunded tier. See the legal page for details.',
      },
    ],
  },
  id: {
    kicker: 'Sekali bayar · Tanpa langganan',
    title: 'Gratis, Pro $14.99, atau Studio Reseller $29.99',
    subtitle:
      'Mulai dengan builder gratis. Buka Pro untuk pemakaian pribadi dan kreator, atau Studio Reseller untuk hak komersial dan branding white-label. Masuk dengan Google, bayar sekali lewat checkout Polar, dan tier-mu aktif otomatis di akunmu. Pembelian licence key via Gumroad juga tersedia di bawah. Pajak dihitung saat checkout bila berlaku.',
    accountTitle: 'Akun akses kamu',
    accountBody:
      'Planora dijual sebagai akses aplikasi, bukan file atau source code. Masuk dengan Google agar pembelianmu terhubung ke akunmu dan bisa dipakai di perangkat lain.',
    freeName: 'Builder gratis',
    freePrice: '$0',
    freeCadence: 'di browser kamu',
    freeFeatures: [
      '3 modul inti: Harian, Mingguan, Pelacak Kebiasaan',
      '12 tema sampul, konten planner EN & ID',
      'A4, A5 & US Letter, portrait atau landscape',
      'Ekspor PDF & Word (.docx) dengan kredit kecil di sudut',
    ],
    freeCta: 'Buka builder gratis',
    proName: 'Pro One-Time Pass',
    proTagline: 'Untuk kreator & penggemar produktivitas harian',
    proPrice: '$14.99',
    proCadence: 'sekali bayar via Polar',
    proBadge: 'Paling populer',
    proFeatures: [
      '12 modul planner & bundle tanpa batas',
      'Tanpa watermark di ekspor PDF atau Word',
      '12 tema bawaan, warna brand & teks sampul sendiri (tanpa logo atau foto latar kustom)',
      'Perpustakaan draf lokal & riwayat ekspor lengkap',
      'Pemakaian pribadi / kreator — tanpa hak jual ulang',
    ],
    proCta: 'Buka Pro Pass',
    proOwned: 'Pro aktif — buka Studio',
    studioName: 'Studio Reseller',
    studioTagline: 'Untuk penjual digital Etsy, Gumroad & Lynk.id',
    studioPrice: '$29.99',
    studioCadence: 'lisensi komersial sekali bayar via Polar',
    studioFeatures: [
      'Semua isi Pro One-Time Pass',
      'Hak komersial menjual planner hasil ekspor',
      'Format sampul & footer white-label bersih',
      'Logo kustom & foto latar galeri, handle brand di sampul dan footer',
      'Prioritas pembaruan template 2027+',
    ],
    studioCta: 'Ambil Lisensi Studio',
    studioOwned: 'Studio Reseller aktif — buka Studio',
    upgradeCta: 'Upgrade ke Studio Reseller',
    demoCta: (name: string) => `Mode demo: buka ${name} lokal (tanpa pembayaran)`,
    demoNote:
      'Mode demo aktif untuk pengujian. Ini membuka tier di perangkat ini saja dan tidak mengambil pembayaran.',
    redeemTitle: 'Sudah beli di Gumroad?',
    redeemBody:
      'Masuk dengan Google di atas, tempel licence key dari bukti pembelian Gumroad-mu, dan tier-mu aktif di akun ini. Satu key mengaktifkan satu akun.',
    redeemPlaceholder: 'Tempel licence key Gumroad kamu',
    redeemCta: 'Tukarkan licence key',
    redeemSignInFirst: 'Masuk dengan Google dulu, lalu tukarkan licence key kamu.',
    redeemSuccess: (name: string) => `${name} aktif di akun Google-mu. Selamat membuat planner!`,
    secureNote:
      'Pembayaran diproses Polar (atau Gumroad bila kamu memilih jalur itu). Metode pembayaran yang tersedia ditampilkan saat checkout.',
    legalLink: 'Lisensi, syarat, privasi & refund',
    faqTitle: 'Pertanyaan umum',
    faqs: [
      {
        q: 'Apakah ini langganan?',
        a: 'Tidak. Pro adalah pembelian sekali bayar $14.99 dan Studio Reseller sekali bayar $29.99. Tidak ada tagihan berulang untuk keduanya.',
      },
      {
        q: 'Apa beda Pro dan Studio Reseller?',
        a: 'Pro membuka semua modul, ekspor tanpa watermark, 12 tema bawaan, dan warna brand untuk pemakaian pribadi atau kreator — tanpa upload logo kustom dan tanpa foto latar kustom. Studio Reseller menambahkan upload logo kustom dan foto latar dari galeri, lisensi komersial untuk menjual planner hasil ekspor, plus format sampul dan footer white-label bersih dengan logo toko dan handle kamu.',
      },
      {
        q: 'Bisakah upgrade dari Pro ke Studio nanti?',
        a: 'Bisa. Beli Studio Reseller dengan akun Google yang sama dan aksesmu naik otomatis. Pembelian Pro tetap tercatat, jadi refund satu tier tidak menghapus tier lainnya.',
      },
      {
        q: 'Bagaimana cara membuka fiturnya?',
        a: 'Masuk dengan Google di sini lalu checkout lewat Polar; tier-mu aktif otomatis di akunmu sesudah pembayaran. Jika kamu membeli di Gumroad, tempel licence key dari bukti pembelianmu di kotak redeem halaman ini. Masuk dengan akun yang sama di perangkat lain dan tier-mu sudah aktif di sana.',
      },
      {
        q: 'Bolehkah saya menjual planner buatan saya?',
        a: 'Hanya dengan Studio Reseller. Pro dan Gratis untuk pemakaian pribadi dan tidak termasuk hak jual ulang. Tier mana pun tidak mengizinkan menjual ulang atau membagikan akses aplikasi Planora itu sendiri.',
      },
      {
        q: 'Bagaimana kebijakan refund-nya?',
        a: 'Jika aplikasi tidak bekerja seperti yang dijelaskan, hubungi penjual dalam 14 hari sejak pembelian untuk refund melalui checkout yang kamu pakai (Polar atau Gumroad). Refund hanya menonaktifkan tier yang direfund. Detailnya ada di halaman legal.',
      },
    ],
  },
} as const;

export const PricingView: React.FC<PricingViewProps> = ({
  locale,
  tier,
  user,
  onUser,
  checkoutBusy,
  checkoutMessage,
  onBuy,
  onOpenStudio,
  onOpenLegal,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [licenseKey, setLicenseKey] = useState('');
  const [redeemBusy, setRedeemBusy] = useState(false);
  const [redeemMessage, setRedeemMessage] = useState<string | null>(null);
  const [redeemError, setRedeemError] = useState<string | null>(null);

  const handleRedeem = async () => {
    setRedeemMessage(null);
    setRedeemError(null);
    if (!user) {
      setRedeemError(c.redeemSignInFirst);
      return;
    }
    if (!licenseKey.trim()) return;
    setRedeemBusy(true);
    try {
      const { user: updated, tier: redeemedTier } = await redeemGumroadLicenseKey(licenseKey);
      onUser(updated);
      setLicenseKey('');
      setRedeemMessage(c.redeemSuccess(redeemedTier === 'studio' ? c.studioName : c.proName));
    } catch (err) {
      setRedeemError(err instanceof Error ? err.message : c.redeemSignInFirst);
    } finally {
      setRedeemBusy(false);
    }
  };
  const c = COPY[locale];
  const rank = { free: 0, pro: 1, studio: 2 } as const;

  const paidCard = (paidTier: PaidTier) => {
    const isPro = paidTier === 'pro';
    const owned = rank[tier] >= rank[paidTier];
    const name = isPro ? c.proName : c.studioName;
    const label = owned
      ? isPro
        ? c.proOwned
        : c.studioOwned
      : demoMode
      ? c.demoCta(name)
      : !isPro && tier === 'pro'
      ? c.upgradeCta
      : isPro
      ? c.proCta
      : c.studioCta;
    const disabled = checkoutBusy;
    return (
      <div
        className={`bento-card rounded-3xl p-7 flex flex-col justify-between ${
          isPro
            ? 'bg-[#FFFFFF] dark:bg-[#1A1A22] ring-1 ring-[#5B5FEF]/30'
            : 'bg-[#141413] dark:bg-[#1A1A22] text-white ring-1 ring-black/20'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className={`text-lg font-bold ${isPro ? 'text-[#141413] dark:text-[#F4F3EF]' : 'text-white'}`}>
              {name}
            </h2>
            {isPro ? (
              <span className="text-[11px] font-bold text-[#5B5FEF]">{c.proBadge}</span>
            ) : (
              <Store className="w-4 h-4 text-[#A5B4FC]" />
            )}
          </div>
          <p className={`mt-1 text-xs ${isPro ? 'text-[#5C5B57] dark:text-[#A1A09A]' : 'text-white/70'}`}>
            {isPro ? c.proTagline : c.studioTagline}
          </p>
          <div className="mt-6 flex items-baseline gap-2">
            <span className={`text-4xl font-extrabold font-mono-nums tracking-tight ${isPro ? 'text-[#141413] dark:text-[#F4F3EF]' : 'text-white'}`}>
              {isPro ? c.proPrice : c.studioPrice}
            </span>
            <span className={`text-xs ${isPro ? 'text-[#5C5B57] dark:text-[#A1A09A]' : 'text-white/70'}`}>
              {isPro ? c.proCadence : c.studioCadence}
            </span>
          </div>
          <ul
            className={`mt-6 space-y-3 pt-6 border-t text-sm ${
              isPro
                ? 'border-[#E3E1D9] dark:border-[#2E2E2B] text-[#141413] dark:text-[#F4F3EF]'
                : 'border-white/15 text-white'
            }`}
          >
            {(isPro ? c.proFeatures : c.studioFeatures).map((feat) => (
              <li key={feat} className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={owned ? onOpenStudio : () => onBuy(paidTier)}
          className="mt-8 w-full h-11 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60 btn-tactile-primary inline-flex items-center justify-center gap-2"
        >
          <Lock className="w-4 h-4" />
          {checkoutBusy ? '…' : label}
        </button>
        {!owned && !demoMode && (
          <a
            href={gumroadConfig.urls[paidTier]}
            target="_blank"
            rel="noopener noreferrer"
            className={`mt-3 text-center text-xs font-semibold hover:underline ${isPro ? 'text-[#5C5B57] dark:text-[#A1A09A]' : 'text-white/70'}`}
          >
            {locale === 'id' ? 'atau beli via Gumroad (licence key)' : 'or buy via Gumroad (licence key)'}
          </a>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-[1180px] mx-auto px-4 sm:px-6 pt-12 pb-24">
      <div className="text-center max-w-2xl mx-auto">
        <div className="text-xs font-semibold text-[#5B5FEF]">{c.kicker}</div>
        <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF]">
          {c.title}
        </h1>
        <p className="mt-4 text-base text-[#5C5B57] dark:text-[#A1A09A]">{c.subtitle}</p>
      </div>

      <div className="mt-10 max-w-3xl mx-auto bento-card rounded-3xl p-6 bg-white dark:bg-[#181816]">
        <div className="text-sm font-bold text-[#141413] dark:text-[#F4F3EF]">{c.accountTitle}</div>
        <p className="mt-1 mb-4 text-xs text-[#5C5B57] dark:text-[#A1A09A] leading-relaxed">{c.accountBody}</p>
        <AuthControls locale={locale} user={user} onUser={onUser} />
        <div className="mt-6 pt-6 border-t border-[#E3E1D9] dark:border-[#2E2E2B]">
          <div className="text-sm font-bold text-[#141413] dark:text-[#F4F3EF]">{c.redeemTitle}</div>
          <p className="mt-1 mb-3 text-xs text-[#5C5B57] dark:text-[#A1A09A] leading-relaxed">{c.redeemBody}</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void handleRedeem(); }}
              placeholder={c.redeemPlaceholder}
              autoComplete="off"
              spellCheck={false}
              className="flex-1 h-11 rounded-xl border border-[#E3E1D9] dark:border-[#2E2E2B] bg-transparent px-3 text-sm text-[#141413] dark:text-[#F4F3EF]"
            />
            <button
              type="button"
              disabled={redeemBusy || !licenseKey.trim()}
              onClick={() => void handleRedeem()}
              className="h-11 px-5 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60 btn-tactile-primary inline-flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {redeemBusy ? '…' : c.redeemCta}
            </button>
          </div>
          {redeemMessage && (
            <p className="mt-3 text-xs font-semibold text-[#047857] dark:text-[#34D399]">{redeemMessage}</p>
          )}
          {redeemError && (
            <p className="mt-3 text-xs font-semibold text-[#B91C1C] dark:text-[#F87171]">{redeemError}</p>
          )}
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        <div className="bento-card rounded-3xl p-7 flex flex-col justify-between bg-white dark:bg-[#181816]">
          <div>
            <h2 className="text-lg font-bold text-[#141413] dark:text-[#F4F3EF]">{c.freeName}</h2>
            <div className="mt-6 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold font-mono-nums tracking-tight text-[#141413] dark:text-[#F4F3EF]">
                {c.freePrice}
              </span>
              <span className="text-xs text-[#5C5B57] dark:text-[#A1A09A]">{c.freeCadence}</span>
            </div>
            <ul className="mt-6 space-y-3 pt-6 border-t border-[#E3E1D9] dark:border-[#2E2E2B] text-sm text-[#141413] dark:text-[#F4F3EF]">
              {c.freeFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={onOpenStudio}
            className="mt-8 w-full h-11 rounded-xl text-sm font-bold cursor-pointer btn-tactile-ink"
          >
            {c.freeCta}
          </button>
        </div>

        {paidCard('pro')}
        {paidCard('studio')}
      </div>

      <div className="mt-6 max-w-3xl mx-auto text-center">
        {checkoutMessage && (
          <p className="text-xs text-[#5C5B57] dark:text-[#A1A09A] leading-relaxed">{checkoutMessage}</p>
        )}
        {demoMode && (
          <p className="mt-2 text-xs text-[#B45309] dark:text-[#FBBF24] leading-relaxed">{c.demoNote}</p>
        )}
      </div>

      <div className="mt-10 flex flex-col items-center gap-2 text-xs font-semibold text-[#5C5B57] dark:text-[#A1A09A] text-center">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" />
          <span>{c.secureNote}</span>
        </div>
        <button type="button" onClick={onOpenLegal} className="text-[#5B5FEF] hover:underline cursor-pointer">
          {c.legalLink}
        </button>
      </div>

      <div className="mt-20 max-w-2xl mx-auto">
        <h2 className="text-2xl font-extrabold text-[#141413] dark:text-[#F4F3EF] text-center">{c.faqTitle}</h2>
        <div className="mt-6 divide-y divide-[#E3E1D9] dark:divide-[#2E2E2B] border-y border-[#E3E1D9] dark:border-[#2E2E2B]">
          {c.faqs.map((faq, idx) => {
            const expanded = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(expanded ? null : idx)}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left font-bold text-sm text-[#141413] dark:text-[#F4F3EF] cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                </button>
                {expanded && (
                  <p className="pb-4 text-sm text-[#5C5B57] dark:text-[#A1A09A] leading-relaxed">{faq.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
