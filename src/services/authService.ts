import { DownloadRecord, SavedDraft, UserPlan, UserProfile } from '../types/planner';

const USER_KEY = 'planora_user_session';
const DRAFTS_KEY = 'planora_saved_drafts';
const HISTORY_KEY = 'planora_download_history';

/**
 * Modular authentication adapter.
 * Currently runs a local demo session stored in localStorage so the app works
 * immediately without backend credentials. Replace these async functions with
 * Firebase Auth (signInWithEmailAndPassword / signInWithPopup) or Supabase Auth
 * (supabase.auth.signInWithPassword / signInWithOAuth) when deploying live.
 */
function buildInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const authService = {
  getSession(): UserProfile | null {
    try {
      const raw = window.localStorage.getItem(USER_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as UserProfile;
    } catch {
      return null;
    }
  },

  saveSession(user: UserProfile | null): void {
    try {
      if (!user) {
        window.localStorage.removeItem(USER_KEY);
      } else {
        window.localStorage.setItem(USER_KEY, JSON.stringify(user));
      }
    } catch {
      // ignore storage quota errors
    }
  },

  async signInWithEmail(email: string, _password: string): Promise<UserProfile> {
    await new Promise((r) => setTimeout(r, 450));
    const existing = this.getSession();
    const displayName =
      existing && existing.email.toLowerCase() === email.toLowerCase()
        ? existing.name
        : email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const user: UserProfile = {
      id: `usr_${Date.now()}`,
      name: displayName,
      email: email.trim(),
      plan: existing?.plan ?? 'free',
      provider: 'email',
      avatarInitials: buildInitials(displayName),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    this.saveSession(user);
    return user;
  },

  async signUpWithEmail(name: string, email: string, _password: string): Promise<UserProfile> {
    await new Promise((r) => setTimeout(r, 500));
    const cleanName = name.trim() || email.split('@')[0];
    const user: UserProfile = {
      id: `usr_${Date.now()}`,
      name: cleanName,
      email: email.trim(),
      plan: 'free',
      provider: 'email',
      avatarInitials: buildInitials(cleanName),
      createdAt: new Date().toISOString(),
    };
    this.saveSession(user);
    return user;
  },

  async signInWithGoogle(locale: 'en' | 'id'): Promise<UserProfile> {
    await new Promise((r) => setTimeout(r, 500));
    const existing = this.getSession();
    const name = locale === 'id' ? 'Nadia Kusuma' : 'Maya Patel';
    const email = locale === 'id' ? 'nadia.kusuma@planora.id' : 'maya.patel@planora.studio';
    const user: UserProfile = {
      id: `google_${Date.now()}`,
      name,
      email,
      plan: existing?.plan ?? 'free',
      provider: 'google',
      avatarInitials: buildInitials(name),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    this.saveSession(user);
    return user;
  },

  async startDemoSession(locale: 'en' | 'id'): Promise<UserProfile> {
    await new Promise((r) => setTimeout(r, 300));
    const name = locale === 'id' ? 'Raka Pratama' : 'Alex Morgan';
    const email = locale === 'id' ? 'demo@planora.id' : 'demo@planora.studio';
    const user: UserProfile = {
      id: 'demo_user',
      name,
      email,
      plan: 'free',
      provider: 'demo',
      avatarInitials: buildInitials(name),
      createdAt: new Date().toISOString(),
    };
    this.saveSession(user);
    return user;
  },

  updatePlan(plan: UserPlan): UserProfile | null {
    const current = this.getSession();
    if (!current) {
      const guest: UserProfile = {
        id: `usr_${Date.now()}`,
        name: 'Planora Creator',
        email: 'creator@planora.studio',
        plan,
        provider: 'demo',
        avatarInitials: 'PC',
        createdAt: new Date().toISOString(),
      };
      this.saveSession(guest);
      return guest;
    }
    const updated: UserProfile = { ...current, plan };
    this.saveSession(updated);
    return updated;
  },

  signOut(): void {
    this.saveSession(null);
  },

  getDrafts(): SavedDraft[] {
    try {
      const raw = window.localStorage.getItem(DRAFTS_KEY);
      return raw ? (JSON.parse(raw) as SavedDraft[]) : [];
    } catch {
      return [];
    }
  },

  saveDraft(draft: SavedDraft): SavedDraft[] {
    const list = this.getDrafts().filter((d) => d.id !== draft.id);
    const next = [draft, ...list].slice(0, 12);
    try {
      window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    return next;
  },

  deleteDraft(id: string): SavedDraft[] {
    const next = this.getDrafts().filter((d) => d.id !== id);
    try {
      window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    return next;
  },

  getHistory(): DownloadRecord[] {
    try {
      const raw = window.localStorage.getItem(HISTORY_KEY);
      return raw ? (JSON.parse(raw) as DownloadRecord[]) : [];
    } catch {
      return [];
    }
  },

  addHistory(record: DownloadRecord): DownloadRecord[] {
    const next = [record, ...this.getHistory()].slice(0, 20);
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    return next;
  },
};
