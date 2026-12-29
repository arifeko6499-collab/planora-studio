import React from 'react';
import { getThemePreset, hexToRgba } from '../config/themes';
import { TRANSLATIONS } from '../i18n/translations';
import { PlannerConfig, PreviewPage } from '../types/planner';
import { getMonthCalendarCells } from '../utils/plannerBuilder';
import { shouldShowBgOnPage } from '../utils/imageProcessor';

interface PlannerPageRendererProps {
  config: PlannerConfig;
  page: PreviewPage;
  allPages: PreviewPage[];
  showWatermark: boolean;
  allowBranding?: boolean;
  scale?: number;
}

export const PlannerPageRenderer: React.FC<PlannerPageRendererProps> = ({
  config,
  page,
  allPages,
  showWatermark,
  allowBranding = false,
  scale = 1,
}) => {
  const theme = getThemePreset(config.themeId);
  const bg = config.customBackground;
  const logo = config.brandLogo;
  const showCoverLogo = allowBranding && Boolean(logo?.dataUrl) && (logo.placement === 'cover' || logo.placement === 'cover_footer');
  const showFooterLogo = allowBranding && (Boolean(logo?.dataUrl) || Boolean(logo?.handleText)) && (logo.placement === 'footer' || logo.placement === 'cover_footer');
  const accent = config.customAccent || theme.accent;
  const accentSoft = config.customAccent ? hexToRgba(config.customAccent, 0.12) : theme.accentSoft;
  const dict = TRANSLATIONS[config.contentLocale];
  const p = dict.plannerContent;
  const monthName = p.months[config.monthIndex] ?? p.months[0];
  const daysShort = config.startDay === 'monday' ? p.daysShortMon : p.daysShortSun;
  const daysFull = config.startDay === 'monday' ? p.daysFullMon : p.daysFullSun;

  const isLandscape = config.orientation === 'landscape';
  const baseWidth = config.paperSize === 'A5' ? (isLandscape ? 580 : 410) : isLandscape ? 680 : 490;
  const baseHeight =
    config.paperSize === 'LETTER'
      ? isLandscape
        ? 525
        : 634
      : isLandscape
      ? Math.round(baseWidth * (210 / 297))
      : Math.round(baseWidth * (297 / 210));

  const headingFontClass =
    config.fontStyle === 'editorial'
      ? 'font-editorial'
      : config.fontStyle === 'classic'
      ? 'font-editorial tracking-tight'
      : 'font-sans tracking-tight';

  const quote = p.quotes[(page.pageNumber + config.monthIndex) % p.quotes.length];

  const renderHeader = (subtitle?: string) => (
    <div
      className="flex items-end justify-between pb-2.5 mb-3 border-b"
      style={{ borderColor: theme.line }}
    >
      <div>
        <div className="text-[9px] font-medium uppercase tracking-[0.14em]" style={{ color: accent }}>
          {p.sectionLabel} {String(page.sectionNumber).padStart(2, '0')} · {monthName} {config.year}
        </div>
        <h3 className={`text-[18px] leading-tight font-bold mt-0.5 ${headingFontClass}`} style={{ color: theme.ink }}>
          {page.title}
        </h3>
        {subtitle && (
          <div className="text-[9px] mt-0.5" style={{ color: theme.muted }}>
            {subtitle}
          </div>
        )}
      </div>
      <div className="text-right">
        <div className="text-[8px] font-medium" style={{ color: theme.muted }}>
          {config.brandName || 'Planora Studio'}
        </div>
        <div className="text-[9px] font-mono-nums" style={{ color: theme.ink }}>
          {config.paperSize}
        </div>
      </div>
    </div>
  );

  const renderQuoteBanner = () =>
    config.extras.dailyQuote && page.kind === 'module' ? (
      <div
        className="mt-2.5 px-3 py-1.5 rounded-md text-[9px] italic flex items-center justify-between gap-2"
        style={{ backgroundColor: accentSoft, color: theme.ink }}
      >
        <span>“{quote}”</span>
        <span className="not-italic text-[8px] uppercase tracking-wider shrink-0" style={{ color: accent }}>
          {p.dailyQuoteLabel}
        </span>
      </div>
    ) : null;

  const renderBgLayer = (isCover: boolean) => {
    // Custom background photo is Studio Reseller only; an old draft opened
    // on Free/Pro must not render it in preview.
    if (!allowBranding || !bg || !shouldShowBgOnPage(bg, isCover) || !bg.dataUrl) return null;
    const isHeader = bg.placement === 'header';
    const opacity = (isCover ? bg.coverOpacity : bg.innerOpacity) / 100;
    const tintColor =
      bg.overlayTint === 'light'
        ? isCover
          ? 'rgba(255,255,255,0.34)'
          : 'rgba(255,255,255,0.42)'
        : bg.overlayTint === 'dark'
        ? isCover
          ? 'rgba(18,18,17,0.42)'
          : 'rgba(18,18,17,0.24)'
        : 'transparent';

    return (
      <div
        className={`absolute left-0 right-0 top-0 pointer-events-none overflow-hidden z-0 ${
          isHeader ? (isCover ? 'h-[36%]' : 'h-[86px]') : 'bottom-0'
        }`}
      >
        {bg.fit === 'tile' ? (
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `url(${bg.dataUrl})`,
              backgroundRepeat: 'repeat',
              backgroundSize: '120px auto',
              opacity,
              filter: bg.blur > 0 ? `blur(${bg.blur}px)` : undefined,
              transform: bg.blur > 0 ? 'scale(1.06)' : undefined,
            }}
          />
        ) : (
          <img
            src={bg.dataUrl}
            alt=""
            aria-hidden="true"
            className={`w-full h-full ${bg.fit === 'contain' ? 'object-contain' : 'object-cover'}`}
            style={{
              opacity,
              filter: bg.blur > 0 ? `blur(${bg.blur}px)` : undefined,
              transform: bg.blur > 0 ? 'scale(1.06)' : undefined,
            }}
          />
        )}
        {bg.overlayTint !== 'none' && (
          <div className="absolute inset-0" style={{ backgroundColor: tintColor }} />
        )}
      </div>
    );
  };

  const renderFooter = () => {
    const alignJustify =
      logo?.align === 'left'
        ? 'justify-start'
        : logo?.align === 'center'
        ? 'justify-center'
        : 'justify-end';

    return (
      <div
        className="relative z-10 mt-auto pt-2 border-t flex items-center justify-between gap-2 text-[8px]"
        style={{ borderColor: theme.line, color: theme.muted }}
      >
        <div className={`flex items-center gap-1.5 min-w-0 flex-1 ${showFooterLogo ? alignJustify : 'justify-start'}`}>
          {showFooterLogo ? (
            <>
              {logo.dataUrl && (
                <img
                  src={logo.dataUrl}
                  alt="Brand logo"
                  style={{
                    height: `${Math.max(12, Math.round(logo.size * 0.34))}px`,
                    opacity: logo.opacity / 100,
                  }}
                  className="w-auto object-contain shrink-0"
                />
              )}
              {logo.handleText && (
                <span className="truncate font-semibold" style={{ opacity: logo.opacity / 100 }}>
                  {logo.handleText}
                </span>
              )}
            </>
          ) : (
            <span className="truncate max-w-[65%]">
              {showWatermark ? p.watermarkText : config.brandName || config.title}
            </span>
          )}
        </div>
        <span className="font-mono-nums shrink-0">
          {p.pageLabel} {page.pageNumber} / {allPages.length}
        </span>
      </div>
    );
  };

  const coverUsesPhoto = bg && shouldShowBgOnPage(bg, true) && Boolean(bg.dataUrl);
  const coverTextColor =
    coverUsesPhoto && bg.overlayTint === 'dark'
      ? '#FFFFFF'
      : coverUsesPhoto && bg.overlayTint === 'light'
      ? '#141413'
      : theme.coverText;

  const renderCover = () => (
    <div
      className="w-full h-full flex flex-col justify-between p-8 relative overflow-hidden"
      style={{ backgroundColor: theme.coverBg, color: coverTextColor }}
    >
      {renderBgLayer(true)}

      {/* Subtle geometric editorial accent frame */}
      <div
        className="absolute inset-4 pointer-events-none rounded-sm border z-[1]"
        style={{
          borderColor:
            coverTextColor === '#FFFFFF' || theme.isDarkCover
              ? 'rgba(255,255,255,0.22)'
              : 'rgba(20,20,19,0.14)',
        }}
      />
      <div
        className="absolute top-0 right-0 w-28 h-28 pointer-events-none z-[1]"
        style={{
          background: `radial-gradient(circle at top right, ${hexToRgba(accent, 0.28)}, transparent 70%)`,
        }}
      />

      <div className="relative z-10 flex items-center justify-between text-[10px] tracking-[0.2em] uppercase opacity-85">
        <span>{p.coverBadge}</span>
        <span className="font-mono-nums">{config.year}</span>
      </div>

      <div className="relative z-10 my-auto py-8">
        {showCoverLogo && logo.dataUrl && (
          <img
            src={logo.dataUrl}
            alt="Brand logo"
            style={{
              height: `${logo.size}px`,
              opacity: logo.opacity / 100,
            }}
            className="w-auto max-w-[160px] object-contain mb-5"
          />
        )}
        <div className="w-12 h-1 rounded-full mb-5" style={{ backgroundColor: accent }} />
        <h1 className={`text-[34px] leading-[1.08] font-bold ${headingFontClass}`} style={{ textWrap: 'balance' }}>
          {config.title || (config.contentLocale === 'id' ? 'Buku Planner' : 'Planner Book')}
        </h1>
        <p className="text-[12px] mt-3 opacity-85 max-w-[85%] leading-relaxed">
          {config.subtitle}
        </p>

        <div
          className="mt-7 pt-4 border-t grid grid-cols-2 gap-3 text-[9px]"
          style={{
            borderColor:
              coverTextColor === '#FFFFFF' || theme.isDarkCover
                ? 'rgba(255,255,255,0.22)'
                : 'rgba(20,20,19,0.16)',
          }}
        >
          <div>
            <div className="opacity-70 uppercase tracking-wider">{p.editionLabel}</div>
            <div className="font-semibold mt-0.5">
              {monthName} {config.year}
            </div>
          </div>
          <div>
            <div className="opacity-70 uppercase tracking-wider">{p.preparedFor}</div>
            <div className="font-semibold mt-0.5 truncate">{config.brandName || 'Planora Studio'}</div>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between text-[9px] opacity-80">
        <span>
          {config.paperSize} · {isLandscape ? dict.studio.landscape : dict.studio.portrait} ·{' '}
          {allPages.length} {dict.exportModal.summaryPages.toLowerCase()}
        </span>
        <span className="font-semibold">
          {allowBranding && logo.handleText ? logo.handleText : showWatermark ? 'Planora Free' : ''}
        </span>
      </div>
    </div>
  );

  const renderToc = () => (
    <div
      className="w-full h-full flex flex-col p-6 relative overflow-hidden"
      style={{ backgroundColor: theme.paperBg, color: theme.ink }}
    >
      {renderBgLayer(false)}
      <div className="relative z-10 flex flex-col flex-1 min-h-0">
        <div className="pb-3 mb-4 border-b" style={{ borderColor: theme.line }}>
          <div className="text-[9px] uppercase tracking-[0.16em]" style={{ color: accent }}>
            {monthName} {config.year}
          </div>
          <h2 className={`text-[24px] font-bold mt-0.5 ${headingFontClass}`}>{p.tocTitle}</h2>
          <p className="text-[10px] mt-1" style={{ color: theme.muted }}>
            {p.tocSubtitle}
          </p>
        </div>

        <div className="flex-1 flex flex-col gap-1.5 overflow-hidden">
          {allPages
            .filter((item) => item.kind !== 'cover' && item.kind !== 'toc')
            .map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-2 border-b text-[11px]"
                style={{ borderColor: theme.line }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-nums text-[10px] font-semibold" style={{ color: accent }}>
                    {String(item.sectionNumber).padStart(2, '0')}
                  </span>
                  <span className="font-medium truncate">{item.title}</span>
                </div>
                <span className="font-mono-nums text-[10px] shrink-0" style={{ color: theme.muted }}>
                  {p.pageLabel} {item.pageNumber}
                </span>
              </div>
            ))}
        </div>
        {renderFooter()}
      </div>
    </div>
  );

  const renderNotes = () => (
    <div
      className="w-full h-full flex flex-col p-6 relative overflow-hidden"
      style={{ backgroundColor: theme.paperBg, color: theme.ink }}
    >
      {renderBgLayer(false)}
      <div className="relative z-10 flex flex-col flex-1 min-h-0">
        {renderHeader(p.notesPrompt)}
        <div className="flex-1 flex flex-col justify-between py-1">
          {Array.from({ length: isLandscape ? 11 : 17 }).map((_, i) => (
            <div key={i} className="border-b w-full h-5" style={{ borderColor: theme.line }} />
          ))}
        </div>
        {renderFooter()}
      </div>
    </div>
  );

  const renderModuleBody = () => {
    switch (page.moduleId) {
      case 'daily': {
        const hours = isLandscape ? [7, 9, 11, 13, 15, 17, 19, 21] : [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
        return (
          <div className="flex-1 grid grid-cols-12 gap-3 min-h-0">
            <div className="col-span-7 flex flex-col border rounded-md p-2.5" style={{ borderColor: theme.line }}>
              <div className="text-[9px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: accent }}>
                {p.daily.schedule}
              </div>
              <div className="flex-1 flex flex-col justify-between">
                {hours.map((h) => (
                  <div
                    key={h}
                    className="flex items-center gap-2 border-b text-[8.5px] flex-1 min-h-[16px]"
                    style={{ borderColor: theme.line }}
                  >
                    <span className="font-mono-nums w-8 shrink-0" style={{ color: theme.muted }}>
                      {String(h).padStart(2, '0')}:00
                    </span>
                    <div className="flex-1" />
                  </div>
                ))}
              </div>
            </div>
            <div className="col-span-5 flex flex-col gap-2.5 min-h-0">
              <div className="rounded-md p-2.5 border" style={{ backgroundColor: theme.surfaceTint, borderColor: theme.line }}>
                <div className="text-[9px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: accent }}>
                  {p.daily.topPriorities}
                </div>
                {[1, 2, 3].map((n) => (
                  <div key={n} className="flex items-center gap-2 py-1.5 border-b last:border-b-0" style={{ borderColor: theme.line }}>
                    <span className="w-3.5 h-3.5 rounded-full text-[8px] font-mono-nums flex items-center justify-center text-white shrink-0" style={{ backgroundColor: accent }}>
                      {n}
                    </span>
                    <span className="flex-1 h-2" />
                  </div>
                ))}
              </div>
              <div className="rounded-md p-2.5 border flex-1" style={{ borderColor: theme.line }}>
                <div className="text-[9px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: accent }}>
                  {p.daily.tasks}
                </div>
                {Array.from({ length: isLandscape ? 4 : 7 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-2 py-1.5 border-b last:border-b-0" style={{ borderColor: theme.line }}>
                    <span className="w-2.5 h-2.5 rounded-[2px] border shrink-0" style={{ borderColor: theme.muted }} />
                    <span className="flex-1" />
                  </div>
                ))}
              </div>
              <div className="rounded-md p-2 border" style={{ borderColor: theme.line }}>
                <div className="text-[8px] font-semibold uppercase tracking-wider mb-1" style={{ color: theme.muted }}>
                  {p.daily.waterIntake}
                </div>
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span key={i} className="w-3.5 h-3.5 rounded-full border" style={{ borderColor: accent }} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      }

      case 'weekly': {
        return (
          <div className="flex-1 grid grid-cols-2 gap-2 min-h-0">
            {daysFull.map((day, idx) => (
              <div
                key={day}
                className="border rounded-md p-2 flex flex-col justify-between"
                style={{ borderColor: theme.line, backgroundColor: idx < 2 ? theme.surfaceTint : 'transparent' }}
              >
                <div className="flex items-center justify-between pb-1 border-b" style={{ borderColor: theme.line }}>
                  <span className="text-[9.5px] font-semibold" style={{ color: theme.ink }}>
                    {day}
                  </span>
                  <span className="text-[8px] font-mono-nums" style={{ color: accent }}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <div className="flex-1 flex flex-col justify-around py-1">
                  {[0, 1, 2].map((line) => (
                    <div key={line} className="border-b border-dotted h-3" style={{ borderColor: theme.line }} />
                  ))}
                </div>
              </div>
            ))}
            <div className="border rounded-md p-2 flex flex-col" style={{ borderColor: theme.line, backgroundColor: accentSoft }}>
              <div className="text-[9px] font-semibold uppercase tracking-wider mb-1" style={{ color: accent }}>
                {p.weekly.winOfWeek}
              </div>
              <div className="flex-1 border-b border-dotted" style={{ borderColor: theme.line }} />
              <div className="text-[8px] mt-1.5 font-medium" style={{ color: theme.muted }}>
                {p.weekly.notesLabel}
              </div>
            </div>
          </div>
        );
      }

      case 'monthly': {
        const cells = getMonthCalendarCells(config.year, config.monthIndex, config.startDay);
        return (
          <div className="flex-1 flex flex-col gap-2 min-h-0">
            <div className="grid grid-cols-7 gap-1 text-center text-[8px] font-semibold uppercase tracking-wider" style={{ color: accent }}>
              {daysShort.map((d) => (
                <div key={d} className="py-1 rounded-sm" style={{ backgroundColor: accentSoft }}>
                  {d}
                </div>
              ))}
            </div>
            <div className="flex-1 grid grid-cols-7 gap-1">
              {cells.map((day, idx) => (
                <div
                  key={idx}
                  className="border rounded-[3px] p-1 flex flex-col"
                  style={{
                    borderColor: theme.line,
                    backgroundColor: day ? theme.paperBg : theme.surfaceTint,
                  }}
                >
                  {day && (
                    <span className="text-[8px] font-mono-nums font-medium" style={{ color: theme.ink }}>
                      {day}
                    </span>
                  )}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="border rounded-md p-2" style={{ borderColor: theme.line }}>
                <div className="text-[8px] font-semibold uppercase tracking-wider" style={{ color: accent }}>
                  {p.monthly.goalsLabel}
                </div>
                <div className="h-4 border-b" style={{ borderColor: theme.line }} />
                <div className="h-4 border-b" style={{ borderColor: theme.line }} />
              </div>
              <div className="border rounded-md p-2" style={{ borderColor: theme.line }}>
                <div className="text-[8px] font-semibold uppercase tracking-wider" style={{ color: accent }}>
                  {p.monthly.keyDatesLabel}
                </div>
                <div className="h-4 border-b" style={{ borderColor: theme.line }} />
                <div className="h-4 border-b" style={{ borderColor: theme.line }} />
              </div>
            </div>
          </div>
        );
      }

      case 'habit': {
        const dayNums = isLandscape ? 21 : 15;
        return (
          <div className="flex-1 flex flex-col gap-3 min-h-0">
            <div className="border rounded-md overflow-hidden flex-1 flex flex-col" style={{ borderColor: theme.line }}>
              <div
                className="grid items-center text-[7.5px] font-semibold px-2 py-1.5"
                style={{
                  gridTemplateColumns: `125px repeat(${dayNums}, 1fr)`,
                  backgroundColor: accentSoft,
                  color: theme.ink,
                }}
              >
                <span className="uppercase tracking-wider" style={{ color: accent }}>
                  {p.habit.habitColumn}
                </span>
                {Array.from({ length: dayNums }).map((_, d) => (
                  <span key={d} className="text-center font-mono-nums">
                    {d + 1}
                  </span>
                ))}
              </div>
              <div className="flex-1 flex flex-col justify-between">
                {[...p.habit.sampleHabits, '', '', '', ''].slice(0, isLandscape ? 6 : 9).map((habit, rowIdx) => (
                  <div
                    key={rowIdx}
                    className="grid items-center px-2 border-t flex-1"
                    style={{
                      gridTemplateColumns: `125px repeat(${dayNums}, 1fr)`,
                      borderColor: theme.line,
                    }}
                  >
                    <span className="text-[8.5px] truncate pr-2" style={{ color: theme.ink }}>
                      {habit}
                    </span>
                    {Array.from({ length: dayNums }).map((_, colIdx) => (
                      <div key={colIdx} className="flex items-center justify-center">
                        <span
                          className="w-2.5 h-2.5 rounded-[2px] border"
                          style={{
                            borderColor: theme.line,
                            backgroundColor: rowIdx < 3 && colIdx < 4 && (rowIdx + colIdx) % 2 === 0 ? accent : 'transparent',
                          }}
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {p.habit.sampleHabits.slice(0, 3).map((label) => (
                <div key={label} className="border rounded-md p-2" style={{ borderColor: theme.line, backgroundColor: theme.surfaceTint }}>
                  <div className="text-[8px] truncate font-medium" style={{ color: theme.muted }}>
                    {label}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[8px] font-mono-nums">
                    <span>{p.habit.monthlyGoal}: 25d</span>
                    <span style={{ color: accent }}>____</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'budget': {
        return (
          <div className="flex-1 flex flex-col gap-3 min-h-0">
            <div className="grid grid-cols-3 gap-2">
              {[p.budget.summaryIncome, p.budget.summaryExpense, p.budget.summarySavings].map((lbl, idx) => (
                <div
                  key={lbl}
                  className="border rounded-md p-2.5"
                  style={{ borderColor: theme.line, backgroundColor: idx === 2 ? accentSoft : theme.surfaceTint }}
                >
                  <div className="text-[8px] uppercase tracking-wider" style={{ color: theme.muted }}>
                    {lbl}
                  </div>
                  <div className="text-[11px] font-mono-nums font-semibold mt-1" style={{ color: theme.ink }}>
                    {config.contentLocale === 'id' ? 'Rp _________ ' : '$ ________'}
                  </div>
                </div>
              ))}
            </div>
            <div className="border rounded-md overflow-hidden flex-1 flex flex-col" style={{ borderColor: theme.line }}>
              <div
                className="grid grid-cols-12 px-2.5 py-1.5 text-[8px] font-semibold uppercase tracking-wider"
                style={{ backgroundColor: accent, color: '#FFFFFF' }}
              >
                <span className="col-span-2">{p.budget.dateCol}</span>
                <span className="col-span-4">{p.budget.itemCol}</span>
                <span className="col-span-3">{p.budget.categoryCol}</span>
                <span className="col-span-3 text-right">{p.budget.amountCol}</span>
              </div>
              <div className="flex-1 flex flex-col">
                {Array.from({ length: isLandscape ? 7 : 12 }).map((_, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-12 items-center px-2.5 border-b flex-1 text-[8.5px]"
                    style={{
                      borderColor: theme.line,
                      backgroundColor: i % 2 === 1 ? theme.surfaceTint : 'transparent',
                    }}
                  >
                    <span className="col-span-2" />
                    <span className="col-span-4" style={{ color: theme.muted }}>
                      {i < p.budget.sampleCategories.length ? '' : ''}
                    </span>
                    <span className="col-span-3 text-[8px]" style={{ color: theme.muted }}>
                      {p.budget.sampleCategories[i] ?? ''}
                    </span>
                    <span className="col-span-3 text-right font-mono-nums" style={{ color: theme.muted }}>
                      {config.contentLocale === 'id' ? 'Rp' : '$'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      }

      case 'meal': {
        return (
          <div className="flex-1 flex flex-col gap-2.5 min-h-0">
            <div className="border rounded-md overflow-hidden flex-1 flex flex-col" style={{ borderColor: theme.line }}>
              <div
                className="grid grid-cols-5 px-2 py-1.5 text-[8px] font-semibold uppercase tracking-wider"
                style={{ backgroundColor: accentSoft, color: accent }}
              >
                <span>{dict.studio.startDay === 'Awal minggu' ? 'Hari' : 'Day'}</span>
                <span>{p.meal.breakfast}</span>
                <span>{p.meal.lunch}</span>
                <span>{p.meal.dinner}</span>
                <span>{p.meal.snacks}</span>
              </div>
              <div className="flex-1 flex flex-col">
                {daysShort.map((d, i) => (
                  <div
                    key={d}
                    className="grid grid-cols-5 border-t px-2 items-center flex-1 text-[8.5px]"
                    style={{ borderColor: theme.line, backgroundColor: i % 2 === 1 ? theme.surfaceTint : 'transparent' }}
                  >
                    <span className="font-semibold" style={{ color: theme.ink }}>
                      {d}
                    </span>
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[8.5px] font-semibold uppercase tracking-wider mb-1" style={{ color: accent }}>
                {p.meal.groceryTitle}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {p.meal.groceryCats.map((cat) => (
                  <div key={cat} className="border rounded-md p-2" style={{ borderColor: theme.line }}>
                    <div className="text-[8px] font-semibold mb-1" style={{ color: theme.ink }}>
                      {cat}
                    </div>
                    {[0, 1, 2].map((l) => (
                      <div key={l} className="flex items-center gap-1 py-0.5">
                        <span className="w-2 h-2 border rounded-[2px]" style={{ borderColor: theme.muted }} />
                        <span className="flex-1 border-b border-dotted" style={{ borderColor: theme.line }} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      }

      case 'fitness': {
        return (
          <div className="flex-1 flex flex-col gap-3 min-h-0">
            <div className="border rounded-md overflow-hidden flex-1 flex flex-col" style={{ borderColor: theme.line }}>
              <div
                className="grid grid-cols-12 px-2.5 py-1.5 text-[8px] font-semibold uppercase tracking-wider"
                style={{ backgroundColor: accent, color: '#FFFFFF' }}
              >
                <span className="col-span-5">{p.fitness.workoutCol}</span>
                <span className="col-span-3">{p.fitness.setsCol}</span>
                <span className="col-span-2">{p.fitness.durationCol}</span>
                <span className="col-span-2 text-right">{p.fitness.intensityCol}</span>
              </div>
              <div className="flex-1 flex flex-col">
                {[...p.fitness.sampleActivities, '', '', ''].slice(0, isLandscape ? 5 : 8).map((act, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-12 items-center px-2.5 border-b flex-1 text-[8.5px]"
                    style={{ borderColor: theme.line, backgroundColor: i % 2 === 1 ? theme.surfaceTint : 'transparent' }}
                  >
                    <span className="col-span-5" style={{ color: theme.ink }}>
                      {act}
                    </span>
                    <span className="col-span-3" />
                    <span className="col-span-2" />
                    <span className="col-span-2" />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[8.5px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: accent }}>
                {p.fitness.wellnessTitle}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {p.fitness.wellnessItems.map((item) => (
                  <div key={item} className="border rounded-md p-2 text-center" style={{ borderColor: theme.line, backgroundColor: theme.surfaceTint }}>
                    <div className="text-[7.5px]" style={{ color: theme.muted }}>
                      {item}
                    </div>
                    <div className="h-4 border-b mt-1" style={{ borderColor: theme.line }} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      }

      case 'study': {
        return (
          <div className="flex-1 flex flex-col gap-3 min-h-0">
            <div className="grid grid-cols-2 gap-2">
              <div className="border rounded-md p-2.5" style={{ borderColor: theme.line, backgroundColor: accentSoft }}>
                <div className="text-[8px] font-semibold uppercase tracking-wider" style={{ color: accent }}>
                  {p.study.examCountdown}
                </div>
                <div className="text-[11px] font-mono-nums font-semibold mt-1">____ days left</div>
              </div>
              <div className="border rounded-md p-2.5" style={{ borderColor: theme.line, backgroundColor: theme.surfaceTint }}>
                <div className="text-[8px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: theme.muted }}>
                  {p.study.pomodoroLabel}
                </div>
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span key={i} className="w-3.5 h-3.5 rounded-full border" style={{ borderColor: accent }} />
                  ))}
                </div>
              </div>
            </div>
            <div className="border rounded-md overflow-hidden flex-1 flex flex-col" style={{ borderColor: theme.line }}>
              <div
                className="grid grid-cols-12 px-2.5 py-1.5 text-[8px] font-semibold uppercase tracking-wider"
                style={{ backgroundColor: accent, color: '#FFFFFF' }}
              >
                <span className="col-span-3">{p.study.subjectCol}</span>
                <span className="col-span-5">{p.study.topicCol}</span>
                <span className="col-span-2">{p.study.dueCol}</span>
                <span className="col-span-2 text-right">{p.study.statusCol}</span>
              </div>
              <div className="flex-1 flex flex-col">
                {Array.from({ length: isLandscape ? 6 : 10 }).map((_, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-12 items-center px-2.5 border-b flex-1"
                    style={{ borderColor: theme.line, backgroundColor: i % 2 === 1 ? theme.surfaceTint : 'transparent' }}
                  >
                    <span className="col-span-10" />
                    <span className="col-span-2 flex justify-end">
                      <span className="w-2.5 h-2.5 border rounded-[2px]" style={{ borderColor: theme.muted }} />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      }

      case 'wedding': {
        return (
          <div className="flex-1 flex flex-col gap-3 min-h-0">
            <div className="border rounded-md overflow-hidden flex-1 flex flex-col" style={{ borderColor: theme.line }}>
              <div
                className="grid grid-cols-12 px-2.5 py-1.5 text-[8px] font-semibold uppercase tracking-wider"
                style={{ backgroundColor: accentSoft, color: accent }}
              >
                <span className="col-span-4">{p.wedding.vendorCol}</span>
                <span className="col-span-3">{p.wedding.contactCol}</span>
                <span className="col-span-3">{p.wedding.budgetCol}</span>
                <span className="col-span-2 text-right">{p.wedding.statusCol}</span>
              </div>
              <div className="flex-1 flex flex-col">
                {[...p.wedding.sampleTasks, '', '', ''].slice(0, isLandscape ? 5 : 8).map((task, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-12 items-center px-2.5 border-b flex-1 text-[8.5px]"
                    style={{ borderColor: theme.line, backgroundColor: i % 2 === 1 ? theme.surfaceTint : 'transparent' }}
                  >
                    <span className="col-span-4" style={{ color: theme.ink }}>
                      {task}
                    </span>
                    <span className="col-span-3" />
                    <span className="col-span-3 font-mono-nums" style={{ color: theme.muted }}>
                      {config.contentLocale === 'id' ? 'Rp' : '$'}
                    </span>
                    <span className="col-span-2 flex justify-end">
                      <span className="w-2.5 h-2.5 border rounded-[2px]" style={{ borderColor: theme.muted }} />
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="border rounded-md p-2.5" style={{ borderColor: theme.line, backgroundColor: theme.surfaceTint }}>
              <div className="text-[8.5px] font-semibold uppercase tracking-wider mb-1" style={{ color: accent }}>
                {p.wedding.guestSummary}
              </div>
              <div className="h-5 border-b" style={{ borderColor: theme.line }} />
            </div>
          </div>
        );
      }

      case 'content': {
        return (
          <div className="flex-1 flex flex-col gap-3 min-h-0">
            <div className="border rounded-md overflow-hidden flex-1 flex flex-col" style={{ borderColor: theme.line }}>
              <div
                className="grid grid-cols-12 px-2 py-1.5 text-[7.5px] font-semibold uppercase tracking-wider"
                style={{ backgroundColor: accent, color: '#FFFFFF' }}
              >
                <span className="col-span-2">{p.content.dateCol}</span>
                <span className="col-span-2">{p.content.platformCol}</span>
                <span className="col-span-4">{p.content.hookCol}</span>
                <span className="col-span-2">{p.content.formatCol}</span>
                <span className="col-span-2 text-right">{p.content.statusCol}</span>
              </div>
              <div className="flex-1 flex flex-col">
                {[...p.content.samplePlatforms, '', '', '', ''].slice(0, isLandscape ? 6 : 9).map((plat, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-12 items-center px-2 border-b flex-1 text-[8px]"
                    style={{ borderColor: theme.line, backgroundColor: i % 2 === 1 ? theme.surfaceTint : 'transparent' }}
                  >
                    <span className="col-span-2 font-mono-nums" style={{ color: theme.muted }}>
                      ___/___
                    </span>
                    <span className="col-span-2 font-medium" style={{ color: theme.ink }}>
                      {plat}
                    </span>
                    <span className="col-span-4" />
                    <span className="col-span-2" />
                    <span className="col-span-2 flex justify-end">
                      <span className="w-2.5 h-2.5 border rounded-[2px]" style={{ borderColor: theme.muted }} />
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="border rounded-md p-2.5" style={{ borderColor: theme.line, backgroundColor: accentSoft }}>
              <div className="text-[8.5px] font-semibold uppercase tracking-wider" style={{ color: accent }}>
                {p.content.campaignGoals}
              </div>
              <div className="h-4 border-b mt-1" style={{ borderColor: theme.line }} />
            </div>
          </div>
        );
      }

      case 'gratitude': {
        const prompts = [
          { title: p.gratitude.morningPrompt, lines: isLandscape ? 2 : 3 },
          { title: p.gratitude.threeThings, lines: 3, numbered: true },
          { title: p.gratitude.proudOf, lines: 2 },
          { title: p.gratitude.affirmation, lines: 2, tinted: true },
          { title: p.gratitude.eveningPrompt, lines: isLandscape ? 1 : 2 },
        ];
        return (
          <div className="flex-1 flex flex-col gap-2.5 min-h-0">
            {prompts.map((block) => (
              <div
                key={block.title}
                className="border rounded-md p-2.5"
                style={{ borderColor: theme.line, backgroundColor: block.tinted ? accentSoft : theme.surfaceTint }}
              >
                <div className="text-[9px] font-semibold mb-1.5" style={{ color: block.tinted ? accent : theme.ink }}>
                  {block.title}
                </div>
                {Array.from({ length: block.lines }).map((_, idx) => (
                  <div key={idx} className="flex items-center gap-2 h-5 border-b" style={{ borderColor: theme.line }}>
                    {block.numbered && (
                      <span className="font-mono-nums text-[8px] font-semibold" style={{ color: accent }}>
                        {idx + 1}.
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        );
      }

      case 'todo': {
        const quads = [
          { title: p.todo.q1Title, sub: p.todo.q1Sub, bg: accentSoft },
          { title: p.todo.q2Title, sub: p.todo.q2Sub, bg: theme.surfaceTint },
          { title: p.todo.q3Title, sub: p.todo.q3Sub, bg: theme.surfaceTint },
          { title: p.todo.q4Title, sub: p.todo.q4Sub, bg: theme.paperBg },
        ];
        return (
          <div className="flex-1 flex flex-col gap-2.5 min-h-0">
            <div className="flex-1 grid grid-cols-2 gap-2">
              {quads.map((q) => (
                <div key={q.title} className="border rounded-md p-2.5 flex flex-col" style={{ borderColor: theme.line, backgroundColor: q.bg }}>
                  <div className="pb-1 border-b" style={{ borderColor: theme.line }}>
                    <div className="text-[9px] font-bold" style={{ color: theme.ink }}>
                      {q.title}
                    </div>
                    <div className="text-[7.5px]" style={{ color: accent }}>
                      {q.sub}
                    </div>
                  </div>
                  <div className="flex-1 flex flex-col justify-around py-1">
                    {Array.from({ length: isLandscape ? 3 : 5 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 border rounded-[2px] shrink-0" style={{ borderColor: theme.muted }} />
                        <span className="flex-1 border-b" style={{ borderColor: theme.line }} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="border rounded-md p-2.5" style={{ borderColor: theme.line }}>
              <div className="text-[8.5px] font-semibold uppercase tracking-wider mb-1" style={{ color: accent }}>
                {p.todo.inboxTitle}
              </div>
              <div className="h-4 border-b" style={{ borderColor: theme.line }} />
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div
      style={{
        width: `${baseWidth}px`,
        height: `${baseHeight}px`,
        transform: `scale(${scale})`,
        transformOrigin: 'top center',
      }}
      className="paper-sheet rounded-[4px] overflow-hidden shrink-0 select-none transition-transform duration-200"
    >
      {page.kind === 'cover' ? (
        renderCover()
      ) : page.kind === 'toc' ? (
        renderToc()
      ) : page.kind === 'notes' ? (
        renderNotes()
      ) : (
        <div
          className="w-full h-full flex flex-col p-6 relative overflow-hidden"
          style={{ backgroundColor: theme.paperBg, color: theme.ink }}
        >
          {renderBgLayer(false)}
          <div className="relative z-10 flex flex-col flex-1 min-h-0">
            {renderHeader()}
            {renderModuleBody()}
            {renderQuoteBanner()}
            {renderFooter()}
          </div>
        </div>
      )}
    </div>
  );
};
