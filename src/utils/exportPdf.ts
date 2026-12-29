import { jsPDF } from 'jspdf';
import { getThemePreset, PAPER_DIMENSIONS_MM } from '../config/themes';
import { TRANSLATIONS } from '../i18n/translations';
import { PlannerConfig, PreviewPage } from '../types/planner';
import { getMonthCalendarCells } from './plannerBuilder';
import {
  renderLogoWithOpacity,
  renderProcessedBackgroundDataUrl,
  shouldShowBgOnPage,
} from './imageProcessor';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixWithWhite(hex: string, ratio: number): [number, number, number] {
  const [r, g, b] = hexToRgb(hex);
  return [
    Math.round(r + (255 - r) * ratio),
    Math.round(g + (255 - g) * ratio),
    Math.round(b + (255 - b) * ratio),
  ];
}

export async function exportPlannerToPdf(
  config: PlannerConfig,
  pages: PreviewPage[],
  showWatermark: boolean,
  onProgress?: (pct: number, stepIndex: number) => void,
  allowBranding = false
): Promise<Blob> {
  const theme = getThemePreset(config.themeId);
  const accentHex = config.customAccent || theme.accent;
  const accentRgb = hexToRgb(accentHex);
  const accentSoftRgb = mixWithWhite(accentHex, 0.88);
  const paperRgb = hexToRgb(theme.paperBg);
  const coverBgRgb = hexToRgb(theme.coverBg);
  const coverTextRgb = hexToRgb(theme.coverText);
  const inkRgb = hexToRgb(theme.ink);
  const mutedRgb = hexToRgb(theme.muted);
  const lineRgb = hexToRgb(theme.line);
  const tintRgb = hexToRgb(theme.surfaceTint);

  const dict = TRANSLATIONS[config.contentLocale];
  const p = dict.plannerContent;
  const monthName = p.months[config.monthIndex] ?? p.months[0];
  const daysShort = config.startDay === 'monday' ? p.daysShortMon : p.daysShortSun;
  const daysFull = config.startDay === 'monday' ? p.daysFullMon : p.daysFullSun;

  const baseDim = PAPER_DIMENSIONS_MM[config.paperSize];
  const doc = new jsPDF({
    orientation: config.orientation,
    unit: 'mm',
    format: [baseDim.width, baseDim.height],
  });

  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const margin = config.paperSize === 'A5' ? 11 : 15;
  const cw = pw - margin * 2;
  const fontMain = config.fontStyle === 'modern' ? 'helvetica' : 'times';

  // Pre-render custom background photo and Studio brand logo offscreen for crisp fidelity
  const bg = config.customBackground;
  const logo = config.brandLogo;
  const isHeaderBg = bg.placement === 'header';
  const coverBgHeightMm = isHeaderBg ? ph * 0.36 : ph;
  const innerBgHeightMm = isHeaderBg ? ph * 0.145 : ph;

  // Custom background photo is Studio only (allowBranding); strip it from
  // Free/Pro exports even if an old draft still has one enabled.
  const bgCoverDataUrl = allowBranding && shouldShowBgOnPage(bg, true)
    ? await renderProcessedBackgroundDataUrl(
        bg,
        theme.coverBg,
        Math.round(pw * 6),
        Math.round(coverBgHeightMm * 6),
        true,
        'image/jpeg'
      )
    : null;

  const bgInnerDataUrl = allowBranding && shouldShowBgOnPage(bg, false)
    ? await renderProcessedBackgroundDataUrl(
        bg,
        theme.paperBg,
        Math.round(pw * 6),
        Math.round(innerBgHeightMm * 6),
        false,
        'image/jpeg'
      )
    : null;

  const logoAsset =
    allowBranding && logo?.dataUrl
      ? await renderLogoWithOpacity(logo.dataUrl, logo.opacity)
      : null;

  const showCoverLogo =
    Boolean(logoAsset) && (logo.placement === 'cover' || logo.placement === 'cover_footer');
  const showFooterBranding =
    allowBranding &&
    (Boolean(logoAsset) || Boolean(logo?.handleText)) &&
    (logo.placement === 'footer' || logo.placement === 'cover_footer');

  const effectiveCoverTextRgb: [number, number, number] =
    bgCoverDataUrl && bg.overlayTint === 'dark'
      ? [255, 255, 255]
      : bgCoverDataUrl && bg.overlayTint === 'light'
      ? [20, 20, 19]
      : coverTextRgb;

  const isEffectiveDarkCover = bgCoverDataUrl
    ? bg.overlayTint === 'dark' || (bg.overlayTint === 'none' && theme.isDarkCover)
    : theme.isDarkCover;

  const drawFooter = (page: PreviewPage) => {
    doc.setDrawColor(...lineRgb);
    doc.setLineWidth(0.25);
    doc.line(margin, ph - margin + 2, pw - margin, ph - margin + 2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...mutedRgb);

    const pageNumText = `${p.pageLabel} ${page.pageNumber} / ${pages.length}`;
    const pageNumW = doc.getTextWidth(pageNumText);
    doc.text(pageNumText, pw - margin, ph - margin + 6, { align: 'right' });

    if (showFooterBranding) {
      const gap = logoAsset && logo.handleText ? 2 : 0;
      const logoH = logoAsset ? Math.max(3.6, Math.min(7.5, logo.size * 0.115)) : 0;
      const logoW = logoAsset ? logoH * (logoAsset.width / logoAsset.height) : 0;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      const handleW = logo.handleText ? doc.getTextWidth(logo.handleText) : 0;
      const totalW = logoW + gap + handleW;
      const availableEnd = pw - margin - pageNumW - 6;
      const availableW = Math.max(20, availableEnd - margin);

      let startX = margin;
      if (logo.align === 'center') {
        startX = margin + (availableW - totalW) / 2;
      } else if (logo.align === 'right') {
        startX = availableEnd - totalW;
      }

      if (logoAsset) {
        doc.addImage(logoAsset.dataUrl, 'PNG', startX, ph - margin + 5.1 - logoH / 2, logoW, logoH);
      }
      if (logo.handleText) {
        doc.text(logo.handleText, startX + logoW + gap, ph - margin + 6);
      }
    } else {
      const leftText = showWatermark ? p.watermarkText : config.brandName || config.title;
      doc.text(leftText, margin, ph - margin + 6);
    }
  };

  const drawHeader = (page: PreviewPage) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...accentRgb);
    doc.text(
      `${p.sectionLabel.toUpperCase()} ${String(page.sectionNumber).padStart(2, '0')}  ·  ${monthName.toUpperCase()} ${config.year}`,
      margin,
      margin + 3
    );

    doc.setFont(fontMain, 'bold');
    doc.setFontSize(config.paperSize === 'A5' ? 15 : 19);
    doc.setTextColor(...inkRgb);
    doc.text(page.title, margin, margin + 10.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...mutedRgb);
    doc.text(config.brandName || 'Planora Studio', pw - margin, margin + 4, { align: 'right' });
    doc.setTextColor(...inkRgb);
    doc.text(config.paperSize, pw - margin, margin + 8.5, { align: 'right' });

    doc.setDrawColor(...lineRgb);
    doc.setLineWidth(0.35);
    doc.line(margin, margin + 13.5, pw - margin, margin + 13.5);
  };

  const drawQuoteBanner = (page: PreviewPage, bottomY: number) => {
    if (!config.extras.dailyQuote) return;
    const quote = p.quotes[(page.pageNumber + config.monthIndex) % p.quotes.length];
    doc.setFillColor(...accentSoftRgb);
    doc.roundedRect(margin, bottomY - 9, cw, 7.5, 1.5, 1.5, 'F');
    doc.setFont('times', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(...inkRgb);
    doc.text(`"${quote}"`, margin + 3, bottomY - 4.2);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...accentRgb);
    doc.text(p.dailyQuoteLabel.toUpperCase(), pw - margin - 3, bottomY - 4.2, { align: 'right' });
  };

  onProgress?.(15, 0);

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    if (i > 0) doc.addPage([baseDim.width, baseDim.height], config.orientation);

    const pct = 15 + Math.round(((i + 1) / pages.length) * 70);
    onProgress?.(pct, i < pages.length / 2 ? 1 : 2);
    // Allow browser paint cycle for smooth progress bar
    await new Promise((r) => setTimeout(r, 40));

    if (page.kind === 'cover') {
      doc.setFillColor(...coverBgRgb);
      doc.rect(0, 0, pw, ph, 'F');

      if (bgCoverDataUrl) {
        doc.addImage(bgCoverDataUrl, 'JPEG', 0, 0, pw, coverBgHeightMm);
      }

      const frameColor: [number, number, number] = isEffectiveDarkCover ? [255, 255, 255] : lineRgb;
      doc.setDrawColor(...frameColor);
      doc.setLineWidth(0.3);
      doc.rect(8, 8, pw - 16, ph - 16);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...effectiveCoverTextRgb);
      doc.text(p.coverBadge, margin, margin + 8);
      doc.text(String(config.year), pw - margin, margin + 8, { align: 'right' });

      const midY = ph * 0.43;
      if (showCoverLogo && logoAsset) {
        let logoH = Math.max(6, Math.min(24, logo.size * 0.28));
        let logoW = logoH * (logoAsset.width / logoAsset.height);
        const maxLogoW = cw * 0.55;
        if (logoW > maxLogoW) {
          const s = maxLogoW / logoW;
          logoW = maxLogoW;
          logoH *= s;
        }
        doc.addImage(logoAsset.dataUrl, 'PNG', margin, midY - 17 - logoH, logoW, logoH);
      }

      doc.setFillColor(...accentRgb);
      doc.rect(margin, midY - 12, 22, 2, 'F');

      doc.setFont(fontMain, 'bold');
      doc.setFontSize(config.paperSize === 'A5' ? 28 : 38);
      doc.setTextColor(...effectiveCoverTextRgb);
      const titleLines = doc.splitTextToSize(config.title || 'Planner', cw);
      doc.text(titleLines, margin, midY);

      const afterTitleY = midY + titleLines.length * (config.paperSize === 'A5' ? 11 : 14);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(...effectiveCoverTextRgb);
      const subLines = doc.splitTextToSize(config.subtitle || '', cw * 0.85);
      doc.text(subLines, margin, afterTitleY + 2);

      const infoY = afterTitleY + subLines.length * 6 + 14;
      const ruleColor: [number, number, number] = isEffectiveDarkCover ? [200, 200, 200] : lineRgb;
      doc.setDrawColor(...ruleColor);
      doc.line(margin, infoY, pw - margin, infoY);
      doc.setFontSize(8);
      doc.text(p.editionLabel.toUpperCase(), margin, infoY + 7);
      doc.text(p.preparedFor.toUpperCase(), margin + cw * 0.5, infoY + 7);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text(`${monthName} ${config.year}`, margin, infoY + 13);
      doc.text(config.brandName || 'Planora Studio', margin + cw * 0.5, infoY + 13);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(
        `${config.paperSize} · ${config.orientation.toUpperCase()} · ${pages.length} ${dict.exportModal.summaryPages}`,
        margin,
        ph - margin
      );
      if (allowBranding && logo.handleText) {
        doc.setFont('helvetica', 'bold');
        doc.text(logo.handleText, pw - margin, ph - margin, { align: 'right' });
      } else if (showWatermark) {
        doc.text('Planora Studio Free', pw - margin, ph - margin, { align: 'right' });
      }
      continue;
    }

    doc.setFillColor(...paperRgb);
    doc.rect(0, 0, pw, ph, 'F');
    if (bgInnerDataUrl) {
      doc.addImage(bgInnerDataUrl, 'JPEG', 0, 0, pw, innerBgHeightMm);
    }

    if (page.kind === 'toc') {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...accentRgb);
      doc.text(`${monthName.toUpperCase()} ${config.year}`, margin, margin + 4);
      doc.setFont(fontMain, 'bold');
      doc.setFontSize(22);
      doc.setTextColor(...inkRgb);
      doc.text(p.tocTitle, margin, margin + 12);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...mutedRgb);
      doc.text(p.tocSubtitle, margin, margin + 18);
      doc.setDrawColor(...lineRgb);
      doc.line(margin, margin + 22, pw - margin, margin + 22);

      let rowY = margin + 32;
      const items = pages.filter((x) => x.kind !== 'cover' && x.kind !== 'toc');
      items.forEach((item) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...accentRgb);
        doc.text(String(item.sectionNumber).padStart(2, '0'), margin, rowY);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...inkRgb);
        doc.text(item.title, margin + 10, rowY);
        doc.setTextColor(...mutedRgb);
        doc.text(`${p.pageLabel} ${item.pageNumber}`, pw - margin, rowY, { align: 'right' });
        doc.setDrawColor(...lineRgb);
        doc.setLineWidth(0.2);
        doc.line(margin, rowY + 3, pw - margin, rowY + 3);
        rowY += 10.5;
      });
      drawFooter(page);
      continue;
    }

    if (page.kind === 'notes') {
      drawHeader(page);
      const startY = margin + 22;
      const endY = ph - margin - 4;
      const step = 7.5;
      doc.setDrawColor(...lineRgb);
      doc.setLineWidth(0.22);
      for (let y = startY; y < endY; y += step) {
        doc.line(margin, y, pw - margin, y);
      }
      drawFooter(page);
      continue;
    }

    // Module pages
    drawHeader(page);
    const contentTop = margin + 18;
    const contentBottom = ph - margin - (config.extras.dailyQuote ? 12 : 3);
    const ch = contentBottom - contentTop;

    switch (page.moduleId) {
      case 'daily': {
        const leftW = cw * 0.56;
        const rightX = margin + leftW + 4;
        const rightW = cw - leftW - 4;
        doc.setDrawColor(...lineRgb);
        doc.roundedRect(margin, contentTop, leftW, ch, 1.5, 1.5);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...accentRgb);
        doc.text(p.daily.schedule.toUpperCase(), margin + 3, contentTop + 5.5);
        const hrs = config.orientation === 'landscape' ? 9 : 14;
        const rowH = (ch - 9) / hrs;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        for (let r = 0; r < hrs; r++) {
          const y = contentTop + 9 + r * rowH;
          doc.setTextColor(...mutedRgb);
          doc.text(`${String(6 + r).padStart(2, '0')}:00`, margin + 3, y + rowH * 0.65);
          doc.setDrawColor(...lineRgb);
          doc.line(margin + 3, y + rowH, margin + leftW - 3, y + rowH);
        }

        // Right column: priorities, tasks, water
        const priH = ch * 0.25;
        doc.setFillColor(...tintRgb);
        doc.roundedRect(rightX, contentTop, rightW, priH, 1.5, 1.5, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...accentRgb);
        doc.text(p.daily.topPriorities.toUpperCase(), rightX + 3, contentTop + 5.5);
        for (let n = 1; n <= 3; n++) {
          const y = contentTop + 9 + (n - 1) * ((priH - 11) / 3);
          doc.setFillColor(...accentRgb);
          doc.circle(rightX + 5, y + 3, 2, 'F');
          doc.setTextColor(255, 255, 255);
          doc.setFontSize(6.5);
          doc.text(String(n), rightX + 5, y + 4.1, { align: 'center' });
          doc.setDrawColor(...lineRgb);
          doc.line(rightX + 9, y + 5, rightX + rightW - 3, y + 5);
        }

        const waterH = 18;
        const taskY = contentTop + priH + 4;
        const taskH = ch - priH - waterH - 8;
        doc.setDrawColor(...lineRgb);
        doc.roundedRect(rightX, taskY, rightW, taskH, 1.5, 1.5);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...accentRgb);
        doc.text(p.daily.tasks.toUpperCase(), rightX + 3, taskY + 5.5);
        const taskRows = config.orientation === 'landscape' ? 5 : 9;
        for (let t = 0; t < taskRows; t++) {
          const y = taskY + 9 + t * ((taskH - 12) / taskRows);
          doc.setDrawColor(...mutedRgb);
          doc.rect(rightX + 3, y + 1, 2.8, 2.8);
          doc.setDrawColor(...lineRgb);
          doc.line(rightX + 8, y + 4, rightX + rightW - 3, y + 4);
        }

        const waterY = contentBottom - waterH;
        doc.setDrawColor(...lineRgb);
        doc.roundedRect(rightX, waterY, rightW, waterH, 1.5, 1.5);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(...mutedRgb);
        doc.text(p.daily.waterIntake.toUpperCase(), rightX + 3, waterY + 5.5);
        for (let w = 0; w < 8; w++) {
          doc.setDrawColor(...accentRgb);
          doc.circle(rightX + 6 + w * ((rightW - 12) / 7), waterY + 12, 2.2);
        }
        break;
      }

      case 'weekly': {
        const cols = 2;
        const rows = 4;
        const gap = 3;
        const cardW = (cw - gap) / cols;
        const cardH = (ch - gap * (rows - 1)) / rows;
        for (let idx = 0; idx < 8; idx++) {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const x = margin + col * (cardW + gap);
          const y = contentTop + row * (cardH + gap);
          const isFocus = idx === 7;
          if (isFocus) {
            doc.setFillColor(...accentSoftRgb);
            doc.roundedRect(x, y, cardW, cardH, 1.5, 1.5, 'FD');
          } else {
            doc.setFillColor(...(idx < 2 ? tintRgb : paperRgb));
            doc.roundedRect(x, y, cardW, cardH, 1.5, 1.5, 'FD');
          }
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(...(isFocus ? accentRgb : inkRgb));
          doc.text(isFocus ? p.weekly.winOfWeek : daysFull[idx], x + 3, y + 6);
          doc.setDrawColor(...lineRgb);
          doc.line(x + 3, y + 8, x + cardW - 3, y + 8);
          for (let l = 1; l <= 3; l++) {
            const ly = y + 8 + l * ((cardH - 11) / 3.2);
            doc.line(x + 3, ly, x + cardW - 3, ly);
          }
        }
        break;
      }

      case 'monthly': {
        const cells = getMonthCalendarCells(config.year, config.monthIndex, config.startDay);
        const totalRows = Math.ceil(cells.length / 7);
        const calH = ch - 26;
        const cellW = cw / 7;
        const headerH = 7;
        const cellH = (calH - headerH) / totalRows;

        doc.setFillColor(...accentSoftRgb);
        doc.rect(margin, contentTop, cw, headerH, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...accentRgb);
        daysShort.forEach((d, idx) => {
          doc.text(d.toUpperCase(), margin + idx * cellW + cellW / 2, contentTop + 4.8, { align: 'center' });
        });

        cells.forEach((day, idx) => {
          const col = idx % 7;
          const row = Math.floor(idx / 7);
          const x = margin + col * cellW;
          const y = contentTop + headerH + row * cellH;
          doc.setFillColor(...(day ? paperRgb : tintRgb));
          doc.setDrawColor(...lineRgb);
          doc.rect(x, y, cellW, cellH, 'FD');
          if (day) {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(...inkRgb);
            doc.text(String(day), x + 2, y + 4.5);
          }
        });

        const boxY = contentTop + calH + 4;
        const boxW = (cw - 4) / 2;
        [p.monthly.goalsLabel, p.monthly.keyDatesLabel].forEach((lbl, idx) => {
          const x = margin + idx * (boxW + 4);
          doc.setDrawColor(...lineRgb);
          doc.roundedRect(x, boxY, boxW, 20, 1.5, 1.5);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.5);
          doc.setTextColor(...accentRgb);
          doc.text(lbl.toUpperCase(), x + 3, boxY + 5);
          doc.line(x + 3, boxY + 11, x + boxW - 3, boxY + 11);
          doc.line(x + 3, boxY + 16, x + boxW - 3, boxY + 16);
        });
        break;
      }

      case 'habit': {
        const habits = [...p.habit.sampleHabits, '', '', '', ''];
        const daysCount = 15;
        const labelW = cw * 0.34;
        const dayW = (cw - labelW) / daysCount;
        const rowsCount = Math.min(habits.length, config.orientation === 'landscape' ? 7 : 10);
        const rowH = Math.min(12, (ch - 26) / (rowsCount + 1));

        doc.setFillColor(...accentSoftRgb);
        doc.rect(margin, contentTop, cw, rowH, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(...accentRgb);
        doc.text(p.habit.habitColumn.toUpperCase(), margin + 2.5, contentTop + rowH * 0.62);
        doc.setTextColor(...inkRgb);
        for (let d = 0; d < daysCount; d++) {
          doc.text(String(d + 1), margin + labelW + d * dayW + dayW / 2, contentTop + rowH * 0.62, {
            align: 'center',
          });
        }

        for (let r = 0; r < rowsCount; r++) {
          const y = contentTop + rowH * (r + 1);
          doc.setDrawColor(...lineRgb);
          doc.rect(margin, y, cw, rowH);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8);
          doc.setTextColor(...inkRgb);
          doc.text(habits[r] || '', margin + 2.5, y + rowH * 0.62);
          for (let d = 0; d < daysCount; d++) {
            const cx = margin + labelW + d * dayW + dayW / 2;
            doc.rect(cx - 1.8, y + rowH / 2 - 1.8, 3.6, 3.6);
          }
        }
        break;
      }

      case 'budget': {
        const cardW = (cw - 8) / 3;
        const cardH = 18;
        [p.budget.summaryIncome, p.budget.summaryExpense, p.budget.summarySavings].forEach((lbl, idx) => {
          const x = margin + idx * (cardW + 4);
          doc.setFillColor(...(idx === 2 ? accentSoftRgb : tintRgb));
          doc.roundedRect(x, contentTop, cardW, cardH, 1.5, 1.5, 'FD');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7);
          doc.setTextColor(...mutedRgb);
          doc.text(lbl.toUpperCase(), x + 3, contentTop + 5.5);
          doc.setTextColor(...inkRgb);
          doc.setFontSize(9.5);
          doc.text(config.contentLocale === 'id' ? 'Rp _________' : '$ ________', x + 3, contentTop + 13);
        });

        const tableY = contentTop + cardH + 5;
        const rows = config.orientation === 'landscape' ? 9 : 14;
        const rowH = (contentBottom - tableY) / (rows + 1);
        doc.setFillColor(...accentRgb);
        doc.rect(margin, tableY, cw, rowH, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(255, 255, 255);
        doc.text(p.budget.dateCol.toUpperCase(), margin + 3, tableY + rowH * 0.62);
        doc.text(p.budget.itemCol.toUpperCase(), margin + cw * 0.18, tableY + rowH * 0.62);
        doc.text(p.budget.categoryCol.toUpperCase(), margin + cw * 0.56, tableY + rowH * 0.62);
        doc.text(p.budget.amountCol.toUpperCase(), pw - margin - 3, tableY + rowH * 0.62, { align: 'right' });

        for (let r = 0; r < rows; r++) {
          const y = tableY + rowH * (r + 1);
          doc.setFillColor(...(r % 2 === 1 ? tintRgb : paperRgb));
          doc.setDrawColor(...lineRgb);
          doc.rect(margin, y, cw, rowH, 'FD');
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(...mutedRgb);
          doc.text(p.budget.sampleCategories[r] || '', margin + cw * 0.56, y + rowH * 0.62);
          doc.text(config.contentLocale === 'id' ? 'Rp' : '$', pw - margin - 3, y + rowH * 0.62, { align: 'right' });
        }
        break;
      }

      case 'todo': {
        const quads = [
          { title: p.todo.q1Title, sub: p.todo.q1Sub, bg: accentSoftRgb },
          { title: p.todo.q2Title, sub: p.todo.q2Sub, bg: tintRgb },
          { title: p.todo.q3Title, sub: p.todo.q3Sub, bg: tintRgb },
          { title: p.todo.q4Title, sub: p.todo.q4Sub, bg: paperRgb },
        ];
        const gap = 4;
        const qw = (cw - gap) / 2;
        const qh = (ch - 24 - gap) / 2;
        quads.forEach((q, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const x = margin + col * (qw + gap);
          const y = contentTop + row * (qh + gap);
          doc.setFillColor(...q.bg);
          doc.setDrawColor(...lineRgb);
          doc.roundedRect(x, y, qw, qh, 1.5, 1.5, 'FD');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(...inkRgb);
          doc.text(q.title, x + 3, y + 6);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7);
          doc.setTextColor(...accentRgb);
          doc.text(q.sub, x + 3, y + 10);
          for (let l = 0; l < 5; l++) {
            const ly = y + 16 + l * ((qh - 20) / 5);
            doc.setDrawColor(...mutedRgb);
            doc.rect(x + 3, ly, 2.8, 2.8);
            doc.setDrawColor(...lineRgb);
            doc.line(x + 8, ly + 2.8, x + qw - 3, ly + 2.8);
          }
        });
        const inboxY = contentBottom - 19;
        doc.setDrawColor(...lineRgb);
        doc.roundedRect(margin, inboxY, cw, 18, 1.5, 1.5);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...accentRgb);
        doc.text(p.todo.inboxTitle.toUpperCase(), margin + 3, inboxY + 5.5);
        doc.line(margin + 3, inboxY + 12, pw - margin - 3, inboxY + 12);
        break;
      }

      case 'gratitude': {
        const blocks = [
          { title: p.gratitude.morningPrompt, lines: 3, tinted: false },
          { title: p.gratitude.threeThings, lines: 3, tinted: false },
          { title: p.gratitude.proudOf, lines: 2, tinted: false },
          { title: p.gratitude.affirmation, lines: 2, tinted: true },
          { title: p.gratitude.eveningPrompt, lines: 2, tinted: false },
        ];
        const bGap = 3.5;
        const bH = (ch - bGap * (blocks.length - 1)) / blocks.length;
        blocks.forEach((b, idx) => {
          const y = contentTop + idx * (bH + bGap);
          doc.setFillColor(...(b.tinted ? accentSoftRgb : tintRgb));
          doc.setDrawColor(...lineRgb);
          doc.roundedRect(margin, y, cw, bH, 1.5, 1.5, 'FD');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(...(b.tinted ? accentRgb : inkRgb));
          doc.text(b.title, margin + 3.5, y + 6.5);
          for (let l = 1; l <= b.lines; l++) {
            const ly = y + 7 + l * ((bH - 10) / b.lines);
            doc.line(margin + 3.5, ly, pw - margin - 3.5, ly);
          }
        });
        break;
      }

      default: {
        // Generic clean multi-column table renderer for meal, fitness, study, wedding, content
        const colConfigs: Record<string, { headers: string[]; rows: string[] }> = {
          meal: {
            headers: [config.contentLocale === 'id' ? 'Hari' : 'Day', p.meal.breakfast, p.meal.lunch, p.meal.dinner, p.meal.snacks],
            rows: daysFull,
          },
          fitness: {
            headers: [p.fitness.workoutCol, p.fitness.setsCol, p.fitness.durationCol, p.fitness.intensityCol],
            rows: [...p.fitness.sampleActivities, '', '', '', ''],
          },
          study: {
            headers: [p.study.subjectCol, p.study.topicCol, p.study.dueCol, p.study.statusCol],
            rows: Array.from({ length: 10 }, () => ''),
          },
          wedding: {
            headers: [p.wedding.vendorCol, p.wedding.contactCol, p.wedding.budgetCol, p.wedding.statusCol],
            rows: [...p.wedding.sampleTasks, '', '', '', ''],
          },
          content: {
            headers: [p.content.dateCol, p.content.platformCol, p.content.hookCol, p.content.formatCol, p.content.statusCol],
            rows: [...p.content.samplePlatforms, '', '', '', ''],
          },
        };
        const cfg = colConfigs[page.moduleId || 'study'] ?? colConfigs.study;
        const rowsCount = Math.min(cfg.rows.length, config.orientation === 'landscape' ? 8 : 11);
        const colW = cw / cfg.headers.length;
        const rowH = Math.min(14, ch / (rowsCount + 1));

        doc.setFillColor(...accentRgb);
        doc.rect(margin, contentTop, cw, rowH, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(255, 255, 255);
        cfg.headers.forEach((h, cIdx) => {
          doc.text(h.toUpperCase(), margin + cIdx * colW + 2.5, contentTop + rowH * 0.62);
        });

        for (let r = 0; r < rowsCount; r++) {
          const y = contentTop + rowH * (r + 1);
          doc.setFillColor(...(r % 2 === 1 ? tintRgb : paperRgb));
          doc.setDrawColor(...lineRgb);
          doc.rect(margin, y, cw, rowH, 'FD');
          for (let c = 1; c < cfg.headers.length; c++) {
            doc.line(margin + c * colW, y, margin + c * colW, y + rowH);
          }
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8);
          doc.setTextColor(...inkRgb);
          const firstColText = cfg.rows[r] || '';
          const colOffset = page.moduleId === 'content' ? 1 : 0;
          doc.text(firstColText, margin + colOffset * colW + 2.5, y + rowH * 0.62);
        }
        break;
      }
    }

    drawQuoteBanner(page, contentBottom);
    drawFooter(page);
  }

  onProgress?.(95, 3);
  await new Promise((r) => setTimeout(r, 150));
  return doc.output('blob');
}
