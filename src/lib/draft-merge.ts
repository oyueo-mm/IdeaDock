import { validateFolders, type Folder } from "./folders";
import type { Idea } from "./model";

export type Pending = { idea: Idea; parent: string | null; seq: number };
export type IdeaCache = {
  ideas: Idea[];
  pending: Record<string, Pending>;
  heads: Record<string, string>;
};
type Item = { id: string; updated_at: string };
/** Drafts this tab finished: item id -> updated_at of the finished draft. */
export type Settled = Record<string, string>;
/**
 * Every tab of an account writes the same device cache. Before replacing it,
 * keep unsent drafts that another tab stored there; otherwise closing that tab
 * would lose them. Drafts this tab finished itself must not come back.
 */
function keepForeign<P, T extends Item>(
  stored: Record<string, P> | undefined,
  pending: Record<string, P>,
  items: T[],
  settled: Settled,
  itemOf: (draft: P) => T,
) {
  const foreign = Object.entries(stored ?? {}).filter(
    ([id, draft]) => !pending[id] && settled[id] !== itemOf(draft).updated_at,
  );
  if (!foreign.length) return null;
  const drafts = new Map(foreign.map(([id, draft]) => [id, itemOf(draft)]));
  const known = new Set(items.map((item) => item.id));
  return {
    pending: { ...Object.fromEntries(foreign), ...pending },
    items: [
      ...items.map((item) => drafts.get(item.id) ?? item),
      ...[...drafts.values()].filter((item) => !known.has(item.id)),
    ],
  };
}
export function keepForeignIdeas(
  stored: IdeaCache | undefined,
  mine: IdeaCache,
  settled: Settled,
): IdeaCache {
  const merged = keepForeign(
    stored?.pending,
    mine.pending,
    mine.ideas,
    settled,
    (draft) => draft.idea,
  );
  return merged
    ? { ...mine, pending: merged.pending, ideas: merged.items }
    : mine;
}

export type PendingFolder = {
  folder: Folder;
  parent: string | null;
  seq: number;
};
export type FolderCache = {
  folders: Folder[];
  pending: Record<string, PendingFolder>;
  heads: Record<string, string>;
};
export function keepForeignFolders(
  stored: FolderCache | undefined,
  mine: FolderCache,
  settled: Settled,
): FolderCache {
  const merged = keepForeign(
    stored?.pending,
    mine.pending,
    mine.folders,
    settled,
    (draft) => draft.folder,
  );
  if (!merged) return mine;
  try {
    // Two tabs can move folders into each other; never store such a loop,
    // because a cache that fails validation cannot be opened again.
    validateFolders(merged.items);
  } catch {
    return mine;
  }
  return { ...mine, pending: merged.pending, folders: merged.items };
}
