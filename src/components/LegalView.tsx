import React, { useEffect } from 'react';
import { Locale } from '../types/planner';

const COPY = {
  en: {
    title: 'License, Terms, Privacy & Refunds',
    updated: 'Last updated: 30 December 2026 · Planora Studio by ARVI STUDIO',
    sections: [
      {
        id: 'license',
        heading: '1. License',
        body: [
          'Pro ($14.99 one-time) unlocks all planner modules, watermark-free exports, the 12 built-in themes and brand colors for your personal and creator use. Pro does not include custom logo upload, custom background photos, commercial resale rights, or white-label branding.',
          'Studio Reseller ($29.99 one-time) includes everything in Pro plus custom logo upload, custom gallery background photos, and a commercial license: you may sell the planner files you export with Planora Studio, including on Etsy, Gumroad and Lynk.id, with clean white-label cover and footer formatting using your shop logo and handle. Priority template updates for 2027+ are included.',
          'Free and Pro exports may not be sold or redistributed commercially. No tier allows reselling, sharing, sublicensing, or redistributing the Planora Studio application itself or access to paid features.',
        ],
      },
      {
        id: 'terms',
        heading: '2. Terms of use',
        body: [
          'Planora Studio runs in your browser. Drafts and download history are stored locally on your device; clearing browser storage deletes them.',
          'You are responsible for the content you put into your planners, including any photos or logos you upload, and for checking exported files before printing or selling them.',
          'The app is provided "as is" without warranties of any kind. To the extent permitted by law, ARVI STUDIO is not liable for indirect or consequential losses from using the app or exported files.',
        ],
      },
      {
        id: 'payments',
        heading: '3. Payments',
        body: [
          'Payments are processed by Polar as merchant of record (primary checkout) or by Gumroad if you choose that route. The processor handles checkout, applicable sales tax/VAT, invoices and payment receipts; Gumroad purchases also issue a licence key. ARVI STUDIO never sees or stores your card details.',
          'Pro costs $14.99 and Studio Reseller costs $29.99, each as a one-time payment. There is no subscription and no recurring charge. Polar purchases activate automatically on the Google account you signed in with before checkout; Gumroad buyers redeem their licence key while signed in with Google (one key activates one account). Buying Studio after Pro upgrades your account.',
        ],
      },
      {
        id: 'privacy',
        heading: '4. Privacy',
        body: [
          'Planner designs, uploaded photos and logos are processed locally in your browser and are not uploaded to our server.',
          'When you buy Pro or Studio Reseller, our server stores your Google account profile, the purchased tier, the Polar order ID or Gumroad sale ID, a one-way hash of any Gumroad licence key (never the key itself), and whether the purchase is active, so the app can verify your access. Polar and Gumroad process your payment and billing details under their own privacy policies.',
          'We do not sell personal data. Contact the seller through the store where you bought Planora Studio for privacy questions.',
        ],
      },
      {
        id: 'refunds',
        heading: '5. Refunds',
        body: [
          'If Planora Studio does not work as described, contact the seller within 14 days of purchase and we will arrange a refund through the checkout you used (Polar or Gumroad). Refunds are returned to the original payment method by the processor.',
          'If a refund is issued, only the refunded tier is deactivated; another tier you bought stays active. Files you already exported remain yours to use under the license that applied when you exported them.',
        ],
      },
    ],
  },
  id: {
    title: 'Lisensi, Syarat, Privasi & Refund',
    updated: 'Terakhir diperbarui: 30 Desember 2026 · Planora Studio oleh ARVI STUDIO',
    sections: [
      {
        id: 'license',
        heading: '1. Lisensi',
        body: [
          'Pro ($14.99 sekali bayar) membuka semua modul planner, ekspor tanpa watermark, 12 tema bawaan, dan warna brand untuk pemakaian pribadi dan kreator. Pro tidak termasuk upload logo kustom, foto latar kustom, hak jual ulang komersial, atau branding white-label.',
          'Studio Reseller ($29.99 sekali bayar) mencakup semua isi Pro plus upload logo kustom, foto latar kustom dari galeri, dan lisensi komersial: kamu boleh menjual file planner yang kamu ekspor dengan Planora Studio, termasuk di Etsy, Gumroad, dan Lynk.id, dengan format sampul dan footer white-label bersih memakai logo toko dan handle kamu. Prioritas pembaruan template 2027+ termasuk.',
          'Ekspor Gratis dan Pro tidak boleh dijual atau didistribusikan secara komersial. Tier mana pun tidak mengizinkan menjual ulang, membagikan, mensublisensikan, atau mendistribusikan aplikasi Planora Studio itu sendiri atau akses fitur berbayar.',
        ],
      },
      {
        id: 'terms',
        heading: '2. Syarat penggunaan',
        body: [
          'Planora Studio berjalan di browser kamu. Draf dan riwayat unduhan tersimpan lokal di perangkatmu; menghapus penyimpanan browser akan menghapusnya.',
          'Kamu bertanggung jawab atas konten yang kamu masukkan ke planner, termasuk foto atau logo yang kamu unggah, dan atas pemeriksaan file ekspor sebelum dicetak atau dijual.',
          'Aplikasi disediakan "apa adanya" tanpa jaminan apa pun. Sejauh diizinkan hukum, ARVI STUDIO tidak bertanggung jawab atas kerugian tidak langsung atau konsekuensial dari penggunaan aplikasi atau file ekspor.',
        ],
      },
      {
        id: 'payments',
        heading: '3. Pembayaran',
        body: [
          'Pembayaran diproses Polar sebagai merchant of record (checkout utama) atau Gumroad bila kamu memilih jalur itu. Prosesor menangani checkout, pajak penjualan/VAT yang berlaku, invoice, dan bukti pembayaran; pembelian Gumroad juga menerbitkan licence key. ARVI STUDIO tidak pernah melihat atau menyimpan data kartumu.',
          'Pro berharga $14.99 dan Studio Reseller $29.99, masing-masing sekali bayar. Tidak ada langganan dan tidak ada tagihan berulang. Pembelian Polar aktif otomatis di akun Google yang kamu pakai masuk sebelum checkout; pembeli Gumroad menukarkan licence key sambil masuk Google (satu key mengaktifkan satu akun). Membeli Studio sesudah Pro menaikkan akunmu.',
        ],
      },
      {
        id: 'privacy',
        heading: '4. Privasi',
        body: [
          'Desain planner, foto, dan logo yang diunggah diproses lokal di browser kamu dan tidak diunggah ke server kami.',
          'Saat kamu membeli Pro atau Studio Reseller, server kami menyimpan profil akun Google-mu, tier yang dibeli, ID order Polar atau ID penjualan Gumroad, hash satu arah licence key Gumroad apa pun (tidak pernah key-nya sendiri), dan status aktif pembelian, agar aplikasi bisa memverifikasi aksesmu. Polar dan Gumroad memproses pembayaran dan data penagihanmu sesuai kebijakan privasi masing-masing.',
          'Kami tidak menjual data pribadi. Hubungi penjual lewat toko tempat kamu membeli Planora Studio untuk pertanyaan privasi.',
        ],
      },
      {
        id: 'refunds',
        heading: '5. Refund',
        body: [
          'Jika Planora Studio tidak bekerja seperti yang dijelaskan, hubungi penjual dalam 14 hari sejak pembelian dan kami akan mengatur refund melalui checkout yang kamu pakai (Polar atau Gumroad). Refund dikembalikan prosesor ke metode pembayaran asal.',
          'Jika refund diterbitkan, hanya tier yang direfund yang dinonaktifkan; tier lain yang kamu beli tetap aktif. File yang sudah kamu ekspor tetap milikmu untuk dipakai sesuai lisensi saat kamu mengekspornya.',
        ],
      },
    ],
  },
} as const;

export type LegalSection = 'terms' | 'privacy' | 'refunds';

const SECTION_TITLES: Record<Locale, Record<LegalSection, string>> = {
  en: { terms: 'Terms of Service', privacy: 'Privacy Policy', refunds: 'Refund Policy' },
  id: { terms: 'Syarat Layanan', privacy: 'Kebijakan Privasi', refunds: 'Kebijakan Refund' },
};

export const LegalView: React.FC<{ locale: Locale; section?: LegalSection }> = ({ locale, section }) => {
  const c = COPY[locale];
  useEffect(() => {
    if (!section) return;
    const el = document.getElementById(section);
    if (el) el.scrollIntoView({ block: 'start' });
  }, [section]);
  const title = section ? SECTION_TITLES[locale][section] : c.title;
  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 pt-12 pb-24">
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF]">
        {title}
      </h1>
      <p className="mt-2 text-xs font-semibold text-[#5C5B57] dark:text-[#A1A09A]">{c.updated}</p>
      {c.sections.map((section) => (
        <section key={section.id} id={section.id} className="mt-10 scroll-mt-24">
          <h2 className="text-lg font-bold text-[#141413] dark:text-[#F4F3EF]">{section.heading}</h2>
          {section.body.map((paragraph) => (
            <p
              key={paragraph}
              className="mt-3 text-sm leading-relaxed text-[#5C5B57] dark:text-[#A1A09A]"
            >
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
};
