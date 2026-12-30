export type AccountTier = 'free' | 'pro' | 'studio';

export interface AccountUser {
  id: string;
  email: string;
  name: string;
  picture: string | null;
  tier: AccountTier;
  entitled: boolean;
  entitlementSource: string | null;
}

export const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim();
export const demoMode = (import.meta.env.VITE_PLANORA_DEMO as string | undefined)?.trim() === 'true';

async function postJson(path: string, body?: unknown): Promise<Response> {
  return fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
}

export async function fetchMe(): Promise<AccountUser | null> {
  try {
    const res = await fetch('/api/me', { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const data = (await res.json()) as { user: AccountUser | null };
    return data.user;
  } catch {
    return null;
  }
}

export class SignInError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function signInWithGoogleCredential(credential: string): Promise<AccountUser> {
  const res = await postJson('/api/auth/google', { credential });
  if (!res.ok) {
    let serverError = '';
    try {
      const data = (await res.json()) as { error?: string };
      if (typeof data?.error === 'string') serverError = data.error.slice(0, 160);
    } catch {
      // non-JSON error body; status alone is enough
    }
    throw new SignInError(res.status, serverError || `Google sign-in failed (${res.status})`);
  }
  const data = (await res.json()) as { user: AccountUser };
  return data.user;
}

export async function signInDemo(): Promise<AccountUser> {
  const res = await postJson('/api/auth/demo');
  if (!res.ok) throw new Error('Demo sign-in failed');
  const data = (await res.json()) as { user: AccountUser };
  return data.user;
}

export async function signOut(): Promise<void> {
  try {
    await postJson('/api/auth/logout');
  } catch {
    // ignore
  }
}

export async function demoUnlock(tier: 'pro' | 'studio' = 'pro'): Promise<AccountUser> {
  const res = await postJson('/api/demo/unlock', { tier });
  if (!res.ok) throw new Error('Demo unlock failed');
  const data = (await res.json()) as { user: AccountUser };
  return data.user;
}


const TIER_RANK: Record<AccountTier, number> = { free: 0, pro: 1, studio: 2 };

export async function pollEntitled(
  targetTier: 'pro' | 'studio' = 'pro',
  attempts = 30,
  intervalMs = 2000
): Promise<AccountUser | null> {
  for (let i = 0; i < attempts; i++) {
    const user = await fetchMe();
    if (user && TIER_RANK[user.tier ?? 'free'] >= TIER_RANK[targetTier]) return user;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  return null;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
          prompt: () => void;
        };
      };
    };
  }
}

let gisPromise: Promise<void> | null = null;

/** Load Google Identity Services and render the official sign-in button. */
export function renderGoogleButton(
  element: HTMLElement,
  onCredential: (credential: string) => void
): Promise<void> {
  if (!googleClientId) return Promise.reject(new Error('Google client ID not configured'));
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Google sign-in script failed to load'));
      document.head.appendChild(script);
    });
  }
  return gisPromise.then(() => {
    if (!window.google) throw new Error('Google sign-in unavailable');
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: (response) => onCredential(response.credential),
    });
    element.innerHTML = '';
    window.google.accounts.id.renderButton(element, {
      theme: 'outline',
      size: 'large',
      shape: 'pill',
      text: 'signin_with',
    });
  });
}
