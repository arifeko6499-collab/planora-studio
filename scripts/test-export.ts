import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createDefaultConfig, buildPreviewPages } from '../src/utils/plannerBuilder';
import { exportPlannerToPdf } from '../src/utils/exportPdf';
import { exportPlannerToDocx } from '../src/utils/exportDocx';
import { ALL_MODULE_IDS } from '../src/config/themes';

/**
 * Real export test: builds a full 12-module planner in both languages and
 * writes the resulting PDF/DOCX files to examples/ for inspection.
 * Run with: npm run test:export
 */
async function main() {
  const outDir = path.resolve('examples');
  mkdirSync(outDir, { recursive: true });

  for (const locale of ['en', 'id'] as const) {
    const config = createDefaultConfig(locale);
    config.selectedModules = [...ALL_MODULE_IDS];
    config.title = locale === 'id' ? 'Planner Contoh Planora 2027' : 'Planora Sample Planner 2027';
    const pages = buildPreviewPages(config);
    if (pages.length !== 15) throw new Error(`Expected 15 pages, got ${pages.length}`);

    const pdf = await exportPlannerToPdf(config, pages, false, undefined, true);
    const pdfBuf = Buffer.from(await pdf.arrayBuffer());
    if (!pdfBuf.subarray(0, 5).equals(Buffer.from('%PDF-'))) throw new Error('PDF header missing');
    if (pdfBuf.length < 20000) throw new Error(`PDF suspiciously small: ${pdfBuf.length}`);
    const pdfPath = path.join(outDir, `planora-sample-${locale}.pdf`);
    writeFileSync(pdfPath, pdfBuf);

    const docx = await exportPlannerToDocx(config, pages, false, undefined, true);
    const docxBuf = Buffer.from(await docx.arrayBuffer());
    if (!(docxBuf[0] === 0x50 && docxBuf[1] === 0x4b)) throw new Error('DOCX zip header missing');
    if (docxBuf.length < 10000) throw new Error(`DOCX suspiciously small: ${docxBuf.length}`);
    const docxPath = path.join(outDir, `planora-sample-${locale}.docx`);
    writeFileSync(docxPath, docxBuf);

    console.log(
      `${locale}: ${pages.length} pages, PDF ${pdfBuf.length} bytes -> ${pdfPath}, DOCX ${docxBuf.length} bytes -> ${docxPath}`
    );
  }
  console.log('Export tests passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
