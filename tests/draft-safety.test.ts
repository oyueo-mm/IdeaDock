// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { makeIdea, type Idea } from "../src/lib/model";

const state = vi.hoisted(() => ({
  session: null as string | null,
  disk: new Map<string, unknown>(),
  save: vi.fn(),
  user: {
    id: "google:alice",
    email: "alice@example.com",
    user_metadata: { full_name: "Alice" },
  },
}));
vi.mock("../src/lib/paint", () => ({ afterPaint: async () => {} }));
vi.mock("../src/lib/local-db", () => ({
  localDb: {
    get: async (key: string) => structuredClone(state.disk.get(key)),
    update: async (key: string, change: (stored: unknown) => unknown) =>
      void state.disk.set(
        key,
        structuredClone(change(structuredClone(state.disk.get(key)))),
      ),
  },
}));
vi.mock("../src/lib/drive", async (original) => ({
  ...(await original<object>()),
  driveConfigured: false,
  driveSessionAccount: () => state.session,
  subscribeDriveSession: () => () => {},
  rememberedDriveUser: () => state.user,
  rememberDriveUser: () => {},
  driveRepositoryFor: () => ({ list: async () => [], save: state.save }),
}));
import { keepForeignFolders } from "../src/lib/draft-merge";
import { makeFolder, type Folder } from "../src/lib/folders";
import { useDriveIdeas } from "../src/lib/use-ideas";

const idea = (title: string) => makeIdea(title, state.user.id);
const titles = (ideas: Idea[]) => ideas.map((i) => i.title).sort();
const settle = () => act(() => new Promise<void>((r) => setTimeout(r, 30)));
beforeEach(() => {
  state.disk.clear();
  state.save.mockReset();
  state.session = null;
});
afterEach(cleanup);

describe("draft safety", () => {
  it("saves the other ideas while one waits for a conflict decision", async () => {
    state.session = state.user.id;
    const conflicted = idea("conflicted"),
      other = idea("unrelated");
    state.save.mockImplementation(async (value: Idea) => {
      if (value.id === conflicted.id) throw new Error("VERSION_CONFLICT");
      return { idea: { ...value, version: 1 }, head: "head" };
    });
    const { result } = renderHook(() => useDriveIdeas());
    await waitFor(() => expect(result.current.status).toContain("저장됨"));
    act(() => {
      result.current.update(conflicted);
      result.current.update(other);
    });
    await act(async () => result.current.flush());
    expect(result.current.pendingCount).toBe(1);
    expect(result.current.conflicts).toEqual([conflicted.id]);
    expect(result.current.error).toContain("다른 기기의 변경");
  });

  it("keeps the unsent drafts of two tabs", async () => {
    const a = renderHook(() => useDriveIdeas()),
      b = renderHook(() => useDriveIdeas());
    await settle();
    act(() => a.result.current.update(idea("tab A")));
    await settle();
    a.unmount();
    act(() => b.result.current.update(idea("tab B")));
    await settle();
    b.unmount();
    const reopened = renderHook(() => useDriveIdeas());
    await waitFor(() =>
      expect(titles(reopened.result.current.ideas)).toEqual(["tab A", "tab B"]),
    );
    expect(reopened.result.current.pendingCount).toBe(2);
  });

  it("does not bring back a draft this tab has already saved", async () => {
    state.session = state.user.id;
    state.save.mockImplementation(async (value: Idea) => ({
      idea: { ...value, version: 1 },
      head: "head",
    }));
    const { result } = renderHook(() => useDriveIdeas());
    await waitFor(() => expect(result.current.status).toContain("저장됨"));
    act(() => result.current.update(idea("saved")));
    await act(async () => result.current.flush());
    const [stored] = [...state.disk.values()] as { pending: object }[];
    expect(stored.pending).toEqual({});
  });

  it("merges folder drafts of two tabs, but never into a loop", () => {
    const cache = (folders: Folder[], ...drafts: Folder[]) => ({
      folders,
      heads: {},
      pending: Object.fromEntries(
        drafts.map((folder) => [folder.id, { folder, parent: null, seq: 1 }]),
      ),
    });
    const a = makeFolder("A", state.user.id, null),
      b = makeFolder("B", state.user.id, null);
    const both = keepForeignFolders(cache([b], b), cache([a], a), {});
    expect(both.folders.map((f) => f.name)).toEqual(["A", "B"]);
    expect(Object.keys(both.pending)).toHaveLength(2);
    const mine = cache([{ ...a, parent_id: b.id }, b], {
      ...a,
      parent_id: b.id,
    });
    const other = cache([a, { ...b, parent_id: a.id }], {
      ...b,
      parent_id: a.id,
    });
    expect(keepForeignFolders(other, mine, {})).toBe(mine);
  });
});
