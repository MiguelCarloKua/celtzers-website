"use client";
import Link from "next/link";
import { useEffect } from "react";
import { applyLook, getSettings } from "@/lib/prefs";
import { saveAgain, useData } from "@/lib/store";
import { hush, useToast } from "@/lib/toast";
import { AlertIcon, CloseIcon } from "./icons";

const TROUBLE = {
  slow: ["Your browser is taking too long to open your saved digests.", "They are not lost. Reload the page to see them."],
  full: ["Your browser is out of space, so your last change is not saved.", "Remove some digests, or download a backup before you close this page."],
  failed: ["Your browser would not save your last change.", "Try again, or download a backup before you close this page."],
  visit: ["This browser does not let Lawlite keep anything.", "Your digests last until you close this page. Download the ones you want to keep."],
};

/** Says so whenever the browser is not keeping what the reader does. */
export default function Notices() {
  const { trouble } = useData();
  const toast = useToast();

  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const follow = () => applyLook(getSettings());
    media.addEventListener("change", follow);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
    return () => media.removeEventListener("change", follow);
  }, []);

  return (
    <>
      <div role="alert" className="print:hidden">
        {trouble && (
          <div className="border-b border-line bg-tint">
            <div className="wrap flex flex-wrap items-center gap-x-5 gap-y-2 py-3">
              <span className="text-bad"><AlertIcon /></span>
              <p className="min-w-0 flex-1 basis-72">
                <strong>{TROUBLE[trouble][0]}</strong> {TROUBLE[trouble][1]}
              </p>
              {(trouble === "full" || trouble === "failed") && (
                <button type="button" className="btn" onClick={saveAgain}>
                  Save again
                </button>
              )}
              {trouble === "slow" ? (
                <button type="button" className="btn btn-main" onClick={() => location.reload()}>
                  Reload
                </button>
              ) : (
                <Link href="/settings#data" className="btn btn-main">
                  Back up
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
      <div role="status" aria-live="polite" className="print:hidden">
        {toast && (
          <div className="fixed inset-x-4 bottom-5 z-30 mx-auto flex w-fit max-w-[calc(100vw-2rem)] items-center gap-3 rounded-lg bg-[#1f1838] py-2 pl-5 pr-2 text-base text-white shadow-lg dark:bg-[#ece8f8] dark:text-[#1f1838]">
            <p className="py-1.5">{toast.text}</p>
            {toast.undo && (
              <button
                type="button"
                className="min-h-11 rounded-md px-3 font-bold underline underline-offset-4"
                onClick={() => {
                  toast.undo!();
                  hush();
                }}
              >
                Undo
              </button>
            )}
            <button type="button" aria-label="Close this message" className="flex size-11 flex-none items-center justify-center rounded-md" onClick={hush}>
              <CloseIcon />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
