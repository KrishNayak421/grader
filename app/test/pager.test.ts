import { describe, expect, it } from "vitest";
import { Pager } from "../src/pager";
import type { StudentRow, StudentsPage } from "../src/types";

const TOTAL = 45;
const row = (id: number): StudentRow => ({ id, name: `S${id}`, grade: 50, missingCount: 0, pendingCount: 0, items: [] });
const pageOf = (page: number): StudentsPage => {
  const start = (page - 1) * 20;
  const ids = Array.from({ length: Math.max(0, Math.min(20, TOTAL - start)) }, (_, i) => start + i + 1);
  return { students: ids.map(row), page, pageSize: 20, total: TOTAL, nextPage: start + 20 < TOTAL ? page + 1 : null };
};

/** Fake API where listed pages fail once. */
function fakeApi(failOnce: number[] = []) {
  const calls: number[] = [];
  const pending = new Set(failOnce);
  const fn = async (page: number) => {
    calls.push(page);
    if (pending.delete(page)) throw new Error("Simulated network failure. Please retry.");
    return pageOf(page);
  };
  return { fn, calls };
}

describe("Pager", () => {
  it("page 2 fails once: page 1 stays, retry appends 20 exactly once, then 5", async () => {
    const api = fakeApi([2]);
    const p = new Pager(api.fn);
    await p.load();
    expect(p.state.students).toHaveLength(20);

    await p.loadMore(); // page 2 fails
    expect(p.state.students).toHaveLength(20); // page 1 still visible
    expect(p.state.moreError).toMatch(/Simulated/);
    expect(p.state.nextPage).toBe(2);

    await p.loadMore(); // onEndReached must not auto-spin while in error
    expect(api.calls).toEqual([1, 2]);

    await p.retryMore(); // same page again
    expect(api.calls).toEqual([1, 2, 2]);
    expect(p.state.students).toHaveLength(40);
    expect(p.state.moreError).toBeUndefined();

    await p.loadMore();
    expect(p.state.students).toHaveLength(45);
    expect(p.state.nextPage).toBeNull();
    const ids = p.state.students.map((s) => s.id);
    expect(new Set(ids).size).toBe(45);
    expect(ids).toEqual(Array.from({ length: 45 }, (_, i) => i + 1));
  });

  it("ignores concurrent loadMore calls (no duplicate page fetch)", async () => {
    const api = fakeApi();
    const p = new Pager(api.fn);
    await p.load();
    await Promise.all([p.loadMore(), p.loadMore(), p.loadMore()]);
    expect(api.calls).toEqual([1, 2]);
    expect(p.state.students).toHaveLength(40);
  });

  it("fresh-load failure shows error with retry via load()", async () => {
    const api = fakeApi([1]);
    const p = new Pager(api.fn);
    await p.load();
    expect(p.state.phase).toBe("error");
    await p.load();
    expect(p.state.phase).toBe("ready");
    expect(p.state.students).toHaveLength(20);
  });

  it("refresh failure preserves old data (all loaded pages) and sets a brief notice", async () => {
    let down = false;
    const p = new Pager(async (page) => { if (down) throw new Error("boom"); return pageOf(page); }, () => {}, 10);
    await p.load();
    await p.loadMore();
    expect(p.state.students).toHaveLength(40);
    down = true;
    await p.refresh();
    expect(p.state.students).toHaveLength(40); // untouched
    expect(p.state.refreshing).toBe(false);
    expect(p.state.refreshNotice).toMatch(/boom/);
    await new Promise((r) => setTimeout(r, 30));
    expect(p.state.refreshNotice).toBeUndefined();
    down = false;
    await p.refresh();
    expect(p.state.students).toHaveLength(20); // fresh page 1
  });

  it("a late response from an old filter does not overwrite the new one", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const fn = async (_page: number, f: { q?: string }) => {
      if (f.q === "old") { await gate; return { ...pageOf(1), students: [row(99)] }; }
      return pageOf(1);
    };
    const p = new Pager(fn);
    const first = p.load({ q: "old" });
    await p.load({ q: "new" });
    release();
    await first;
    expect(p.state.students).toHaveLength(20);
    expect(p.state.students.some((s) => s.id === 99)).toBe(false);
  });
});
