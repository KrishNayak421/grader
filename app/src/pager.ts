// Pure paging/recovery state machine (no React, no React Native) so it can be unit-tested.
import type { Filter, StudentRow, StudentsPage } from "./types";

export interface PagerState {
  students: StudentRow[];
  nextPage: number | null;
  total: number;
  phase: "loading" | "ready" | "error"; // fresh-load phase
  error?: string; // fresh-load error
  loadingMore: boolean;
  moreError?: string; // next-page failure; list is preserved
  refreshing: boolean;
  refreshNotice?: string; // brief message after a failed refresh; list is preserved
}

export type FetchPage = (page: number, filter: Filter) => Promise<StudentsPage>;

const initial = (): PagerState => ({ students: [], nextPage: null, total: 0, phase: "loading", loadingMore: false, refreshing: false });
const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

export class Pager {
  state: PagerState = initial();
  private epoch = 0; // bumped on every fresh load / refresh so late responses are ignored
  private filter: Filter = {};
  private noticeTimer?: ReturnType<typeof setTimeout>;

  constructor(private fetchPage: FetchPage, private onChange: (s: PagerState) => void = () => {}, private noticeMs = 4000) {}

  private set(patch: Partial<PagerState>) {
    this.state = { ...this.state, ...patch };
    this.onChange(this.state);
  }

  /** Fresh load (also used when the filter changes). Clears the list. */
  async load(filter: Filter = this.filter) {
    this.filter = filter;
    const my = ++this.epoch;
    this.set({ ...initial() });
    try {
      const p = await this.fetchPage(1, filter);
      if (my !== this.epoch) return;
      this.set({ students: dedupe([], p.students), nextPage: p.nextPage, total: p.total, phase: "ready" });
    } catch (e) {
      if (my !== this.epoch) return;
      this.set({ phase: "error", error: msg(e) });
    }
  }

  /** Append the next page. After a failure it does nothing until retryMore() so onEndReached can't spin. */
  async loadMore() {
    const s = this.state;
    if (s.phase !== "ready" || s.loadingMore || s.refreshing || s.moreError || s.nextPage === null) return;
    await this.fetchNext();
  }

  /** Retry the SAME page that failed (nextPage is untouched by a failure). */
  async retryMore() {
    if (this.state.phase !== "ready" || this.state.loadingMore || this.state.nextPage === null) return;
    this.set({ moreError: undefined });
    await this.fetchNext();
  }

  private async fetchNext() {
    const my = this.epoch;
    const page = this.state.nextPage as number;
    this.set({ loadingMore: true, moreError: undefined });
    try {
      const p = await this.fetchPage(page, this.filter);
      if (my !== this.epoch) return;
      this.set({ students: dedupe(this.state.students, p.students), nextPage: p.nextPage, total: p.total, loadingMore: false });
    } catch (e) {
      if (my !== this.epoch) return;
      this.set({ loadingMore: false, moreError: msg(e) });
    }
  }

  /** Pull-to-refresh: reload page 1. On failure keep the existing data and show a brief notice. */
  async refresh() {
    if (this.state.phase !== "ready" || this.state.refreshing) return;
    const my = ++this.epoch;
    clearTimeout(this.noticeTimer);
    this.set({ refreshing: true, refreshNotice: undefined, loadingMore: false, moreError: undefined });
    try {
      const p = await this.fetchPage(1, this.filter);
      if (my !== this.epoch) return;
      this.set({ students: dedupe([], p.students), nextPage: p.nextPage, total: p.total, refreshing: false });
    } catch (e) {
      if (my !== this.epoch) return;
      this.set({ refreshing: false, refreshNotice: `Couldn't refresh (${msg(e)}). Showing earlier data.` });
      this.noticeTimer = setTimeout(() => this.set({ refreshNotice: undefined }), this.noticeMs);
    }
  }

  dispose() {
    this.epoch++;
    clearTimeout(this.noticeTimer);
  }
}

function dedupe(existing: StudentRow[], incoming: StudentRow[]): StudentRow[] {
  const seen = new Set(existing.map((s) => s.id));
  return [...existing, ...incoming.filter((s) => !seen.has(s.id))];
}
