# Planora Studio — Paket Penjualan Final (Model Akses, Paddle Global)

Tanggal: 29 Desember 2026 · Penjual berbasis Kuwait · Harga uji $14.99 sekali bayar

## Model bisnis

- Yang dijual adalah **akses aplikasi** Planora Studio, bukan file dan bukan source code.
- Pembeli masuk dengan **akun Google**, membayar sekali lewat **Paddle** di dalam aplikasi, dan Full aktif otomatis sesudah webhook Paddle terverifikasi server.
- Gratis: 3 modul + kredit sudut. Full $14.99: 12 modul, tanpa watermark, foto latar + logo brand, lisensi komersial untuk menjual planner hasil ekspor.
- Landing penjualan bahasa Inggris utama (aplikasi tetap dwibahasa EN/ID): hook, masalah, solusi, contoh modul, perbandingan manual vs app, isi paket, harga sekali bayar, garansi 14 hari, FAQ, CTA lengket di mobile. **Tanpa testimoni** karena belum ada yang asli.
- Satu jalur pembayaran global: Paddle. Tidak ada klaim QRIS/DANA/OVO dan tidak ada gateway lokal.

## Ekonomi Paddle (penjual Kuwait)

- Paddle = merchant of record: checkout, pajak penjualan/VAT, invoice, dan fraud ditangani Paddle.
- Fee **5% + $0.50/transaksi** → pada $14.99 sekitar **$1.25**, sisa kasar sekitar **$13.74** sebelum pajak yang harus disetor Paddle dari harga (atur tax-inclusive/exclusive di Paddle).
- Payout **bulanan, minimum $100**, via wire transfer atau Payoneer. Kuwait termasuk negara penjual yang didukung Paddle; verifikasi identitas dan payout memakai data Kuwait Mas.

## Deskripsi penjualan (bahasa Inggris, klaim terverifikasi)

**Planora Studio — Design printable planners in minutes. $14.99 once, no subscription.**

Stop spending weekends aligning grids in Word and Canva. Planora Studio is a hosted planner builder with 12 modules — daily, weekly, monthly, habits, budget, meals, fitness, study, wedding, content, gratitude and to-dos — and 12 cover themes.

Customize the title, year, paper size (A4, A5 or US Letter), orientation, fonts, background photo and brand logo. Generate planner content in English or Indonesian, preview every page live, then download a print-ready PDF and a fully editable Microsoft Word (.docx) file.

Start free with 3 modules. Unlock Full with one $14.99 payment through Paddle: all 12 modules, no watermark, custom branding, and a commercial license to sell the planners you export. Access is linked to your Google account and activates automatically after payment.

Please note: Planora Studio is app access, not a downloadable program or source code. Drafts are stored locally in your browser.

## Yang sudah terpasang di kode

- Login Google (Google Identity Services + verifikasi ID token di server), sesi cookie httpOnly bertanda tangan.
- Checkout Paddle.js v2 overlay, `customData.user_id` mengikat pembelian ke akun.
- Webhook `/api/paddle/webhook` dengan verifikasi HMAC `Paddle-Signature`, idempoten, refund mencabut akses.
- Gerbang server `/api/export`: akun gratis hanya 3 modul + kredit sudut; Full semua modul tanpa watermark. Ekspor foto/logo kustom berjalan di browser sesudah server mengonfirmasi entitlement.
- Halaman harga sekali bayar, halaman legal (lisensi/syarat/privasi/refund), landing penjualan panjang orisinal, SEO + data terstruktur.
- Mode sandbox/demo jelas: tanpa kunci, checkout tidak bisa mengambil pembayaran; demo unlock hanya bila `PLANORA_DEMO=true` + `VITE_PLANORA_DEMO=true`.
- Contoh planner nyata hasil ekspor: `examples/planora-sample-en.pdf/.docx` dan `-id` (15 halaman, 12 modul).

## Bukti uji (29 Des 2026)

- `npm run lint` lulus, `npm run build` lulus.
- `npm test`: 8 assertion webhook Paddle lulus (tanda tangan valid/ditolak, body diubah ditolak, timestamp basi ditolak, grant/revoke benar).
- `npm run test:export`: PDF EN 141.583 byte, DOCX EN 16.524 byte, PDF ID 141.776 byte, DOCX ID 16.637 byte, masing-masing 15 halaman.
- Uji server hidup (mode demo): login demo 200, ekspor modul Full saat gratis ditolak 403, ekspor gratis 200 PDF valid, webhook Paddle bertanda tangan memberi entitlement ke akun, ekspor Full DOCX 200 valid.

## Database customer: Supabase

- Postgres + Auth Google/email + Row Level Security. Tabel: `profiles`, `entitlements`, `purchases`, `planner_drafts`, `webhook_events` (skema di `supabase/migrations/`).
- Entitlement hanya ditulis webhook Paddle lewat service role di server; klien tidak punya policy insert/update ke `entitlements`/`purchases`, jadi browser tidak bisa membuka akses sendiri.
- Env: `SUPABASE_URL`, `SUPABASE_ANON_KEY` (publik), `SUPABASE_SERVICE_ROLE_KEY` (server saja). Tanpa Supabase, mode demo lokal JSON tetap jalan dan terlabel jelas.
- Detail: `docs/DATABASE.md`.

## Menunggu akun/kunci Mas (belum bisa jualan sebelum ini)

1. Akun Paddle Billing + verifikasi penjual Kuwait dan payout (wire/Payoneer).
2. Produk + harga sekali bayar $14.99 di Paddle → `pri_…`, client token `live_…`, webhook destination + secret `pdl_ntfset_…`.
3. Google OAuth web client ID untuk domain produksi + proyek Supabase (jalankan migrasi SQL, aktifkan provider Google).
4. Domain + hosting Node dengan HTTPS, environment variable produksi, demo mode mati.
5. Uji sandbox sekali, lalu satu pembelian nyata + refund untuk verifikasi jalur live.

Langkah detail: `docs/PAYMENTS.md` dan `docs/DEPLOY.md` di repository.

## Satu keputusan berikutnya

Harga akses **$14.99 sekali bayar** sudah diputuskan Mas 29 Des 2026. Langkah berikutnya: membuat akun Paddle + Supabase + Google OAuth, lalu deploy.
