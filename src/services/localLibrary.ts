import { DownloadRecord, SavedDraft } from '../types/planner';

const DRAFTS_KEY = 'planora_saved_drafts';
const HISTORY_KEY = 'planora_download_history';

/**
 * Drafts and download history live only in this browser (localStorage).
 * There is no account system: purchases are handled by Paddle and the
 * entitlement is verified by our webhook server (see account.ts).
 */
export const localLibrary = {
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
