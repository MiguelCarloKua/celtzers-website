// Where the reader's things are kept: IndexedDB, or localStorage when the browser does not allow that, or only this visit.
// Nothing here knows what a digest is. It keeps records by key.
export type Records = [key: string, value: unknown][];
export interface Backend {
  kind: "indexeddb" | "localstorage" | "visit";
  /** IndexedDB did not answer in time. The reader's things may still be in it. */
  slow?: boolean;
  all(): Promise<Records>;
  get(keys: string[]): Promise<Records>;
  /** Saves every change or none of them. `undefined` removes a record. */
  put(changes: Records): Promise<void>;
}

const wrap = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => ((r.onsuccess = () => ok(r.result)), (r.onerror = () => no(r.error))));

class Slow extends Error {}

export async function openIndexedDb(wait = 10_000): Promise<Backend> {
  const db = await new Promise<IDBDatabase>((ok, no) => {
    // Some browsers never answer when site data is blocked. A busy computer can also take a few seconds.
    const late = setTimeout(() => no(new Slow()), wait);
    const r = indexedDB.open("lawlite", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("records");
    r.onsuccess = () => (clearTimeout(late), ok(r.result));
    r.onerror = () => (clearTimeout(late), no(r.error));
  });
  const store = (mode: IDBTransactionMode) => db.transaction("records", mode).objectStore("records");
  return {
    kind: "indexeddb",
    async all() {
      const s = store("readonly");
      const [keys, values] = await Promise.all([wrap(s.getAllKeys()), wrap(s.getAll())]);
      return keys.map((k, i) => [String(k), values[i]]);
    },
    async get(keys) {
      const s = store("readonly");
      return Promise.all(keys.map(async (k) => [k, await wrap(s.get(k))] as [string, unknown]));
    },
    put(changes) {
      return new Promise((ok, no) => {
        const s = store("readwrite");
        const t = s.transaction;
        t.oncomplete = () => ok();
        t.onabort = t.onerror = () => no(t.error ?? new Error("The save was stopped"));
        for (const [k, v] of changes) if (v === undefined) s.delete(k);
        else s.put(v, k);
      });
    },
  };
}

const PREFIX = "lawlite.r.";
export function openLocalStorage(local: Storage): Backend {
  local.setItem(`${PREFIX}?`, "1"); // Throws when storage is blocked.
  local.removeItem(`${PREFIX}?`);
  const read = (k: string): unknown => {
    try {
      return JSON.parse(local.getItem(PREFIX + k) ?? "null") ?? undefined;
    } catch {
      return undefined;
    }
  };
  return {
    kind: "localstorage",
    async all() {
      const keys = Array.from({ length: local.length }, (_, i) => local.key(i)!).filter((k) => k.startsWith(PREFIX));
      return keys.map((k) => [k.slice(PREFIX.length), read(k.slice(PREFIX.length))]);
    },
    get: async (keys) => keys.map((k) => [k, read(k)]),
    async put(changes) {
      const before = changes.map(([k]) => [k, local.getItem(PREFIX + k)] as const);
      const set = (k: string, v: string | null) => (v === null ? local.removeItem(PREFIX + k) : local.setItem(PREFIX + k, v));
      try {
        for (const [k, v] of changes) set(k, v === undefined ? null : JSON.stringify(v));
      } catch (e) {
        for (const [k] of before) local.removeItem(PREFIX + k);
        for (const [k, v] of before) set(k, v);
        throw e;
      }
    },
  };
}

export const openVisit = (): Backend => ({ kind: "visit", all: async () => [], get: async (keys) => keys.map((k) => [k, undefined]), put: async () => {} });

export async function openStorage(): Promise<Backend> {
  try {
    return await openIndexedDb();
  } catch (e) {
    const slow = e instanceof Slow;
    try {
      return { ...openLocalStorage(localStorage), slow };
    } catch {
      return { ...openVisit(), slow };
    }
  }
}

/**
 * Brings back what was kept in localStorage while IndexedDB could not be used. Two different digests with one
 * name are both kept. localStorage is cleared only after the new place reads back the same.
 */
export async function adopt(local: Storage, to: Backend): Promise<void> {
  if (to.kind !== "indexeddb") return;
  const from = openLocalStorage(local);
  const rows = (await from.all()).filter(([, v]) => v !== undefined);
  if (!rows.length) return;
  const here = new Map(await to.all());
  const changes: Records = [];
  for (const [key, value] of rows) {
    const old = here.get(key);
    if (old === undefined) changes.push([key, value]);
    else if (same(old, value)) continue;
    else if (key.startsWith("s:")) changes.push([key, { ...(old as object), ...(value as object) }]);
    else if (key.startsWith("d:") || key.startsWith("r:")) {
      let n = 2;
      while (here.has(`${key}-${n}`)) n++;
      changes.push([`${key}-${n}`, { ...(value as object), id: `${key.slice(2)}-${n}` }]);
    }
  }
  await to.put(changes);
  const back = await to.get(changes.map(([k]) => k));
  if (back.every(([, v], i) => same(v, changes[i][1]))) await from.put(rows.map(([k]) => [k, undefined]));
}

/** Stable text for comparing two records, whatever the order of their fields. */
export const same = (a: unknown, b: unknown) => stable(a) === stable(b);
const stable = (x: unknown): string =>
  JSON.stringify(x, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));

export const OLD_KEY = "lawlite.digests.v1";

/**
 * Moves digests from the old localStorage list. The old list is only cleared of what was
 * written to the new place and read back the same. Anything else stays where it was.
 */
export async function migrate(
  local: Pick<Storage, "getItem" | "setItem" | "removeItem">,
  to: Backend,
  read: (x: unknown) => { id: string } | null
): Promise<{ found: { id: string }[]; unreadable: number; moved: boolean }> {
  const raw = local.getItem(OLD_KEY);
  if (raw === null) return { found: [], unreadable: 0, moved: true };
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    return { found: [], unreadable: 1, moved: false };
  }
  if (!Array.isArray(list)) return { found: [], unreadable: 1, moved: false };

  const here = new Map(await to.all());
  const found: { id: string }[] = [];
  const bad: unknown[] = [];
  const changes: Records = [];
  for (const old of list) {
    const d = read(old);
    if (!d) {
      bad.push(old);
      continue;
    }
    // Two versions with one name can only come from an old tab. Keep both.
    let id = d.id;
    for (let n = 2; here.has(`d:${id}`) && !same(here.get(`d:${id}`), { ...d, id }); n++) id = `${d.id}-${n}`;
    const next = { ...d, id };
    found.push(next);
    here.set(`d:${id}`, next);
    changes.push([`d:${id}`, next]);
  }
  if (to.kind === "visit") return { found, unreadable: bad.length, moved: false };
  try {
    await to.put(changes);
    const back = await to.get(changes.map(([k]) => k));
    if (!back.every(([, v], i) => same(v, changes[i][1]))) return { found, unreadable: bad.length, moved: false };
    if (bad.length) local.setItem(OLD_KEY, JSON.stringify(bad));
    else local.removeItem(OLD_KEY);
    return { found, unreadable: bad.length, moved: true };
  } catch {
    return { found, unreadable: bad.length, moved: false };
  }
}
