"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { lawphilUrl } from "@/lib/link";
import type { Direction } from "@/lib/types";

export default function LinkForm() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [tried, setTried] = useState(false);
  const [direction, setDirection] = useState<Direction>("forward");
  const good = lawphilUrl(url);
  const bad = tried && !good;
  const hint = bad
    ? url.trim()
      ? "That is not a Lawphil case page. The link should start with https://lawphil.net/"
      : "Paste a link first. It should start with https://lawphil.net/"
    : good
      ? "That looks like a Lawphil page."
      : "Open a decision on lawphil.net and copy its address.";

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (good) router.push(`/new?${new URLSearchParams({ url: good, read: direction })}`);
        else input.current?.focus();
      }}
    >
      <label htmlFor="link" className="mb-2 block font-semibold">
        Lawphil link
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          ref={input}
          id="link"
          type="url"
          autoComplete="off"
          placeholder="https://lawphil.net/judjuris/…"
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            setTried(false);
          }}
          aria-invalid={bad}
          aria-describedby="link-hint"
          className="h-[58px] w-full min-w-0 rounded-md bg-white px-4.5 text-lg text-ink sm:flex-1"
        />
        <button className="btn btn-light min-h-[58px] px-7 text-lg">Make the digest</button>
      </div>
      <p id="link-hint" role="status" className="mt-2.5 min-h-[26px] text-base text-pale">
        {hint}
      </p>
      <fieldset className="mt-3.5 flex flex-wrap items-center gap-x-7">
        <legend className="float-left mr-7 font-semibold leading-[44px]">Read the case</legend>
        {(
          [
            ["forward", "Top to bottom"],
            ["backward", "Bottom to top"],
          ] as const
        ).map(([value, name]) => (
          <label key={value} className="flex min-h-11 items-center gap-2.5">
            <input type="radio" name="read" checked={direction === value} onChange={() => setDirection(value)} className="size-5 accent-[#8f7ae0]" />
            {name}
          </label>
        ))}
      </fieldset>
    </form>
  );
}
