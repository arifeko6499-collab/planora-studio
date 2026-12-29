import React, { useState } from 'react';
import { Check, ChevronDown, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { Locale } from '../types/planner';
import { paddleConfig } from '../services/paddle';
import { AccountUser } from '../services/account';
import { AuthControls } from './AuthControls';

interface PricingViewProps {
  locale: Locale;
  entitled: boolean;
  user: AccountUser | null;
  onUser: (user: AccountUser) => void;
  checkoutBusy: boolean;
  checkoutMessage: string | null;
  onBuy: () => void;
  onOpenStudio: () => void;
  onOpenLegal: () => void;
}

const COPY = {
  en: {
    kicker: 'One-time purchase · No subscription',
    title: 'Planora Studio Full — $14.99 once',
    subtitle:
      'Start with the free builder. Unlock everything with a single payment through Paddle, our merchant of record. Taxes are calculated by Paddle at checkout where applicable.',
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
    fullName: 'Planora Studio Full',
    fullPrice: '$14.99',
    fullCadence: 'one-time payment via Paddle',
    fullFeatures: [
      'All 12 planner modules, unlimited bundles',
      'No corner credit on PDF or Word exports',
      'Custom background photo, brand logo & handle',
      'Commercial license: sell the planners you export',
      'Local draft library & download history',
    ],
    buyCta: 'Unlock Full with Paddle',
    ownedCta: 'Full is unlocked — open Studio',
    demoCta: 'Demo mode: unlock locally (no payment)',
    demoNote:
      'Demo mode is on for testing. This unlocks Full on this device only and takes no payment.',
    notConfigured:
      'Checkout is not switched on yet. The seller still needs to connect a Paddle account, so no payment can be taken here right now.',
    sandboxNote: 'Paddle sandbox checkout — test cards only, no real charge.',
    secureNote:
      'Payment is processed by Paddle as merchant of record. Available payment methods are shown by Paddle at checkout.',
    legalLink: 'License, terms, privacy & refunds',
    faqTitle: 'Common questions',
    faqs: [
      {
        q: 'Is this a subscription?',
        a: 'No. Planora Studio Full is a one-time $14.99 purchase. There is no recurring charge.',
      },
      {
        q: 'How does unlocking work?',
        a: 'After Paddle confirms your payment, our server verifies the Paddle webhook and unlocks Full on this device automatically. Sign in with the same Google account on another device and Full is already there.',
      },
      {
        q: 'Can I sell the planners I make?',
        a: 'Yes. The Full license lets you sell planners you export with Planora, including on Etsy and Gumroad. You may not resell or share the Planora app itself.',
      },
      {
        q: 'Can I really edit the Word (.docx) file?',
        a: 'Yes. Exports use native Word headings, tables and checklists, not flattened screenshots, so they can be edited in Microsoft Word or Google Docs.',
      },
      {
        q: 'What is the refund policy?',
        a: 'If the app does not work as described, contact the seller within 14 days of purchase for a refund through Paddle. See the legal page for details.',
      },
    ],
  },
  id: {
    kicker: 'Sekali bayar · Tanpa langganan',
    title: 'Planora Studio Full — $14.99 sekali bayar',
    subtitle:
      'Mulai dengan builder gratis. Buka semua fitur dengan satu pembayaran lewat Paddle, merchant of record kami. Pajak dihitung Paddle saat checkout bila berlaku.',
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
    fullName: 'Planora Studio Full',
    fullPrice: '$14.99',
    fullCadence: 'sekali bayar via Paddle',
    fullFeatures: [
      '12 modul planner, bundle tanpa batas',
      'Tanpa kredit sudut di ekspor PDF atau Word',
      'Foto latar kustom, logo brand & handle',
      'Lisensi komersial: jual planner hasil ekspor kamu',
      'Perpustakaan draf lokal & riwayat unduhan',
    ],
    buyCta: 'Buka Full dengan Paddle',
    ownedCta: 'Full sudah terbuka — buka Studio',
    demoCta: 'Mode demo: buka lokal (tanpa pembayaran)',
    demoNote:
      'Mode demo aktif untuk pengujian. Ini membuka Full di perangkat ini saja dan tidak mengambil pembayaran.',
    notConfigured:
      'Checkout belum dinyalakan. Penjual masih perlu menghubungkan akun Paddle, jadi pembayaran belum bisa dilakukan di sini.',
    sandboxNote: 'Checkout sandbox Paddle — hanya kartu tes, tidak ada tagihan nyata.',
    secureNote:
      'Pembayaran diproses Paddle sebagai merchant of record. Metode pembayaran yang tersedia ditampilkan Paddle saat checkout.',
    legalLink: 'Lisensi, syarat, privasi & refund',
    faqTitle: 'Pertanyaan umum',
    faqs: [
      {
        q: 'Apakah ini langganan?',
        a: 'Tidak. Planora Studio Full adalah pembelian sekali bayar $14.99. Tidak ada tagihan berulang.',
      },
      {
        q: 'Bagaimana cara membuka fiturnya?',
        a: 'Setelah Paddle mengonfirmasi pembayaran, server kami memverifikasi webhook Paddle dan membuka Full di perangkat ini secara otomatis. Masuk dengan akun Google yang sama di perangkat lain dan Full sudah aktif di sana.',
      },
      {
        q: 'Bolehkah saya menjual planner buatan saya?',
        a: 'Boleh. Lisensi Full mengizinkan kamu menjual planner yang diekspor dengan Planora, termasuk di Etsy dan Gumroad. Kamu tidak boleh menjual ulang atau membagikan aplikasi Planora itu sendiri.',
      },
      {
        q: 'Apakah file Word (.docx) benar-benar bisa diedit?',
        a: 'Bisa. Ekspor memakai heading, tabel, dan checklist Word asli, bukan tangkapan layar, jadi bisa diedit di Microsoft Word atau Google Docs.',
      },
      {
        q: 'Bagaimana kebijakan refund-nya?',
        a: 'Jika aplikasi tidak bekerja seperti yang dijelaskan, hubungi penjual dalam 14 hari sejak pembelian untuk refund melalui Paddle. Detailnya ada di halaman legal.',
      },
    ],
  },
} as const;

export const PricingView: React.FC<PricingViewProps> = ({
  locale,
  entitled,
  user,
  onUser,
  checkoutBusy,
  checkoutMessage,
  onBuy,
  onOpenStudio,
  onOpenLegal,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const c = COPY[locale];

  const buyLabel = entitled
    ? c.ownedCta
    : paddleConfig.configured
    ? c.buyCta
    : paddleConfig.demoMode
    ? c.demoCta
    : c.buyCta;
  const buyDisabled = checkoutBusy || (!entitled && !paddleConfig.configured && !paddleConfig.demoMode);

  return (
    <div className="max-w-[1080px] mx-auto px-4 sm:px-6 pt-12 pb-24">
      <div className="text-center max-w-2xl mx-auto">
        <div className="text-xs font-semibold text-[#5B5FEF]">{c.kicker}</div>
        <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF]">
          {c.title}
        </h1>
        <p className="mt-4 text-base text-[#5C5B57] dark:text-[#A1A09A]">{c.subtitle}</p>
      </div>

      <div className="mt-10 max-w-3xl mx-auto bento-card rounded-3xl p-6 bg-white dark:bg-[#181816]">
        <div className="text-sm font-bold text-[#141413] dark:text-[#F4F3EF]">
          {locale === 'id' ? 'Akun akses kamu' : 'Your access account'}
        </div>
        <p className="mt-1 mb-4 text-xs text-[#5C5B57] dark:text-[#A1A09A] leading-relaxed">
          {locale === 'id'
            ? 'Planora dijual sebagai akses aplikasi, bukan file atau source code. Masuk dengan Google agar pembelian Full terhubung ke akunmu dan bisa dipakai di perangkat lain.'
            : 'Planora is sold as app access, not files or source code. Sign in with Google so your Full purchase is linked to your account and works on other devices.'}
        </p>
        <AuthControls locale={locale} user={user} onUser={onUser} />
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch max-w-3xl mx-auto">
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

        <div className="bento-card rounded-3xl p-7 flex flex-col justify-between bg-[#FFFFFF] dark:bg-[#1A1A22] ring-1 ring-[#5B5FEF]/30">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#141413] dark:text-[#F4F3EF]">{c.fullName}</h2>
              <Sparkles className="w-4 h-4 text-[#5B5FEF]" />
            </div>
            <div className="mt-6 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold font-mono-nums tracking-tight text-[#141413] dark:text-[#F4F3EF]">
                {c.fullPrice}
              </span>
              <span className="text-xs text-[#5C5B57] dark:text-[#A1A09A]">{c.fullCadence}</span>
            </div>
            <ul className="mt-6 space-y-3 pt-6 border-t border-[#E3E1D9] dark:border-[#2E2E2B] text-sm text-[#141413] dark:text-[#F4F3EF]">
              {c.fullFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            disabled={buyDisabled}
            onClick={entitled ? onOpenStudio : onBuy}
            className="mt-8 w-full h-11 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60 btn-tactile-primary inline-flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            {checkoutBusy ? '…' : buyLabel}
          </button>
          {checkoutMessage && (
            <p className="mt-3 text-xs text-[#5C5B57] dark:text-[#A1A09A] leading-relaxed">
              {checkoutMessage}
            </p>
          )}
          {!entitled && !paddleConfig.configured && !paddleConfig.demoMode && (
            <p className="mt-3 text-xs text-[#B45309] dark:text-[#FBBF24] leading-relaxed">
              {c.notConfigured}
            </p>
          )}
          {!entitled && paddleConfig.demoMode && !paddleConfig.configured && (
            <p className="mt-3 text-xs text-[#B45309] dark:text-[#FBBF24] leading-relaxed">
              {c.demoNote}
            </p>
          )}
          {paddleConfig.configured && paddleConfig.environment === 'sandbox' && (
            <p className="mt-3 text-xs text-[#B45309] dark:text-[#FBBF24] leading-relaxed">
              {c.sandboxNote}
            </p>
          )}
        </div>
      </div>

      <div className="mt-10 flex flex-col items-center gap-2 text-xs font-semibold text-[#5C5B57] dark:text-[#A1A09A] text-center">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" />
          <span>{c.secureNote}</span>
        </div>
        <button
          type="button"
          onClick={onOpenLegal}
          className="text-[#5B5FEF] hover:underline cursor-pointer"
        >
          {c.legalLink}
        </button>
      </div>

      <div className="mt-20 max-w-2xl mx-auto">
        <h2 className="text-2xl font-extrabold text-[#141413] dark:text-[#F4F3EF] text-center">
          {c.faqTitle}
        </h2>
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
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
                  />
                </button>
                {expanded && (
                  <p className="pb-4 text-sm text-[#5C5B57] dark:text-[#A1A09A] leading-relaxed">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
