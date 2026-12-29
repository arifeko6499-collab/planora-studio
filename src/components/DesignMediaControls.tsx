import React, { useRef, useState } from 'react';
import { Check, ImagePlus, Lock, Palette, RotateCcw, Store, Upload } from 'lucide-react';
import { motion } from 'framer-motion';
import { TranslationDict } from '../i18n/translations';
import {
  BgFit,
  BgOverlayTint,
  BgPlacement,
  LogoAlign,
  LogoPlacement,
  PlannerConfig,
  UserPlan,
} from '../types/planner';
import {
  ensureLegibleAccent,
  extractDominantColors,
  readImageFileAsDataUrl,
  validateImageFile,
} from '../utils/imageProcessor';

interface DesignMediaControlsProps {
  t: TranslationDict;
  config: PlannerConfig;
  onChangeConfig: (updater: (prev: PlannerConfig) => PlannerConfig) => void;
  userPlan: UserPlan;
  onRequestStudioUpgrade: () => void;
}

export const DesignMediaControls: React.FC<DesignMediaControlsProps> = ({
  t,
  config,
  onChangeConfig,
  userPlan,
  onRequestStudioUpgrade,
}) => {
  const m = t.studio.media;
  const bg = config.customBackground;
  const logo = config.brandLogo;
  const isStudioUnlocked = userPlan === 'studio';

  const bgInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [draggingBg, setDraggingBg] = useState(false);
  const [bgError, setBgError] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [matchedFlash, setMatchedFlash] = useState(false);

  const handleBgFile = async (file: File | undefined | null) => {
    if (!file) return;
    if (!isStudioUnlocked) {
      onRequestStudioUpgrade();
      return;
    }
    setBgError(null);
    const check = validateImageFile(file);
    if (check === 'type') {
      setBgError(m.bgErrorType);
      return;
    }
    if (check === 'size') {
      setBgError(m.bgErrorSize);
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      const colors = await extractDominantColors(dataUrl, 5);
      onChangeConfig((prev) => {
        const recentEntry = {
          id: `bg_${Date.now()}`,
          name: file.name,
          dataUrl,
        };
        const deduped = [
          recentEntry,
          ...prev.customBackground.recentPhotos.filter((r) => r.dataUrl !== dataUrl),
        ].slice(0, 3);
        return {
          ...prev,
          customBackground: {
            ...prev.customBackground,
            enabled: true,
            dataUrl,
            fileName: file.name,
            extractedPalette: colors,
            recentPhotos: deduped,
          },
        };
      });
    } catch {
      setBgError(m.bgErrorType);
    }
  };

  const handleSelectRecent = async (entry: { name: string; dataUrl: string }) => {
    if (!isStudioUnlocked) {
      onRequestStudioUpgrade();
      return;
    }
    const colors = await extractDominantColors(entry.dataUrl, 5);
    onChangeConfig((prev) => ({
      ...prev,
      customBackground: {
        ...prev.customBackground,
        enabled: true,
        dataUrl: entry.dataUrl,
        fileName: entry.name,
        extractedPalette: colors,
      },
    }));
  };

  const handleMatchColors = (hex?: string) => {
    const raw = hex || bg.extractedPalette[0];
    if (!raw) return;
    const legible = ensureLegibleAccent(raw);
    onChangeConfig((prev) => ({ ...prev, customAccent: legible }));
    setMatchedFlash(true);
    setTimeout(() => setMatchedFlash(false), 1800);
  };

  const handleRemoveBg = () => {
    setBgError(null);
    onChangeConfig((prev) => ({
      ...prev,
      customBackground: {
        ...prev.customBackground,
        enabled: false,
        dataUrl: null,
        fileName: '',
        extractedPalette: [],
      },
    }));
  };

  const handleLogoFile = async (file: File | undefined | null) => {
    if (!file) return;
    if (!isStudioUnlocked) {
      onRequestStudioUpgrade();
      return;
    }
    setLogoError(null);
    const check = validateImageFile(file);
    if (check === 'type') {
      setLogoError(m.bgErrorType);
      return;
    }
    if (check === 'size') {
      setLogoError(m.bgErrorSize);
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      onChangeConfig((prev) => ({
        ...prev,
        brandLogo: {
          ...prev.brandLogo,
          dataUrl,
          fileName: file.name,
        },
      }));
    } catch {
      setLogoError(m.bgErrorType);
    }
  };

  const handleRemoveLogo = () => {
    onChangeConfig((prev) => ({
      ...prev,
      brandLogo: {
        ...prev.brandLogo,
        dataUrl: null,
        fileName: '',
      },
    }));
  };

  return (
    <div className="space-y-5 pt-4 border-t border-[#E3E1D9] dark:border-[#2E2E2B]">
      {/* 1. Custom Planner Background Photo Section */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#141413] dark:text-[#F4F3EF]">
            {m.bgTitle}
            <span className="text-[11px] font-bold text-[#5B5FEF]">{m.logoStudioBadge}</span>
          </div>
          {isStudioUnlocked && bg.dataUrl && (
            <button
              type="button"
              onClick={handleRemoveBg}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF6B57] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              {m.removePhoto}
            </button>
          )}
        </div>
        <p className="text-[11px] text-[#5C5B57] dark:text-[#A6A59E] mb-2.5 leading-snug">
          {m.sectionHint}
        </p>

        {!isStudioUnlocked ? (
          <div className="p-3.5 rounded-2xl border-[1.5px] border-[#1C1C1A]/20 dark:border-[#353531] bg-[#F6F5F0] dark:bg-[#1A1A18]">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FACC15]/25 text-[#141413] dark:text-[#FDE047] flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] text-[#5C5B57] dark:text-[#A6A59E] leading-snug">
                  {m.bgLockedDesc}
                </p>
                <button
                  type="button"
                  onClick={onRequestStudioUpgrade}
                  className="mt-2.5 px-3 py-1.5 rounded-lg btn-tactile-primary text-[11px] font-bold cursor-pointer"
                >
                  {m.unlockStudioBtn}
                </button>
              </div>
            </div>
          </div>
        ) : (
        <>
        {/* Clean Toggle: Preset Theme vs Custom Photo */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F0EFEA] dark:bg-[#1E1E1C] mb-3">
          <button
            type="button"
            onClick={() =>
              onChangeConfig((prev) => ({
                ...prev,
                customBackground: { ...prev.customBackground, enabled: false },
              }))
            }
            className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
              !bg.enabled
                ? 'bg-white dark:bg-[#2A2A27] text-[#141413] dark:text-white shadow-sm'
                : 'text-[#5C5B57] dark:text-[#A6A59E]'
            }`}
          >
            {m.modePreset}
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeConfig((prev) => ({
                ...prev,
                customBackground: { ...prev.customBackground, enabled: true },
              }))
            }
            className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
              bg.enabled
                ? 'bg-white dark:bg-[#2A2A27] text-[#141413] dark:text-white shadow-sm'
                : 'text-[#5C5B57] dark:text-[#A6A59E]'
            }`}
          >
            {m.modePhoto}
          </button>
        </div>

        {/* Drag-and-drop Upload Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDraggingBg(true);
          }}
          onDragLeave={() => setDraggingBg(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDraggingBg(false);
            void handleBgFile(e.dataTransfer.files?.[0]);
          }}
          onClick={() => bgInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') bgInputRef.current?.click();
          }}
          className={`rounded-xl border-[1.5px] border-dashed p-3.5 text-center transition-all cursor-pointer ${
            draggingBg
              ? 'border-[#5B5FEF] bg-[#5B5FEF]/10'
              : 'border-[#1C1C1A]/30 dark:border-[#454540] bg-[#F6F5F0] dark:bg-[#1A1A18] hover:border-[#5B5FEF]'
          }`}
        >
          <input
            ref={bgInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              void handleBgFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          {bg.dataUrl ? (
            <div className="flex items-center gap-3 text-left">
              <img
                src={bg.dataUrl}
                alt={bg.fileName}
                className="w-12 h-12 rounded-lg object-cover border border-black/15 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-[#141413] dark:text-[#F4F3EF] truncate">
                  {bg.fileName}
                </div>
                <div className="text-[11px] text-[#5B5FEF] font-semibold mt-0.5">
                  {m.bgDropTitle}
                </div>
              </div>
              <Upload className="w-4 h-4 text-[#5C5B57] shrink-0" />
            </div>
          ) : (
            <div className="py-1.5 flex flex-col items-center gap-1">
              <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#222220] border border-[#DEDBD2] dark:border-[#353531] flex items-center justify-center text-[#5B5FEF]">
                <ImagePlus className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold text-[#141413] dark:text-[#F4F3EF] mt-0.5">
                {m.bgDropTitle}
              </div>
              <div className="text-[10.5px] text-[#5C5B57] dark:text-[#A6A59E]">
                {m.bgDropSub}
              </div>
            </div>
          )}
        </div>

        {bgError && (
          <p className="text-[11px] font-semibold text-[#FF6B57] mt-1.5">{bgError}</p>
        )}

        {/* Recent Uploads */}
        {bg.recentPhotos.length > 0 && (
          <div className="mt-2.5">
            <div className="text-[10.5px] font-semibold text-[#5C5B57] dark:text-[#A6A59E] mb-1.5">
              {m.recentUploads}
            </div>
            <div className="flex items-center gap-2">
              {bg.recentPhotos.map((item) => {
                const active = bg.dataUrl === item.dataUrl && bg.enabled;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={item.name}
                    onClick={() => void handleSelectRecent(item)}
                    className={`w-11 h-11 rounded-lg overflow-hidden border-[1.5px] transition-transform cursor-pointer ${
                      active
                        ? 'border-[#5B5FEF] ring-2 ring-[#5B5FEF]/40 -translate-y-0.5'
                        : 'border-[#DEDBD2] dark:border-[#353531] hover:-translate-y-0.5'
                    }`}
                  >
                    <img
                      src={item.dataUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. Print-Friendly Controls (when photo is present) */}
        {bg.dataUrl && bg.enabled && (
          <div className="mt-3.5 space-y-3 p-3.5 rounded-2xl border-[1.5px] border-[#DEDBD2] dark:border-[#2E2E2B] bg-[#FAF9F6] dark:bg-[#191917]">
            {/* Placement */}
            <div>
              <div className="text-[11px] font-bold text-[#141413] dark:text-[#F4F3EF] mb-1.5">
                {m.placementLabel}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'cover', label: m.placeCover },
                    { id: 'inner', label: m.placeInner },
                    { id: 'both', label: m.placeBoth },
                    { id: 'header', label: m.placeHeader },
                  ] as { id: BgPlacement; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        customBackground: { ...prev.customBackground, placement: opt.id },
                      }))
                    }
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      bg.placement === opt.id
                        ? 'bg-[#141413] dark:bg-[#5B5FEF] text-white'
                        : 'bg-white dark:bg-[#222220] border border-[#DEDBD2] dark:border-[#32322F] text-[#141413] dark:text-[#F4F3EF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Fit / Layout & Overlay Tint */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <div className="text-[11px] font-bold text-[#141413] dark:text-[#F4F3EF] mb-1">
                  {m.fitLabel}
                </div>
                <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[#EAE8E0] dark:bg-[#222220]">
                  {(
                    [
                      { id: 'cover', label: m.fitCover },
                      { id: 'contain', label: m.fitContain },
                      { id: 'tile', label: m.fitTile },
                    ] as { id: BgFit; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          customBackground: { ...prev.customBackground, fit: opt.id },
                        }))
                      }
                      className={`py-1 rounded text-[10.5px] font-bold cursor-pointer ${
                        bg.fit === opt.id
                          ? 'bg-white dark:bg-[#32322F] text-[#141413] dark:text-white shadow-sm'
                          : 'text-[#5C5B57] dark:text-[#A6A59E]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold text-[#141413] dark:text-[#F4F3EF] mb-1">
                  {m.overlayLabel}
                </div>
                <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[#EAE8E0] dark:bg-[#222220]">
                  {(
                    [
                      { id: 'none', label: m.overlayNone },
                      { id: 'light', label: m.overlayLight },
                      { id: 'dark', label: m.overlayDark },
                    ] as { id: BgOverlayTint; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          customBackground: { ...prev.customBackground, overlayTint: opt.id },
                        }))
                      }
                      className={`py-1 rounded text-[10.5px] font-bold cursor-pointer ${
                        bg.overlayTint === opt.id
                          ? 'bg-white dark:bg-[#32322F] text-[#141413] dark:text-white shadow-sm'
                          : 'text-[#5C5B57] dark:text-[#A6A59E]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Sliders: Cover Opacity, Inner Page Opacity, Soft Blur */}
            <div className="space-y-2.5 pt-1">
              <div>
                <div className="flex justify-between text-[11px] font-semibold text-[#141413] dark:text-[#F4F3EF]">
                  <span>{m.coverOpacity}</span>
                  <span className="font-mono-nums">{bg.coverOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={bg.coverOpacity}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      customBackground: {
                        ...prev.customBackground,
                        coverOpacity: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full accent-[#5B5FEF] cursor-pointer mt-1"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-semibold text-[#141413] dark:text-[#F4F3EF]">
                  <span>{m.innerOpacity}</span>
                  <span className="font-mono-nums">{bg.innerOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={bg.innerOpacity}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      customBackground: {
                        ...prev.customBackground,
                        innerOpacity: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full accent-[#5B5FEF] cursor-pointer mt-1"
                />
                <p className="text-[10px] text-[#5C5B57] dark:text-[#A6A59E] mt-0.5 leading-snug">
                  {m.innerOpacityHint}
                </p>
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-semibold text-[#141413] dark:text-[#F4F3EF]">
                  <span>{m.blurLabel}</span>
                  <span className="font-mono-nums">{bg.blur}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={bg.blur}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      customBackground: {
                        ...prev.customBackground,
                        blur: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full accent-[#5B5FEF] cursor-pointer mt-1"
                />
              </div>
            </div>
          </div>
        )}

        {/* 3. Auto Color Palette Extraction */}
        {bg.extractedPalette.length > 0 && (
          <div className="mt-3 p-3.5 rounded-2xl border-[1.5px] border-[#DEDBD2] dark:border-[#2E2E2B] bg-white dark:bg-[#181816]">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#141413] dark:text-[#F4F3EF]">
              <Palette className="w-3.5 h-3.5 text-[#5B5FEF]" />
              {m.paletteTitle}
            </div>
            <p className="text-[10.5px] text-[#5C5B57] dark:text-[#A6A59E] mt-0.5 leading-snug">
              {m.paletteSub}
            </p>
            <div className="flex items-center gap-2 mt-2.5">
              {bg.extractedPalette.map((hex, i) => {
                const legible = ensureLegibleAccent(hex);
                const active = config.customAccent?.toUpperCase() === legible.toUpperCase();
                return (
                  <motion.button
                    key={`${hex}-${i}`}
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: i * 0.04, type: 'spring', stiffness: 420, damping: 24 }}
                    type="button"
                    title={hex}
                    onClick={() => handleMatchColors(hex)}
                    className={`w-8 h-8 rounded-lg border-[1.5px] transition-transform cursor-pointer flex items-center justify-center ${
                      active
                        ? 'border-[#141413] dark:border-white scale-110 shadow-[0_2px_0_#141413]'
                        : 'border-black/15 hover:scale-105'
                    }`}
                    style={{ backgroundColor: hex }}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                  </motion.button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => handleMatchColors()}
              className="mt-3 w-full h-9 rounded-lg btn-tactile-secondary text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {matchedFlash ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#10B981]" />
                  {m.matchedNotice}
                </>
              ) : (
                m.matchColorsBtn
              )}
            </button>
          </div>
        )}
        </>
        )}
      </div>

      {/* 4. Reseller / Shop Logo Upload (Studio Tier Perk) */}
      <div className="pt-4 border-t border-[#E3E1D9] dark:border-[#2E2E2B]">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#141413] dark:text-[#F4F3EF]">
            <Store className="w-3.5 h-3.5 text-[#5B5FEF]" />
            {m.logoTitle}
          </div>
          <span className="text-[11px] font-bold text-[#5B5FEF]">{m.logoStudioBadge}</span>
        </div>

        {!isStudioUnlocked ? (
          <div className="mt-2 p-3.5 rounded-2xl border-[1.5px] border-[#1C1C1A]/20 dark:border-[#353531] bg-[#F6F5F0] dark:bg-[#1A1A18]">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FACC15]/25 text-[#141413] dark:text-[#FDE047] flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] text-[#5C5B57] dark:text-[#A6A59E] leading-snug">
                  {m.logoLockedDesc}
                </p>
                <button
                  type="button"
                  onClick={onRequestStudioUpgrade}
                  className="mt-2.5 px-3 py-1.5 rounded-lg btn-tactile-primary text-[11px] font-bold cursor-pointer"
                >
                  {m.unlockStudioBtn}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-2 space-y-3">
            <div
              onClick={() => logoInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') logoInputRef.current?.click();
              }}
              className="rounded-xl border-[1.5px] border-dashed border-[#1C1C1A]/30 dark:border-[#454540] bg-[#F6F5F0] dark:bg-[#1A1A18] hover:border-[#5B5FEF] p-3 cursor-pointer flex items-center gap-3"
            >
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  void handleLogoFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              {logo.dataUrl ? (
                <>
                  <div className="w-11 h-11 rounded-lg bg-white border border-black/10 flex items-center justify-center p-1 shrink-0">
                    <img
                      src={logo.dataUrl}
                      alt={logo.fileName}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#141413] dark:text-[#F4F3EF] truncate">
                      {logo.fileName}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveLogo();
                      }}
                      className="text-[11px] font-bold text-[#FF6B57] hover:underline cursor-pointer mt-0.5"
                    >
                      {m.removeLogo}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#222220] border border-[#DEDBD2] dark:border-[#353531] flex items-center justify-center text-[#5B5FEF] shrink-0">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#141413] dark:text-[#F4F3EF]">
                      {m.logoDropTitle}
                    </div>
                    <div className="text-[10.5px] text-[#5C5B57] dark:text-[#A6A59E]">
                      {m.logoDropSub}
                    </div>
                  </div>
                </>
              )}
            </div>

            {logoError && (
              <p className="text-[11px] font-semibold text-[#FF6B57]">{logoError}</p>
            )}

            <div>
              <label className="block text-[11px] font-bold text-[#141413] dark:text-[#F4F3EF] mb-1">
                {m.handleLabel}
              </label>
              <input
                type="text"
                value={logo.handleText}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    brandLogo: { ...prev.brandLogo, handleText: e.target.value },
                  }))
                }
                placeholder={m.handlePlaceholder}
                className="w-full h-9 px-3 rounded-lg border border-[#DEDBD2] dark:border-[#2E2E2B] bg-[#F8F7F4] dark:bg-[#1E1E1C] text-xs text-[#141413] dark:text-[#F4F3EF]"
              />
            </div>

            <div className="grid grid-cols-1 gap-2">
              <div>
                <div className="text-[11px] font-bold text-[#141413] dark:text-[#F4F3EF] mb-1">
                  {m.logoPlacement}
                </div>
                <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[#EAE8E0] dark:bg-[#222220]">
                  {(
                    [
                      { id: 'cover_footer', label: m.logoCoverFooter },
                      { id: 'cover', label: m.logoCoverOnly },
                      { id: 'footer', label: m.logoFooterOnly },
                    ] as { id: LogoPlacement; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          brandLogo: { ...prev.brandLogo, placement: opt.id },
                        }))
                      }
                      className={`py-1 rounded text-[10px] font-bold cursor-pointer truncate px-1 ${
                        logo.placement === opt.id
                          ? 'bg-white dark:bg-[#32322F] text-[#141413] dark:text-white shadow-sm'
                          : 'text-[#5C5B57] dark:text-[#A6A59E]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {logo.placement !== 'cover' && (
                <div>
                  <div className="text-[11px] font-bold text-[#141413] dark:text-[#F4F3EF] mb-1">
                    {m.logoAlign}
                  </div>
                  <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[#EAE8E0] dark:bg-[#222220]">
                    {(
                      [
                        { id: 'left', label: m.alignLeft },
                        { id: 'center', label: m.alignCenter },
                        { id: 'right', label: m.alignRight },
                      ] as { id: LogoAlign; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            brandLogo: { ...prev.brandLogo, align: opt.id },
                          }))
                        }
                        className={`py-1 rounded text-[10.5px] font-bold cursor-pointer ${
                          logo.align === opt.id
                            ? 'bg-white dark:bg-[#32322F] text-[#141413] dark:text-white shadow-sm'
                            : 'text-[#5C5B57] dark:text-[#A6A59E]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[11px] font-semibold text-[#141413] dark:text-[#F4F3EF]">
                  <span>{m.logoSize}</span>
                  <span className="font-mono-nums">{logo.size}px</span>
                </div>
                <input
                  type="range"
                  min={24}
                  max={84}
                  value={logo.size}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      brandLogo: { ...prev.brandLogo, size: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#5B5FEF] cursor-pointer mt-1"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] font-semibold text-[#141413] dark:text-[#F4F3EF]">
                  <span>{m.logoOpacity}</span>
                  <span className="font-mono-nums">{logo.opacity}%</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={100}
                  value={logo.opacity}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      brandLogo: { ...prev.brandLogo, opacity: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#5B5FEF] cursor-pointer mt-1"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
