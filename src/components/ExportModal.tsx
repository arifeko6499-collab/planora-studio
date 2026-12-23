import React, { useState } from 'react';
import { CheckCircle2, Download, FileDown, FileText, PackageCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { saveAs } from 'file-saver';
import { TranslationDict } from '../i18n/translations';
import { DownloadRecord, PlannerConfig, PreviewPage } from '../types/planner';
import { exportPlannerToPdf } from '../utils/exportPdf';
import { exportPlannerToDocx } from '../utils/exportDocx';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  t: TranslationDict;
  config: PlannerConfig;
  pages: PreviewPage[];
  showWatermark: boolean;
  allowBranding?: boolean;
  onExportComplete: (record: DownloadRecord) => void;
}

type ExportFormat = 'PDF' | 'DOCX' | 'BUNDLE';

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  t,
  config,
  pages,
  showWatermark,
  allowBranding = false,
  onExportComplete,
}) => {
  const [format, setFormat] = useState<ExportFormat>('BUNDLE');
  const [status, setStatus] = useState<'idle' | 'running' | 'done' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [lastBlobs, setLastBlobs] = useState<{ pdf?: Blob; docx?: Blob; baseName: string }>({
    baseName: 'planora-planner',
  });

  const slugify = (str: string) =>
    (str || 'planora-planner')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'planora-planner';

  const triggerDownloads = (pdf?: Blob, docx?: Blob, baseName = 'planora-planner') => {
    if (pdf) saveAs(pdf, `${baseName}.pdf`);
    if (docx) {
      setTimeout(() => {
        saveAs(docx, `${baseName}.docx`);
      }, pdf ? 320 : 0);
    }
  };

  const handleExport = async () => {
    setStatus('running');
    setProgress(8);
    setStepIdx(0);
    const baseName = `${slugify(config.title)}-${config.paperSize.toLowerCase()}-${config.contentLocale}`;

    try {
      let pdfBlob: Blob | undefined;
      let docxBlob: Blob | undefined;

      if (format === 'PDF') {
        pdfBlob = await exportPlannerToPdf(config, pages, showWatermark, (pct, step) => {
          setProgress(pct);
          setStepIdx(step);
        }, allowBranding);
      } else if (format === 'DOCX') {
        docxBlob = await exportPlannerToDocx(config, pages, showWatermark, (pct, step) => {
          setProgress(pct);
          setStepIdx(step);
        }, allowBranding);
      } else {
        pdfBlob = await exportPlannerToPdf(config, pages, showWatermark, (pct) => {
          setProgress(Math.round(pct * 0.5));
          setStepIdx(pct < 50 ? 0 : 1);
        }, allowBranding);
        docxBlob = await exportPlannerToDocx(config, pages, showWatermark, (pct) => {
          setProgress(50 + Math.round(pct * 0.5));
          setStepIdx(pct < 60 ? 2 : 3);
        }, allowBranding);
      }

      setProgress(100);
      setStepIdx(3);
      setLastBlobs({ pdf: pdfBlob, docx: docxBlob, baseName });
      triggerDownloads(pdfBlob, docxBlob, baseName);

      onExportComplete({
        id: `exp_${Date.now()}`,
        title: config.title || 'Planora Planner',
        format,
        pageCount: pages.length,
        downloadedAt: new Date().toISOString(),
        paperSize: config.paperSize,
        contentLocale: config.contentLocale,
      });

      setStatus('done');
      confetti({
        particleCount: 95,
        spread: 68,
        origin: { y: 0.6 },
        colors: ['#5B5FEF', '#FF6B57', '#10B981', '#FACC15'],
      });
    } catch {
      setStatus('error');
    }
  };

  const resetAndClose = () => {
    setStatus('idle');
    setProgress(0);
    onClose();
  };

  const options: { id: ExportFormat; title: string; desc: string; icon: React.ReactNode; badge?: string }[] = [
    {
      id: 'PDF',
      title: t.exportModal.formatPdf,
      desc: t.exportModal.formatPdfDesc,
      icon: <FileText className="w-5 h-5" />,
    },
    {
      id: 'DOCX',
      title: t.exportModal.formatDocx,
      desc: t.exportModal.formatDocxDesc,
      icon: <FileDown className="w-5 h-5" />,
    },
    {
      id: 'BUNDLE',
      title: t.exportModal.formatBundle,
      desc: t.exportModal.formatBundleDesc,
      icon: <PackageCheck className="w-5 h-5" />,
      badge: t.exportModal.recommended,
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={status === 'running' ? undefined : resetAndClose}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#181817] p-6 sm:p-7 shadow-studio relative"
          >
            {status !== 'running' && (
              <button
                type="button"
                onClick={resetAndClose}
                aria-label="Close"
                className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-[#F0EFEA] dark:hover:bg-[#222220] flex items-center justify-center text-[#5C5B57] dark:text-[#A1A09A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {status === 'idle' && (
              <>
                <h2 className="text-2xl font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF]">
                  {t.exportModal.title}
                </h2>
                <p className="text-sm text-[#5C5B57] dark:text-[#A1A09A] mt-1">
                  {t.exportModal.subtitle}
                </p>

                <div className="mt-5 space-y-2.5">
                  {options.map((opt) => {
                    const active = format === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFormat(opt.id)}
                        className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 cursor-pointer ${
                          active
                            ? 'border-[#5B5FEF] bg-[#5B5FEF]/8 dark:bg-[#5B5FEF]/15'
                            : 'border-[#E3E1D9] dark:border-[#2E2E2B] hover:border-[#5B5FEF]/40'
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                            active
                              ? 'bg-[#5B5FEF] text-white'
                              : 'bg-[#F0EFEA] dark:bg-[#222220] text-[#141413] dark:text-[#F4F3EF]'
                          }`}
                        >
                          {opt.icon}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#141413] dark:text-[#F4F3EF]">
                              {opt.title}
                            </span>
                            {opt.badge && (
                              <span className="text-[11px] font-semibold text-[#5B5FEF] whitespace-nowrap">
                                {opt.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#5C5B57] dark:text-[#A1A09A] mt-0.5 leading-relaxed">
                            {opt.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#E3E1D9] dark:border-[#2E2E2B] text-xs">
                  <div>
                    <div className="text-[#5C5B57] dark:text-[#A1A09A]">{t.exportModal.summaryPages}</div>
                    <div className="font-bold font-mono-nums text-[#141413] dark:text-[#F4F3EF] mt-0.5">
                      {pages.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5C5B57] dark:text-[#A1A09A]">{t.exportModal.summarySize}</div>
                    <div className="font-bold text-[#141413] dark:text-[#F4F3EF] mt-0.5">
                      {config.paperSize}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5C5B57] dark:text-[#A1A09A]">{t.exportModal.summaryLang}</div>
                    <div className="font-bold text-[#141413] dark:text-[#F4F3EF] mt-0.5">
                      {config.contentLocale.toUpperCase()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5C5B57] dark:text-[#A1A09A]">{t.exportModal.summaryWatermark}</div>
                    <div className="font-bold text-[#141413] dark:text-[#F4F3EF] mt-0.5">
                      {showWatermark ? t.exportModal.watermarkFree : t.exportModal.watermarkNone}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="h-11 px-4 rounded-xl btn-tactile-secondary text-sm font-bold cursor-pointer"
                  >
                    {t.exportModal.cancel}
                  </button>
                  <button
                    type="button"
                    disabled={pages.length === 0}
                    onClick={handleExport}
                    className="flex-1 h-11 rounded-xl btn-tactile-primary text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    {t.exportModal.startExport}
                  </button>
                </div>
              </>
            )}

            {status === 'running' && (
              <div className="py-8 text-center">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-[#5B5FEF]/10 text-[#5B5FEF] flex items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1.4, ease: 'linear' }}
                  >
                    <PackageCheck className="w-8 h-8" />
                  </motion.div>
                </div>
                <h3 className="text-xl font-bold text-[#141413] dark:text-[#F4F3EF] mt-5">
                  {t.exportModal.progressSteps[stepIdx]}
                </h3>
                <div className="mt-5 h-2.5 w-full rounded-full bg-[#F0EFEA] dark:bg-[#222220] overflow-hidden">
                  <motion.div
                    className="h-full bg-[#5B5FEF] rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.2 }}
                  />
                </div>
                <div className="mt-2 text-sm font-mono-nums font-semibold text-[#5C5B57] dark:text-[#A1A09A]">
                  {progress}%
                </div>
              </div>
            )}

            {status === 'done' && (
              <div className="py-6 text-center">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h3 className="text-2xl font-extrabold text-[#141413] dark:text-[#F4F3EF] mt-5">
                  {t.exportModal.doneTitle}
                </h3>
                <p className="text-sm text-[#5C5B57] dark:text-[#A1A09A] mt-2 max-w-sm mx-auto">
                  {t.exportModal.doneSubtitle}
                </p>
                <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => triggerDownloads(lastBlobs.pdf, lastBlobs.docx, lastBlobs.baseName)}
                    className="flex-1 h-11 rounded-xl border border-[#E3E1D9] dark:border-[#2E2E2B] text-sm font-semibold text-[#141413] dark:text-[#F4F3EF] hover:bg-[#F0EFEA] dark:hover:bg-[#222220] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    {t.exportModal.downloadAgain}
                  </button>
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="flex-1 h-11 rounded-xl bg-[#141413] dark:bg-[#F4F3EF] text-white dark:text-[#141413] text-sm font-bold cursor-pointer"
                  >
                    {t.exportModal.backToStudio}
                  </button>
                </div>
              </div>
            )}

            {status === 'error' && (
              <div className="py-6 text-center">
                <p className="text-sm font-semibold text-[#FF6B57]">{t.exportModal.errorText}</p>
                <button
                  type="button"
                  onClick={() => setStatus('idle')}
                  className="mt-4 px-5 py-2.5 rounded-xl bg-[#141413] dark:bg-[#F4F3EF] text-white dark:text-[#141413] text-sm font-bold cursor-pointer"
                >
                  {t.exportModal.backToStudio}
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
