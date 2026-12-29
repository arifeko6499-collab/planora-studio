import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  HorizontalPositionRelativeFrom,
  ImageRun,
  Packer,
  PageBreak,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  TextWrappingType,
  VerticalPositionRelativeFrom,
  WidthType,
} from 'docx';
import { getThemePreset } from '../config/themes';
import { TRANSLATIONS } from '../i18n/translations';
import { PlannerConfig, PreviewPage } from '../types/planner';
import { getMonthCalendarCells } from './plannerBuilder';
import {
  dataUrlToUint8Array,
  renderLogoWithOpacity,
  renderProcessedBackgroundDataUrl,
  shouldShowBgOnPage,
} from './imageProcessor';

function stripHash(hex: string): string {
  return hex.replace('#', '').toUpperCase();
}

function makeCell(
  text: string,
  options: {
    bold?: boolean;
    color?: string;
    fill?: string;
    size?: number;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    borderColor?: string;
    widthPct?: number;
  } = {}
): TableCell {
  const bColor = stripHash(options.borderColor || '#DDDAD2');
  return new TableCell({
    width: options.widthPct ? { size: options.widthPct, type: WidthType.PERCENTAGE } : undefined,
    shading: options.fill
      ? { type: ShadingType.CLEAR, color: 'auto', fill: stripHash(options.fill) }
      : undefined,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: bColor },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: bColor },
      left: { style: BorderStyle.SINGLE, size: 4, color: bColor },
      right: { style: BorderStyle.SINGLE, size: 4, color: bColor },
    },
    margins: { top: 80, bottom: 80, left: 110, right: 110 },
    children: [
      new Paragraph({
        alignment: options.align || AlignmentType.LEFT,
        children: [
          new TextRun({
            text,
            bold: options.bold,
            color: stripHash(options.color || '#141413'),
            size: options.size || 18,
            font: 'Calibri',
          }),
        ],
      }),
    ],
  });
}

export async function exportPlannerToDocx(
  config: PlannerConfig,
  pages: PreviewPage[],
  showWatermark: boolean,
  onProgress?: (pct: number, stepIndex: number) => void,
  allowBranding = false
): Promise<Blob> {
  const theme = getThemePreset(config.themeId);
  const accent = stripHash(config.customAccent || theme.accent);
  const ink = stripHash(theme.ink);
  const muted = stripHash(theme.muted);
  const line = stripHash(theme.line);
  const tint = stripHash(theme.surfaceTint);

  const dict = TRANSLATIONS[config.contentLocale];
  const p = dict.plannerContent;
  const monthName = p.months[config.monthIndex] ?? p.months[0];
  const daysShort = config.startDay === 'monday' ? p.daysShortMon : p.daysShortSun;
  const daysFull = config.startDay === 'monday' ? p.daysFullMon : p.daysFullSun;

  const isLandscape = config.orientation === 'landscape';
  // Page sizes in twips (1 mm = 56.6929 twips; 1 px @ 96 DPI = 15 twips)
  const sizeMap = {
    A4: { width: 11906, height: 16838 },
    A5: { width: 8391, height: 11906 },
    LETTER: { width: 12240, height: 15840 },
  };
  const baseSize = sizeMap[config.paperSize];
  const pageWTwips = isLandscape ? baseSize.height : baseSize.width;
  const pageHTwips = isLandscape ? baseSize.width : baseSize.height;
  const pxW = Math.round(pageWTwips / 15);
  const pxH = Math.round(pageHTwips / 15);

  const bg = config.customBackground;
  const logo = config.brandLogo;
  const isHeaderBg = bg.placement === 'header';
  const coverBgPxH = isHeaderBg ? Math.round(pxH * 0.34) : pxH;
  const innerBgPxH = isHeaderBg ? Math.round(pxH * 0.14) : pxH;

  // Custom background photo is Studio only (allowBranding); strip it from
  // Free/Pro exports even if an old draft still has one enabled.
  const coverBgUrl = allowBranding && shouldShowBgOnPage(bg, true)
    ? await renderProcessedBackgroundDataUrl(bg, theme.coverBg, pxW, coverBgPxH, true, 'image/jpeg')
    : null;
  const innerBgUrl = allowBranding && shouldShowBgOnPage(bg, false)
    ? await renderProcessedBackgroundDataUrl(bg, theme.paperBg, pxW, innerBgPxH, false, 'image/jpeg')
    : null;
  const coverBgBytes = coverBgUrl ? dataUrlToUint8Array(coverBgUrl) : null;
  const innerBgBytes = innerBgUrl ? dataUrlToUint8Array(innerBgUrl) : null;

  const logoAsset =
    allowBranding && logo?.dataUrl
      ? await renderLogoWithOpacity(logo.dataUrl, logo.opacity)
      : null;
  const logoBytes = logoAsset ? dataUrlToUint8Array(logoAsset.dataUrl) : null;
  const showCoverLogo =
    Boolean(logoBytes && logoAsset) &&
    (logo.placement === 'cover' || logo.placement === 'cover_footer');
  const showFooterBranding =
    allowBranding &&
    (Boolean(logoBytes && logoAsset) || Boolean(logo?.handleText)) &&
    (logo.placement === 'footer' || logo.placement === 'cover_footer');

  const coverInk =
    coverBgBytes && bg.overlayTint === 'dark'
      ? 'FFFFFF'
      : coverBgBytes && bg.overlayTint === 'light'
      ? '141413'
      : ink;
  const coverMuted =
    coverBgBytes && bg.overlayTint === 'dark'
      ? 'E5E5E5'
      : coverBgBytes && bg.overlayTint === 'light'
      ? '4A4A46'
      : muted;

  const createBgParagraph = (bytes: Uint8Array, width: number, height: number) =>
    new Paragraph({
      spacing: { before: 0, after: 0, line: 20 },
      children: [
        new ImageRun({
          type: 'jpg',
          data: bytes,
          transformation: { width, height },
          floating: {
            horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: 0 },
            verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: 0 },
            behindDocument: true,
            allowOverlap: true,
            wrap: { type: TextWrappingType.NONE },
          },
        }),
      ],
    });

  // Only suppress alternating solid cell fills on full-page inner photo backgrounds so the photo stays visible
  const altRowFill = innerBgBytes && !isHeaderBg ? undefined : tint;

  onProgress?.(20, 0);

  const children: (Paragraph | Table)[] = [];

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    if (i > 0) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }

    onProgress?.(20 + Math.round(((i + 1) / pages.length) * 65), i < pages.length / 2 ? 1 : 2);
    await new Promise((r) => setTimeout(r, 30));

    if (page.kind === 'cover') {
      if (coverBgBytes) {
        children.push(createBgParagraph(coverBgBytes, pxW, coverBgPxH));
      }
      children.push(
        new Paragraph({
          spacing: { before: 400, after: 200 },
          children: [
            new TextRun({ text: `${p.coverBadge}   ·   ${config.year}`, bold: true, color: accent, size: 20 }),
          ],
        })
      );

      if (showCoverLogo && logoBytes && logoAsset) {
        const hPx = Math.max(24, Math.min(84, logo.size));
        const wPx = Math.max(12, Math.round(hPx * (logoAsset.width / logoAsset.height)));
        children.push(
          new Paragraph({
            spacing: { before: 1400, after: 200 },
            children: [
              new ImageRun({
                type: 'png',
                data: logoBytes,
                transformation: { width: wPx, height: hPx },
              }),
            ],
          })
        );
      }

      children.push(
        new Paragraph({
          spacing: { before: showCoverLogo ? 220 : 2200, after: 220 },
          children: [
            new TextRun({
              text: config.title || 'Planora Planner',
              bold: true,
              color: coverInk,
              size: 68,
              font: config.fontStyle === 'modern' ? 'Calibri' : 'Georgia',
            }),
          ],
        }),
        new Paragraph({
          spacing: { after: 600 },
          children: [new TextRun({ text: config.subtitle, color: coverMuted, size: 26 })],
        }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                makeCell(`${p.editionLabel.toUpperCase()}:  ${monthName} ${config.year}`, {
                  bold: true,
                  fill: tint,
                  borderColor: line,
                  color: ink,
                }),
                makeCell(`${p.preparedFor.toUpperCase()}:  ${config.brandName || 'Planora Studio'}`, {
                  bold: true,
                  fill: tint,
                  borderColor: line,
                  color: ink,
                }),
              ],
            }),
          ],
        }),
        new Paragraph({
          spacing: { before: 2200 },
          children: [
            new TextRun({
              text: `${config.paperSize} · ${isLandscape ? dict.studio.landscape : dict.studio.portrait} · ${pages.length} ${dict.exportModal.summaryPages}${allowBranding && logo.handleText ? ' · ' + logo.handleText : showWatermark ? ' · ' + p.watermarkText : ''}`,
              color: coverMuted,
              size: 16,
            }),
          ],
        })
      );
      continue;
    }

    if (innerBgBytes) {
      children.push(createBgParagraph(innerBgBytes, pxW, innerBgPxH));
    }

    if (page.kind === 'toc') {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { after: 120 },
          children: [new TextRun({ text: p.tocTitle, bold: true, color: ink, size: 40 })],
        }),
        new Paragraph({
          spacing: { after: 300 },
          children: [new TextRun({ text: p.tocSubtitle, color: muted, size: 20 })],
        }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: pages
            .filter((x) => x.kind !== 'cover' && x.kind !== 'toc')
            .map(
              (item) =>
                new TableRow({
                  children: [
                    makeCell(String(item.sectionNumber).padStart(2, '0'), {
                      bold: true,
                      color: accent,
                      borderColor: line,
                      widthPct: 12,
                    }),
                    makeCell(item.title, { bold: true, color: ink, borderColor: line, widthPct: 70 }),
                    makeCell(`${p.pageLabel} ${item.pageNumber}`, {
                      color: muted,
                      align: AlignmentType.RIGHT,
                      borderColor: line,
                      widthPct: 18,
                    }),
                  ],
                })
            ),
        })
      );
      continue;
    }

    // Section heading for modules & notes
    children.push(
      new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: `${p.sectionLabel.toUpperCase()} ${String(page.sectionNumber).padStart(2, '0')} · ${monthName.toUpperCase()} ${config.year}`,
            bold: true,
            color: accent,
            size: 16,
          }),
        ],
      }),
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 240 },
        children: [
          new TextRun({
            text: page.title,
            bold: true,
            color: ink,
            size: 36,
            font: config.fontStyle === 'modern' ? 'Calibri' : 'Georgia',
          }),
        ],
      })
    );

    if (page.kind === 'notes') {
      children.push(
        new Paragraph({
          spacing: { after: 200 },
          children: [new TextRun({ text: p.notesPrompt, color: muted, size: 18 })],
        }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: Array.from({ length: 16 }, () =>
            new TableRow({
              children: [makeCell(' ', { borderColor: line, size: 22 })],
            })
          ),
        })
      );
    } else if (page.moduleId === 'daily') {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                makeCell(p.daily.schedule, { bold: true, color: '#FFFFFF', fill: accent, borderColor: accent, widthPct: 55 }),
                makeCell(`${p.daily.topPriorities} / ${p.daily.tasks}`, { bold: true, color: '#FFFFFF', fill: accent, borderColor: accent, widthPct: 45 }),
              ],
            }),
            ...Array.from({ length: 12 }, (_, r) =>
              new TableRow({
                children: [
                  makeCell(`${String(7 + r).padStart(2, '0')}:00`, { color: muted, fill: r % 2 === 1 ? altRowFill : undefined, borderColor: line }),
                  makeCell(r < 3 ? `${r + 1}. ` : '☐  ', { color: ink, borderColor: line }),
                ],
              })
            ),
          ],
        })
      );
    } else if (page.moduleId === 'weekly') {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            ...daysFull.map((day, idx) =>
              new TableRow({
                children: [
                  makeCell(day, { bold: true, fill: tint, color: ink, borderColor: line, widthPct: 24 }),
                  makeCell(idx === 0 ? p.weekly.focusLabel + ': ' : '☐  ', { color: muted, borderColor: line, widthPct: 76 }),
                ],
              })
            ),
            new TableRow({
              children: [
                makeCell(p.weekly.winOfWeek, { bold: true, fill: tint, color: accent, borderColor: line }),
                makeCell(' ', { borderColor: line }),
              ],
            }),
          ],
        })
      );
    } else if (page.moduleId === 'monthly') {
      const cells = getMonthCalendarCells(config.year, config.monthIndex, config.startDay);
      const weeks: (number | null)[][] = [];
      for (let w = 0; w < cells.length; w += 7) weeks.push(cells.slice(w, w + 7));
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: daysShort.map((d) =>
                makeCell(d, { bold: true, align: AlignmentType.CENTER, fill: accent, color: '#FFFFFF', borderColor: accent })
              ),
            }),
            ...weeks.map(
              (wk) =>
                new TableRow({
                  children: wk.map((d) =>
                    makeCell(d ? `${d}\n ` : ' ', { color: ink, fill: d ? undefined : tint, borderColor: line, size: 16 })
                  ),
                })
            ),
          ],
        })
      );
    } else if (page.moduleId === 'habit') {
      const days = 14;
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                makeCell(p.habit.habitColumn, { bold: true, color: '#FFFFFF', fill: accent, borderColor: accent, widthPct: 30 }),
                ...Array.from({ length: days }, (_, d) =>
                  makeCell(String(d + 1), { bold: true, align: AlignmentType.CENTER, color: '#FFFFFF', fill: accent, borderColor: accent, size: 14 })
                ),
              ],
            }),
            ...[...p.habit.sampleHabits, '', '', ''].map((h, rIdx) =>
              new TableRow({
                children: [
                  makeCell(h, { color: ink, fill: rIdx % 2 === 1 ? altRowFill : undefined, borderColor: line }),
                  ...Array.from({ length: days }, () =>
                    makeCell('☐', { align: AlignmentType.CENTER, color: muted, borderColor: line, size: 14 })
                  ),
                ],
              })
            ),
          ],
        })
      );
    } else if (page.moduleId === 'budget') {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                makeCell(`${p.budget.summaryIncome}: `, { bold: true, fill: tint, borderColor: line }),
                makeCell(`${p.budget.summaryExpense}: `, { bold: true, fill: tint, borderColor: line }),
                makeCell(`${p.budget.summarySavings}: `, { bold: true, fill: tint, borderColor: line, color: accent }),
              ],
            }),
          ],
        }),
        new Paragraph({ spacing: { after: 160 }, children: [] }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [p.budget.dateCol, p.budget.itemCol, p.budget.categoryCol, p.budget.amountCol].map((h) =>
                makeCell(h, { bold: true, color: '#FFFFFF', fill: accent, borderColor: accent })
              ),
            }),
            ...Array.from({ length: 12 }, (_, r) =>
              new TableRow({
                children: [
                  makeCell(' ', { borderColor: line, fill: r % 2 === 1 ? altRowFill : undefined }),
                  makeCell(' ', { borderColor: line, fill: r % 2 === 1 ? altRowFill : undefined }),
                  makeCell(p.budget.sampleCategories[r] || ' ', { color: muted, borderColor: line, fill: r % 2 === 1 ? altRowFill : undefined }),
                  makeCell(config.contentLocale === 'id' ? 'Rp ' : '$ ', { align: AlignmentType.RIGHT, color: muted, borderColor: line, fill: r % 2 === 1 ? altRowFill : undefined }),
                ],
              })
            ),
          ],
        })
      );
    } else if (page.moduleId === 'todo') {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                makeCell(`${p.todo.q1Title} — ${p.todo.q1Sub}`, { bold: true, fill: tint, color: accent, borderColor: line }),
                makeCell(`${p.todo.q2Title} — ${p.todo.q2Sub}`, { bold: true, fill: tint, color: ink, borderColor: line }),
              ],
            }),
            new TableRow({
              children: [
                makeCell('☐ \n☐ \n☐ \n☐ \n☐ ', { borderColor: line }),
                makeCell('☐ \n☐ \n☐ \n☐ \n☐ ', { borderColor: line }),
              ],
            }),
            new TableRow({
              children: [
                makeCell(`${p.todo.q3Title} — ${p.todo.q3Sub}`, { bold: true, fill: tint, color: ink, borderColor: line }),
                makeCell(`${p.todo.q4Title} — ${p.todo.q4Sub}`, { bold: true, fill: tint, color: ink, borderColor: line }),
              ],
            }),
            new TableRow({
              children: [
                makeCell('☐ \n☐ \n☐ \n☐ \n☐ ', { borderColor: line }),
                makeCell('☐ \n☐ \n☐ \n☐ \n☐ ', { borderColor: line }),
              ],
            }),
          ],
        })
      );
    } else if (page.moduleId === 'gratitude') {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            p.gratitude.morningPrompt,
            p.gratitude.threeThings,
            p.gratitude.proudOf,
            p.gratitude.affirmation,
            p.gratitude.eveningPrompt,
          ].flatMap((prompt) => [
            new TableRow({ children: [makeCell(prompt, { bold: true, fill: tint, color: accent, borderColor: line })] }),
            new TableRow({ children: [makeCell(' \n \n ', { borderColor: line })] }),
          ]),
        })
      );
    } else {
      const genericMap: Record<string, { headers: string[]; rows: string[] }> = {
        meal: { headers: [config.contentLocale === 'id' ? 'Hari' : 'Day', p.meal.breakfast, p.meal.lunch, p.meal.dinner, p.meal.snacks], rows: daysFull },
        fitness: { headers: [p.fitness.workoutCol, p.fitness.setsCol, p.fitness.durationCol, p.fitness.intensityCol], rows: [...p.fitness.sampleActivities, '', '', ''] },
        study: { headers: [p.study.subjectCol, p.study.topicCol, p.study.dueCol, p.study.statusCol], rows: Array.from({ length: 10 }, () => '') },
        wedding: { headers: [p.wedding.vendorCol, p.wedding.contactCol, p.wedding.budgetCol, p.wedding.statusCol], rows: [...p.wedding.sampleTasks, '', '', ''] },
        content: { headers: [p.content.dateCol, p.content.platformCol, p.content.hookCol, p.content.formatCol, p.content.statusCol], rows: [...p.content.samplePlatforms, '', '', ''] },
      };
      const cfg = genericMap[page.moduleId || 'study'] ?? genericMap.study;
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: cfg.headers.map((h) => makeCell(h, { bold: true, color: '#FFFFFF', fill: accent, borderColor: accent })),
            }),
            ...cfg.rows.map((label, rIdx) =>
              new TableRow({
                children: cfg.headers.map((_, cIdx) =>
                  makeCell(
                    cIdx === (page.moduleId === 'content' ? 1 : 0) ? label : ' ',
                    { fill: rIdx % 2 === 1 ? altRowFill : undefined, borderColor: line }
                  )
                ),
              })
            ),
          ],
        })
      );
    }

    if (config.extras.dailyQuote && page.kind === 'module') {
      const quote = p.quotes[(page.pageNumber + config.monthIndex) % p.quotes.length];
      children.push(
        new Paragraph({
          spacing: { before: 220 },
          children: [new TextRun({ text: `"${quote}"`, italics: true, color: muted, size: 18 })],
        })
      );
    }

    if (showWatermark && !showFooterBranding) {
      children.push(
        new Paragraph({
          spacing: { before: 220 },
          alignment: AlignmentType.RIGHT,
          children: [new TextRun({ text: p.watermarkText, color: muted, size: 15 })],
        })
      );
    }
  }

  onProgress?.(92, 3);

  const footerAlign =
    logo?.align === 'left'
      ? AlignmentType.LEFT
      : logo?.align === 'center'
      ? AlignmentType.CENTER
      : AlignmentType.RIGHT;

  const footerRuns: (ImageRun | TextRun)[] = [];
  if (showFooterBranding) {
    if (logoBytes && logoAsset) {
      const fh = Math.max(14, Math.min(30, Math.round(logo.size * 0.42)));
      const fw = Math.max(10, Math.round(fh * (logoAsset.width / logoAsset.height)));
      footerRuns.push(
        new ImageRun({
          type: 'png',
          data: logoBytes,
          transformation: { width: fw, height: fh },
        })
      );
      if (logo.handleText) {
        footerRuns.push(new TextRun({ text: '  ', size: 15 }));
      }
    }
    if (logo.handleText) {
      footerRuns.push(
        new TextRun({
          text: logo.handleText,
          bold: true,
          color: muted,
          size: 16,
          font: 'Calibri',
        })
      );
    }
  }

  const defaultFooter = showFooterBranding
    ? new Footer({
        children: [
          new Paragraph({
            alignment: footerAlign,
            children: footerRuns,
          }),
        ],
      })
    : undefined;

  const doc = new Document({
    creator: config.brandName || 'Planora Studio',
    title: config.title,
    description: config.subtitle,
    sections: [
      {
        properties: {
          page: {
            size: {
              width: baseSize.width,
              height: baseSize.height,
              orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
            },
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        footers: defaultFooter ? { default: defaultFooter } : undefined,
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}
