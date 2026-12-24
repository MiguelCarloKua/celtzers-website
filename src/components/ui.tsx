"use client";
import { useEffect, useId, useRef } from "react";
import { MoreIcon } from "./icons";

/** One choice out of a few. `note` explains a choice when its name is not enough. */
export function Choice<T extends string | number>(props: { name: string; hint?: string; value: T; options: readonly (readonly [T, string, string?])[]; onChange: (v: T) => void; light?: boolean }) {
  const id = useId();
  return (
    <fieldset aria-describedby={props.hint ? `${id}-hint` : undefined}>
      <legend className="font-semibold">{props.name}</legend>
      {props.hint && (
        <p id={`${id}-hint`} className="max-w-[60ch] text-base text-muted">
          {props.hint}
        </p>
      )}
      <div className={`mt-1 flex ${props.options.some((o) => o[2]) ? "flex-col" : "flex-wrap"} gap-x-7`}>
        {props.options.map(([value, name, note]) => (
          <label key={value} className="flex min-h-11 items-start gap-2.5 py-2">
            <input type="radio" name={id} checked={props.value === value} onChange={() => props.onChange(value)} className="mt-[3px]" />
            <span>
              {name}
              {note && <span className="block max-w-[56ch] text-base text-muted">{note}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Check({ name, note, on, onChange }: { name: string; note?: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-2.5 py-2">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="mt-[3px]" />
      <span>
        {name}
        {note && <span className="block max-w-[56ch] text-base text-muted">{note}</span>}
      </span>
    </label>
  );
}

export function Text({ name, hint, value, onChange, max = 80, ...rest }: { name: string; hint?: string; value: string; onChange: (v: string) => void; max?: number; placeholder?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {name}
      </label>
      <input id={id} className="field h-12" value={value} maxLength={max} aria-describedby={hint ? `${id}-hint` : undefined} onChange={(e) => onChange(e.target.value)} {...rest} />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-base text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

/** A button that opens a short list of actions. */
export function Menu({ name, label, className = "btn", icon, align = "right", children }: { name: React.ReactNode; label?: string; className?: string; icon?: React.ReactNode; align?: "left" | "right"; children: React.ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const el = box.current!;
    const close = (e: Event) => {
      if (!el.open || (e.type === "pointerdown" && el.contains(e.target as Node))) return;
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        el.querySelector("summary")?.focus();
      }
      el.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  return (
    <details ref={box} className="group/menu relative">
      <summary className={`${className} list-none [&::-webkit-details-marker]:hidden`} aria-label={label}>
        {icon}
        {name}
        <MoreIcon />
      </summary>
      <div
        className={`absolute top-full z-20 mt-1.5 flex w-max min-w-52 max-w-[min(22rem,calc(100vw-2.5rem))] flex-col rounded-lg border border-line bg-paper p-1.5 text-left text-ink shadow-xl ${align === "right" ? "right-0" : "left-0"}`}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("button, a")) box.current!.open = false;
        }}
      >
        {children}
      </div>
    </details>
  );
}
export const ITEM = "flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 py-1.5 text-left text-base font-medium hover:bg-tint disabled:text-muted";

/** A question that needs an answer. The browser's own dialog keeps the keyboard inside it. */
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const el = box.current!;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog
      ref={box}
      aria-labelledby={id}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === box.current) onClose();
      }}
      className="w-[min(34rem,calc(100vw-2rem))] rounded-xl border border-line bg-paper p-0 text-ink"
    >
      {open && (
        <div className="max-h-[85dvh] overflow-auto p-6">
          <h2 id={id} className="mb-3 font-serif text-2xl leading-snug">
            {title}
          </h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
