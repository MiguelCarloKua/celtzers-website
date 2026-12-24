"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { OpenBook } from "./art/Scenes";
import CaseTitle from "./CaseTitle";
import { BAR_SUBJECTS, moveTo } from "./Filing";
import { DownIcon, DownloadIcon, StarIcon, UpIcon } from "./icons";
import { Dialog, ITEM, Menu, Text } from "./ui";
import { MAX_FILE, readFile } from "@/lib/check";
import { caseName } from "@/lib/format";
import { useSettings } from "@/lib/prefs";
import { addDigest, addFolders, addReviewer, changeDigests, removeDigests, removeFolder, saveFolders, useData } from "@/lib/store";
import { say } from "@/lib/toast";
import { type Digest, type Folder, PART_ORDER } from "@/lib/types";
import { downloadWord } from "@/lib/word";

type Sort = "made" | "decided" | "name" | "mine";
const SORTS: [Sort, string][] = [
  ["made", "Newest digest first"],
  ["decided", "Newest decision first"],
  ["name", "Name, A to Z"],
  ["mine", "My order"],
];
const decided = (d: Digest) => Date.parse(d.meta.date) || 0;
const unchecked = (d: Digest) => PART_ORDER.reduce((n, k) => n + d.parts[k].filter((l) => !l.checked).length, 0);
const inOrder = (a: Digest, b: Digest) => (a.order ?? 0) - (b.order ?? 0) || a.madeAt.localeCompare(b.madeAt);
/** Everything a search can match. */
const words = (d: Digest) => `${d.meta.number} ${caseName(d.meta)} ${(d.tags ?? []).join(" ")} ${PART_ORDER.flatMap((k) => d.parts[k].map((l) => `${l.text} ${l.note ?? ""}`)).join(" ")}`.toLowerCase();

export default function Library() {
  const router = useRouter();
  const s = useSettings();
  const { ready, digests, folders } = useData();
  const file = useRef<HTMLInputElement>(null);
  const [find, setFind] = useState("");
  const [where, setWhere] = useState(""); // "" is all, "-" is none, otherwise a subject
  const [sort, setSort] = useState<Sort>("made");
  const [only, setOnly] = useState<{ favorite?: boolean; unchecked?: boolean; tag?: string }>({});
  const [chosen, setChosen] = useState<string[] | null>(null);
  const [naming, setNaming] = useState<{ folder?: Folder; name: string } | null>(null);
  const [bad, setBad] = useState("");

  const folder = folders.find((f) => f.id === where);
  const subjectOf = (d: Digest) => folders.find((f) => f.id === d.folder);
  const there = digests.filter((d) => (where === "-" ? !subjectOf(d) : !folder || d.folder === folder.id));
  const q = find.trim().toLowerCase();
  const rows = there
    .filter((d) => (!only.favorite || d.favorite) && (!only.unchecked || unchecked(d) > 0) && (!only.tag || d.tags?.includes(only.tag)) && (!q || q.split(/\s+/).every((w) => words(d).includes(w))))
    .sort(sort === "decided" ? (a, b) => decided(b) - decided(a) : sort === "name" ? (a, b) => caseName(a.meta).localeCompare(caseName(b.meta)) : sort === "mine" && folder ? inOrder : (a, b) => b.madeAt.localeCompare(a.madeAt));
  const tags = [...new Set(digests.flatMap((d) => d.tags ?? []))].sort();
  const free = BAR_SUBJECTS.filter((n) => !folders.some((f) => f.name === n));
  const filtered = !!q || only.favorite || only.unchecked || !!only.tag;
  const picked = chosen?.filter((id) => digests.some((d) => d.id === id)) ?? [];

  const go = (id: string) => {
    setWhere(id);
    setSort(folders.some((f) => f.id === id) ? "mine" : sort === "mine" ? "made" : sort);
  };
  const open = async (f: File | undefined) => {
    setBad("");
    if (!f) return;
    try {
      if (f.size > MAX_FILE) throw new Error("This file is too large to be a Lawlite file.");
      const x = readFile(await f.text());
      if (x.kind === "backup") throw new Error("This file is a backup of a whole library. Restore it in Settings, under Your data.");
      const id = await addDigest({ ...x.digest, fromFile: true });
      say("The digest was added to your library.");
      router.push(`/digest/${id}`);
    } catch (e) {
      setBad((e as Error).message);
    }
  };
  const remove = (ids: string[]) => {
    const name = ids.length === 1 ? digests.find((d) => d.id === ids[0])?.meta.number : `${ids.length} digests`;
    say(`${name} ${ids.length === 1 ? "was" : "were"} removed.`, removeDigests(ids));
  };
  const shift = (d: Digest, by: number) => {
    const list = [...there].sort(inOrder);
    const at = list.indexOf(d);
    list.splice(at, 1);
    list.splice(at + by, 0, d);
    const place = new Map(list.map((x, i) => [x.id, i + 1]));
    changeDigests(list.map((x) => x.id), (x) => ({ order: place.get(x.id) }));
  };
  const shiftFolder = (f: Folder, by: number) => {
    const list = folders.filter((x) => x !== f);
    list.splice(folders.indexOf(f) + by, 0, f);
    saveFolders(list.map((x, i) => ({ ...x, order: i + 1 })));
  };
  const make = (ids: string[], name: string) => router.push(`/reviewer/${addReviewer({ name, digests: ids, parts: ["issue", "ruling", "doctrine", "reasons", "facts"] })}`);

  const places: [string, string, number][] = [["", "All digests", digests.length], ...folders.map((f): [string, string, number] => [f.id, f.name, digests.filter((d) => d.folder === f.id).length]), ...(folders.length ? [["-", "No subject", digests.filter((d) => !subjectOf(d)).length] as [string, string, number]] : [])];
  const mover = (ids: string[], done?: () => void) => (
    <>
      {folders.map((f) => (
        <button key={f.id} type="button" className={ITEM} onClick={() => (moveTo(ids, f.id, f.name), done?.())}>
          {f.name}
        </button>
      ))}
      {free.map((n) => (
        <button key={n} type="button" className={`${ITEM} text-muted`} onClick={() => (moveTo(ids, addFolders([n])[0], n), done?.())}>
          {n}
        </button>
      ))}
      <button type="button" className={`${ITEM} border-t border-line`} onClick={() => (moveTo(ids, undefined, ""), done?.())}>
        No subject
      </button>
    </>
  );

  return (
    <main className="wrap pb-16 pt-9 lg:pb-22 lg:pt-14">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div>
          <h1 className="font-serif text-4xl leading-[1.15] lg:text-5xl">Your digests</h1>
          <p className="mt-2.5 text-muted">Saved in this browser. They open right away, with your edits.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" className="btn" onClick={() => file.current?.click()}>
            Open a file
          </button>
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            className="hidden"
            aria-label="Digest file"
            onChange={(e) => {
              void open(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <Link href="/" className="btn btn-main">
            New digest
          </Link>
        </div>
      </div>
      <p role="alert" className="mt-2 text-bad">
        {bad}
      </p>

      {digests.length === 0 ? (
        ready && (
          <div className="mt-7 flex flex-col items-center gap-6 border-y border-line py-12 text-center">
            <OpenBook />
            <p className="font-serif text-[1.5625rem]">No saved digests yet</p>
            <Link href="/" className="btn btn-main">
              Make one from a Lawphil link
            </Link>
          </div>
        )
      ) : (
        <div className="mt-6 grid items-start gap-x-14 lg:grid-cols-[230px_1fr]">
          <nav aria-label="Subjects" className="hidden lg:sticky lg:top-6 lg:block">
            <h2 className="head2 mb-1.5">Subjects</h2>
            <ul>
              {places.map(([id, name, n]) => (
                <li key={id}>
                  <button type="button" aria-current={where === id ? "true" : undefined} onClick={() => go(id)} className={`-mx-3 flex min-h-11 w-[calc(100%+1.5rem)] items-center justify-between gap-3 rounded-lg px-3 py-2 text-left leading-snug ${where === id ? "bg-tint font-semibold text-deep" : "hover:bg-wash"}`}>
                    {name}
                    <span className="text-[0.9375rem] font-normal tabular-nums text-muted">{n}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className="link mt-1 min-h-11 font-semibold" onClick={() => setNaming({ name: "" })}>
              Add a subject
            </button>
          </nav>

          <div className="min-w-0">
            <div className="mb-4 flex items-center gap-3 lg:hidden">
              <select aria-label="Subject" className="field flex-1" value={where} onChange={(e) => go(e.target.value)}>
                {places.map(([id, name, n]) => (
                  <option key={id} value={id}>
                    {name} ({n})
                  </option>
                ))}
              </select>
              <button type="button" className="btn px-3" onClick={() => setNaming({ name: "" })}>
                Add a subject
              </button>
            </div>
            <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
              <div className="min-w-0 flex-1 basis-64">
                <label htmlFor="find" className="mb-1.5 block font-semibold">
                  Find a case
                </label>
                <input id="find" type="search" className="field h-12" placeholder="Name, G.R. number or words in the digest" value={find} onChange={(e) => setFind(e.target.value)} />
              </div>
              <div>
                <label htmlFor="sort" className="mb-1.5 block font-semibold">
                  Sort by
                </label>
                <select id="sort" className="field h-12 w-auto" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                  {SORTS.filter(([v]) => v !== "mine" || folder).map(([v, name]) => (
                    <option key={v} value={v}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
              <label className="flex min-h-11 items-center gap-2.5">
                <input type="checkbox" checked={!!only.favorite} onChange={(e) => setOnly({ ...only, favorite: e.target.checked })} />
                Favorites
              </label>
              <label className="flex min-h-11 items-center gap-2.5">
                <input type="checkbox" checked={!!only.unchecked} onChange={(e) => setOnly({ ...only, unchecked: e.target.checked })} />
                With lines left to check
              </label>
              {tags.length > 0 && (
                <label className="flex min-h-11 items-center gap-2.5">
                  Tag
                  <select className="field h-10 min-h-0 w-auto max-w-44" value={only.tag ?? ""} onChange={(e) => setOnly({ ...only, tag: e.target.value || undefined })}>
                    <option value="">Any</option>
                    {tags.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
              )}
              <button type="button" className="link ml-auto min-h-11 font-semibold" onClick={() => setChosen(chosen ? null : [])}>
                {chosen ? "Stop choosing" : "Choose several"}
              </button>
            </div>

            {folder && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-[1.75rem] leading-tight">{folder.name}</h2>
                <div className="flex flex-wrap gap-2.5">
                  {there.length > 0 && (
                    <>
                      <Link href={`/study?subject=${folder.id}`} className="btn">
                        Study it
                      </Link>
                      <button type="button" className="btn" onClick={() => make([...there].sort(inOrder).map((d) => d.id), folder.name)}>
                        Make a reviewer
                      </button>
                    </>
                  )}
                  <Menu name="Edit subject">
                    <button type="button" className={ITEM} onClick={() => setNaming({ folder, name: folder.name })}>
                      Rename
                    </button>
                    <button type="button" className={ITEM} disabled={folders[0] === folder} onClick={() => shiftFolder(folder, -1)}>
                      Move up in the list
                    </button>
                    <button type="button" className={ITEM} disabled={folders.at(-1) === folder} onClick={() => shiftFolder(folder, 1)}>
                      Move down in the list
                    </button>
                    <button
                      type="button"
                      className={`${ITEM} text-bad`}
                      onClick={() => {
                        const undo = removeFolder(folder.id);
                        setWhere("");
                        setSort("made");
                        say(`${folder.name} was deleted. Its digests are still here, without a subject.`, undo);
                      }}
                    >
                      Delete the subject
                    </button>
                  </Menu>
                </div>
              </div>
            )}

            {chosen && (
              <div className="sticky top-0 z-10 mt-4 flex flex-wrap items-center gap-2.5 rounded-lg bg-tint px-4 py-2.5">
                <p className="mr-auto min-w-32">{picked.length ? `${picked.length} chosen` : "Tick the digests you want."}</p>
                <button type="button" className="btn px-3" onClick={() => setChosen(picked.length === rows.length ? [] : rows.map((d) => d.id))}>
                  {picked.length === rows.length && rows.length ? "Choose none" : "Choose all"}
                </button>
                {picked.length > 0 && (
                  <>
                    <Menu name="Move to" className="btn px-3">
                      {mover(picked, () => setChosen(null))}
                    </Menu>
                    <button type="button" className="btn px-3" onClick={() => make(rows.filter((d) => picked.includes(d.id)).map((d) => d.id), folder?.name ?? "My reviewer")}>
                      Make a reviewer
                    </button>
                    <button type="button" className="btn btn-bad px-3" onClick={() => (remove(picked), setChosen(null))}>
                      Remove
                    </button>
                  </>
                )}
              </div>
            )}

            <div className="mt-4 border-b border-line">
              {rows.map((d, i) => {
                const left = unchecked(d);
                const subject = subjectOf(d);
                return (
                  <article key={d.id} className="grid items-start gap-x-7 gap-y-4 border-t border-line py-6 xl:grid-cols-[1fr_auto]">
                    <div className="flex min-w-0 gap-4">
                      {chosen && <input type="checkbox" className="mt-7" aria-label={`Choose ${d.meta.number}`} checked={chosen.includes(d.id)} onChange={(e) => setChosen(e.target.checked ? [...chosen, d.id] : chosen.filter((x) => x !== d.id))} />}
                      <div className="min-w-0">
                        <p className="text-[0.9375rem] text-muted">
                          <span className="font-semibold text-ink">{d.meta.number}</span>
                          {d.meta.date && `, ${d.meta.date}`}
                        </p>
                        <h3 className="mt-1 font-serif text-[1.4375rem] leading-[1.32]">
                          <Link href={`/digest/${d.id}`} className="hover:underline hover:decoration-1 hover:underline-offset-4">
                            <CaseTitle meta={d.meta} />
                          </Link>
                        </h3>
                        <p className="read-text mt-2 line-clamp-3 max-w-[66ch]">
                          <strong>Ruling:</strong> {d.parts.ruling[0]?.text}
                        </p>
                        <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[0.9375rem] text-muted">
                          <span>{left ? `${left} ${left === 1 ? "line" : "lines"} left to check` : "Every line checked"}</span>
                          {!folder && subject && <span>{subject.name}</span>}
                          {d.length === "short" && <span>Short</span>}
                          {d.direction === "backward" && <span>Read bottom to top</span>}
                          {d.fromFile && <span>From a file</span>}
                          {d.tags?.map((t) => (
                            <button key={t} type="button" className="link" onClick={() => setOnly({ ...only, tag: t })} aria-label={`Show digests tagged ${t}`}>
                              {t}
                            </button>
                          ))}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 sm:gap-2">
                      <button type="button" className="btn btn-quiet px-2.5" aria-pressed={!!d.favorite} aria-label={`Favorite ${d.meta.number}`} title="Favorite" onClick={() => changeDigests([d.id], () => ({ favorite: d.favorite ? undefined : true }))}>
                        <StarIcon on={d.favorite} />
                      </button>
                      {sort === "mine" && folder && !filtered && (
                        <>
                          <button type="button" className="btn btn-quiet px-2.5" aria-label={`Move ${d.meta.number} up`} title="Move up" disabled={i === 0} onClick={() => shift(d, -1)}>
                            <UpIcon />
                          </button>
                          <button type="button" className="btn btn-quiet px-2.5" aria-label={`Move ${d.meta.number} down`} title="Move down" disabled={i === rows.length - 1} onClick={() => shift(d, 1)}>
                            <DownIcon />
                          </button>
                        </>
                      )}
                      <Link href={`/digest/${d.id}`} className="btn btn-main px-3 sm:px-4.5" aria-label={`Open ${d.meta.number}`}>
                        Open
                      </Link>
                      <button type="button" className="btn px-3" aria-label={`Download Word file for ${d.meta.number}`} onClick={() => void downloadWord(d, s).catch(() => say("The Word file could not be made. Try again."))}>
                        <span className="hidden sm:inline">
                          <DownloadIcon />
                        </span>
                        Word
                      </button>
                      <Menu name="Move" label={`Move ${d.meta.number} to a subject`} className="btn btn-quiet px-1.5 sm:px-3">
                        {mover([d.id])}
                      </Menu>
                      <button type="button" className="btn btn-quiet px-1.5 sm:px-3" aria-label={`Remove ${d.meta.number}`} onClick={() => remove([d.id])}>
                        Remove
                      </button>
                    </div>
                  </article>
                );
              })}
              {!rows.length && (
                <div className="border-t border-line py-9">
                  {filtered ? (
                    <>
                      <p>No saved digest matches that.</p>
                      <button
                        type="button"
                        className="btn mt-4"
                        onClick={() => {
                          setFind("");
                          setOnly({});
                        }}
                      >
                        Show them all
                      </button>
                    </>
                  ) : (
                    <p className="max-w-[56ch]">Nothing is in here yet. Use Move on a digest to put it in this subject.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Dialog open={!!naming} onClose={() => setNaming(null)} title={naming?.folder ? "Rename this subject" : "Add a subject"}>
        {naming && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const name = naming.name.trim();
              if (!name) return;
              if (naming.folder) saveFolders([{ ...naming.folder, name }]);
              else go(addFolders([name])[0]);
              setNaming(null);
            }}
          >
            <Text name="Name" value={naming.name} onChange={(name) => setNaming({ ...naming, name })} />
            {!naming.folder && free.length > 0 && (
              <>
                <p className="mb-1 mt-5 font-semibold">Or add a bar subject</p>
                <div className="flex flex-wrap gap-2">
                  {free.map((n) => (
                    <button key={n} type="button" className="btn min-h-10 whitespace-normal px-3.5 py-1.5 text-left text-[0.9375rem] font-medium" onClick={() => addFolders([n])}>
                      {n}
                    </button>
                  ))}
                </div>
                <button type="button" className="link mt-2 min-h-11 font-semibold" onClick={() => (addFolders(free), setNaming(null))}>
                  Add all of them
                </button>
              </>
            )}
            <div className="mt-5 flex gap-3">
              <button className="btn btn-main" disabled={!naming.name.trim()}>
                {naming.folder ? "Rename" : "Add"}
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => setNaming(null)}>
                {naming.folder ? "Cancel" : "Close"}
              </button>
            </div>
          </form>
        )}
      </Dialog>
    </main>
  );
}
