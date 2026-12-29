/**
 * Planora access tiers: free < pro < studio.
 * Pro ($14.99 once): all modules, no watermark, 12 built-in themes, brand
 * colors/cover text, personal/creator use — NO custom logo, NO custom
 * background photo, NO commercial resale rights, NO white-label branding.
 * Studio Reseller ($29.99 once): everything in Pro plus custom logo and
 * custom background photo, commercial rights to sell exported planners,
 * and clean white-label cover/footer branding.
 */
export const TIER_RANK = { free: 0, pro: 1, studio: 2 };

export function normalizeTier(tier) {
  return tier === 'pro' || tier === 'studio' ? tier : 'free';
}

export function maxTier(a, b) {
  return TIER_RANK[normalizeTier(a)] >= TIER_RANK[normalizeTier(b)]
    ? normalizeTier(a)
    : normalizeTier(b);
}

/** Highest tier among active purchase records [{tier, status}]. */
export function tierFromPurchases(purchases) {
  let tier = 'free';
  for (const p of purchases ?? []) {
    if (p?.status === 'active' || p?.status === 'completed') {
      tier = maxTier(tier, p.tier);
    }
  }
  return tier;
}

/**
 * Server export gate decision.
 * Returns { allowed, status, error } — white-label logo/handle and custom
 * background photo are Studio only; paid modules need Pro or Studio.
 */
export function exportGate(tier, config, freeModules) {
  const t = normalizeTier(tier);
  const modules = Array.isArray(config?.selectedModules) ? config.selectedModules : [];
  if (t === 'free' && modules.some((m) => !freeModules.includes(m))) {
    return { allowed: false, status: 403, error: 'Pro access is required for these modules.' };
  }
  const usesLogo = Boolean(config?.brandLogo?.dataUrl || config?.brandLogo?.handleText);
  if (usesLogo && t !== 'studio') {
    return {
      allowed: false,
      status: 403,
      error: 'Studio Reseller access is required for white-label logo and handle branding.',
    };
  }
  if (config?.customBackground?.enabled && t !== 'studio') {
    return {
      allowed: false,
      status: 403,
      error: 'Studio Reseller access is required for custom background photos.',
    };
  }
  return { allowed: true, status: 200, error: null };
}
