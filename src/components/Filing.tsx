"use client";
import { useId, useState } from "react";
import { CloseIcon } from "./icons";
import { addFolders, changeDigests, useData } from "@/lib/store";
import { say } from "@/lib/toast";
import type { Digest } from "@/lib/types";

/** The subjects of the bar examinations, as a start. The reader can rename or remove any of them. */
export const BAR_SUBJECTS = [
  "Political and International Law",
  "Commercial and Taxation Laws",
  "Civil Law",
  "Labor Law",
  "Criminal Law",
  "Remedial Law and Legal Ethics",
];

/** Moves digests to a subject, or out of one, and says so. */
export function moveTo(ids: string[], folder: string | undefined, name: string) {
  const last = Date.now(); // Later moves go to the end of the subject.
  const undo = changeDigests(ids, () => ({ folder, order: folder ? last : undefined }));
  say(`${ids.length === 1 ? "The digest is" : `${ids.length} digests are`} now ${folder ? `in ${name}` : "without a subject"}.`, undo);
}

export function SubjectPicker({ digest, className = "field w-auto max-w-full" }: { digest: Digest; className?: string }) {
  const { folders } = useData();
  const id = useId();
  const free = BAR_SUBJECTS.filter((n) => !folders.some((f) => f.name === n));
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <label htmlFor={id} className="flex-none">
        Subject
      </label>
      <select
        id={id}
        className={className}
        value={digest.folder && folders.some((f) => f.id === digest.folder) ? digest.folder : ""}
        onChange={(e) => {
          const v = e.target.value;
          if (v.startsWith("+")) {
            const name = v.slice(1);
            moveTo([digest.id], addFolders([name])[0], name);
          } else moveTo([digest.id], v || undefined, folders.find((f) => f.id === v)?.name ?? "");
        }}
      >
        <option value="">None</option>
        {folders.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
        {free.length > 0 && (
          <optgroup label="Add a bar subject">
            {free.map((n) => (
              <option key={n} value={`+${n}`}>
                {n}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </div>
  );
}

export function Tags({ digest }: { digest: Digest }) {
  const { digests } = useData();
  const [text, setText] = useState("");
  const id = useId();
  const tags = digest.tags ?? [];
  const known = [...new Set(digests.flatMap((d) => d.tags ?? []))].filter((t) => !tags.includes(t)).sort();
  const add = () => {
    const fresh = text.split(",").map((t) => t.trim().slice(0, 40)).filter(Boolean);
    if (fresh.length) changeDigests([digest.id], (d) => ({ tags: [...new Set([...(d.tags ?? []), ...fresh])].slice(0, 30) }));
    setText("");
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {tags.length > 0 && (
        <ul className="contents">
          {tags.map((t) => (
            <li key={t} className="inline-flex min-h-9 items-center rounded-full border border-[#8b7dbd] pl-3.5 text-[0.9375rem]">
              {t}
              <button type="button" aria-label={`Remove the tag ${t}`} className="flex size-9 items-center justify-center" onClick={() => say(`The tag ${t} was removed.`, changeDigests([digest.id], (d) => ({ tags: d.tags?.filter((x) => x !== t) })))}>
                <CloseIcon />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input aria-label="Add a tag" placeholder="Add a tag" list={id} className="field h-10 w-34 text-base" value={text} onChange={(e) => setText(e.target.value)} onBlur={add} />
        <datalist id={id}>
          {known.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </form>
    </div>
  );
}
