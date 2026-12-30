import React, { useState } from 'react';
import { ArrowRight, Check, ChevronDown, ShieldCheck } from 'lucide-react';
import { Locale } from '../types/planner';

/**
 * Long-form sales sections for the access model (original copy, honest claims).
 * No testimonials or income claims: none exist yet, so none are shown.
 */
const COPY = {
  en: {
    problemKicker: 'The problem',
    problemTitle: 'Making a planner by hand eats your weekend',
    problems: [
      'Aligning grids, tables and checkboxes in Word or Canva takes hours for one bundle.',
      'Switching a planner between English and Indonesian means retyping every heading and prompt.',
      'Keeping a print PDF and an editable Word version in sync doubles the work.',
      'Generic templates rarely match your paper size, brand, or the routines you actually follow.',
    ],
    solutionKicker: 'The solution',
    solutionTitle: 'Pick modules, style once, export both formats',
    solutionBody:
      'Planora Studio is a hosted planner builder. Choose from 12 modules, apply one of 12 themes, set your paper size and language, preview every page live, then download a print-ready PDF and a fully editable Word (.docx) file. Your purchase is access to the app through your Google account — nothing to install, and no source code to manage.',
    includedKicker: "What's included",
    includedTitle: 'Pro and Studio Reseller, one payment each',
    included: [
      'All 12 planner modules: daily, weekly, monthly, habits, budget, meals, fitness, study, wedding, content, gratitude, to-dos',
      '12 built-in cover themes plus custom accent color and brand colors (Pro and Studio)',
      'English and Indonesian planner content, switchable per planner',
      'A4, A5 and US Letter, portrait or landscape, Monday or Sunday start',
      'Print-ready PDF and editable Microsoft Word (.docx) export, no watermark',
      'Studio Reseller only: custom logo upload, gallery background photo, commercial license to sell exported planners + white-label handle (Pro has neither custom logo nor background photo)',
      'Access linked to your Google account, usable on your devices',
    ],
    priceKicker: 'Pricing',
    priceTitle: 'Pro $14.99 once. Studio Reseller $29.99 once.',
    priceBody:
      'Start free with 3 modules. Unlock Pro ($14.99) for personal and creator use, or Studio Reseller ($29.99) for commercial rights and white-label branding. Sign in with Google and pay once through Polar checkout; your tier activates automatically on your account (Gumroad licence-key purchase also available). No subscription, ever.',
    guaranteeTitle: '14-day money-back guarantee',
    guaranteeBody:
      'If Planora Studio does not work as described, contact us within 14 days of purchase and we will refund you through the checkout you used (Polar or Gumroad). Files you already exported stay yours.',
    faqTitle: 'Questions before you buy',
    faqs: [
      {
        q: 'What exactly am I buying?',
        a: 'Access to the hosted Planora Studio app at the tier you buy (Pro or Studio Reseller), linked to your Google account. You are not buying source code or a downloadable program.',
      },
      {
        q: 'Is it really one-time?',
        a: 'Yes. Pro is $14.99 once and Studio Reseller is $29.99 once through Polar (Gumroad also available). No subscription, no recurring charge, no per-export fees.',
      },
      {
        q: 'How fast is access activated?',
        a: 'Automatically after Polar payment, on the Google account you signed in with. Gumroad buyers paste their licence key on the pricing page to activate.',
      },
      {
        q: 'Can I sell planners I create?',
        a: 'Only with Studio Reseller ($29.99), which covers selling your exported planners on marketplaces like Etsy, Gumroad and Lynk.id. Pro is for personal and creator use without resale rights. Reselling access to Planora itself is never allowed.',
      },
      {
        q: 'Which devices can I use?',
        a: 'Any modern browser. Sign in with the same Google account and your tier follows you. Drafts are stored locally in each browser.',
      },
    ],
    cta: 'See Pro $14.99 · Studio $29.99',
    ctaNote: 'Secure checkout by Polar · Gumroad also available · 14-day guarantee',
  },
  id: {
    problemKicker: 'Masalahnya',
    problemTitle: 'Membuat planner manual menghabiskan akhir pekanmu',
    problems: [
      'Merapikan grid, tabel, dan checklist di Word atau Canva butuh berjam-jam untuk satu bundle.',
      'Mengubah planner Inggris ke Indonesia berarti mengetik ulang semua judul dan prompt.',
      'Menjaga PDF cetak dan versi Word yang bisa diedit tetap sinkron menggandakan pekerjaan.',
      'Template generik jarang cocok dengan ukuran kertas, brand, atau rutinitasmu.',
    ],
    solutionKicker: 'Solusinya',
    solutionTitle: 'Pilih modul, atur gaya sekali, ekspor dua format',
    solutionBody:
      'Planora Studio adalah pembuat planner berbasis web. Pilih 12 modul, terapkan 12 tema, atur kertas dan bahasa, pratinjau setiap halaman, lalu unduh PDF siap cetak dan file Word (.docx) yang bisa diedit penuh. Pembelianmu adalah akses aplikasi lewat akun Google — tanpa instalasi, tanpa mengurus source code.',
    includedKicker: 'Isi paket',
    includedTitle: 'Pro dan Studio Reseller, masing-masing sekali bayar',
    included: [
      '12 modul planner: harian, mingguan, bulanan, kebiasaan, anggaran, makanan, kebugaran, belajar, pernikahan, konten, syukur, to-do',
      '12 tema sampul bawaan plus warna aksen dan warna brand sendiri (Pro dan Studio)',
      'Konten planner Inggris dan Indonesia, bisa diganti per planner',
      'A4, A5, US Letter, portrait atau landscape, awal minggu Senin atau Minggu',
      'Ekspor PDF siap cetak dan Word (.docx) yang bisa diedit, tanpa watermark',
      'Hanya Studio Reseller: upload logo kustom, foto latar dari galeri, lisensi komersial menjual planner hasil ekspor + handle white-label (Pro tanpa logo dan tanpa foto latar kustom)',
      'Akses terhubung akun Google, bisa dipakai di perangkatmu',
    ],
    priceKicker: 'Harga',
    priceTitle: 'Pro $14.99 sekali bayar. Studio Reseller $29.99 sekali bayar.',
    priceBody:
      'Mulai gratis dengan 3 modul. Buka Pro ($14.99) untuk pemakaian pribadi dan kreator, atau Studio Reseller ($29.99) untuk hak komersial dan branding white-label. Masuk dengan Google dan bayar sekali lewat checkout Polar; tier-mu aktif otomatis di akunmu (pembelian licence key via Gumroad juga tersedia). Tanpa langganan.',
    guaranteeTitle: 'Garansi 14 hari uang kembali',
    guaranteeBody:
      'Jika Planora Studio tidak bekerja seperti yang dijelaskan, hubungi kami dalam 14 hari sejak pembelian dan kami refund lewat checkout yang kamu pakai (Polar atau Gumroad). File yang sudah diekspor tetap milikmu.',
    faqTitle: 'Pertanyaan sebelum membeli',
    faqs: [
      {
        q: 'Sebenarnya saya membeli apa?',
        a: 'Akses ke aplikasi Planora Studio pada tier yang kamu beli (Pro atau Studio Reseller), terhubung ke akun Google-mu. Kamu tidak membeli source code atau program unduhan.',
      },
      {
        q: 'Benar sekali bayar?',
        a: 'Benar. Pro $14.99 sekali dan Studio Reseller $29.99 sekali lewat Polar (Gumroad juga tersedia). Tanpa langganan, tanpa tagihan berulang, tanpa biaya per ekspor.',
      },
      {
        q: 'Seberapa cepat akses aktif?',
        a: 'Otomatis sesudah pembayaran Polar, di akun Google yang kamu pakai masuk. Pembeli Gumroad menempel licence key di halaman harga untuk mengaktifkan.',
      },
      {
        q: 'Bolehkah menjual planner buatan saya?',
        a: 'Hanya dengan Studio Reseller ($29.99), yang mencakup penjualan planner hasil ekspor di marketplace seperti Etsy, Gumroad, dan Lynk.id. Pro untuk pemakaian pribadi dan kreator tanpa hak jual ulang. Menjual ulang akses Planora tidak pernah diizinkan.',
      },
      {
        q: 'Perangkat apa saja yang bisa dipakai?',
        a: 'Browser modern apa pun. Masuk dengan akun Google yang sama dan tier-mu mengikutimu. Draf tersimpan lokal di tiap browser.',
      },
    ],
    cta: 'Lihat Pro $14.99 · Studio $29.99',
    ctaNote: 'Checkout aman via Polar · Gumroad juga tersedia · Garansi 14 hari',
  },
} as const;

export const SalesSections: React.FC<{ locale: Locale; onViewPricing: () => void }> = ({
  locale,
  onViewPricing,
}) => {
  const c = COPY[locale];
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      <section className="border-t border-[#E3E1D9] dark:border-[#2E2E2B]">
        <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="text-xs font-semibold text-[#FF6B57]">{c.problemKicker}</div>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF]">
            {c.problemTitle}
          </h2>
          <ul className="mt-8 space-y-4">
            {c.problems.map((problem) => (
              <li key={problem} className="flex items-start gap-3 text-base text-[#5C5B57] dark:text-[#A1A09A]">
                <span className="mt-2 w-2 h-2 rounded-full bg-[#FF6B57] shrink-0" />
                <span>{problem}</span>
              </li>
            ))}
          </ul>

          <div className="mt-16 text-xs font-semibold text-[#5B5FEF]">{c.solutionKicker}</div>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF]">
            {c.solutionTitle}
          </h2>
          <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#5C5B57] dark:text-[#A1A09A]">
            {c.solutionBody}
          </p>
        </div>
      </section>

      <section className="border-t border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#141413]">
        <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="text-xs font-semibold text-[#5B5FEF]">{c.includedKicker}</div>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF]">
            {c.includedTitle}
          </h2>
          <ul className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            {c.included.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-[#141413] dark:text-[#F4F3EF]">
                <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-14 rounded-3xl border border-[#E3E1D9] dark:border-[#2E2E2B] p-7 sm:p-9 text-center">
            <div className="text-xs font-semibold text-[#5B5FEF]">{c.priceKicker}</div>
            <h3 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#141413] dark:text-[#F4F3EF]">
              {c.priceTitle}
            </h3>
            <p className="mt-3 text-sm sm:text-base text-[#5C5B57] dark:text-[#A1A09A] max-w-xl mx-auto leading-relaxed">
              {c.priceBody}
            </p>
            <button
              type="button"
              onClick={onViewPricing}
              className="mt-6 h-12 px-7 rounded-xl btn-tactile-primary text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              {c.cta}
              <ArrowRight className="w-4 h-4" />
            </button>
            <div className="mt-3 text-xs text-[#5C5B57] dark:text-[#A1A09A]">{c.ctaNote}</div>
            <div className="mt-8 pt-6 border-t border-[#E3E1D9] dark:border-[#2E2E2B] flex items-start gap-3 text-left max-w-xl mx-auto">
              <ShieldCheck className="w-6 h-6 text-[#10B981] shrink-0" />
              <div>
                <div className="text-sm font-bold text-[#141413] dark:text-[#F4F3EF]">
                  {c.guaranteeTitle}
                </div>
                <p className="mt-1 text-sm text-[#5C5B57] dark:text-[#A1A09A] leading-relaxed">
                  {c.guaranteeBody}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-[#E3E1D9] dark:border-[#2E2E2B]">
        <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#141413] dark:text-[#F4F3EF] text-center">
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
      </section>

      {/* Sticky mobile CTA */}
      <div className="md:hidden fixed bottom-14 left-0 right-0 z-20 px-4 pb-2 pointer-events-none">
        <button
          type="button"
          onClick={onViewPricing}
          className="pointer-events-auto w-full h-12 rounded-xl btn-tactile-primary text-sm font-bold shadow-studio cursor-pointer"
        >
          {c.cta}
        </button>
      </div>
    </>
  );
};
