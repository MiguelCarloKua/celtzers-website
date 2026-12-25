"use client";
import { digestFile } from "./check.ts";
import { getSettings } from "./prefs.ts";
import { getData } from "./store.ts";
import type { Digest } from "./types.ts";

export function download(name: string, body: Blob | string) {
  const blob = typeof body === "string" ? new Blob([body], { type: "application/json" }) : body;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export const fileName = (s: string) => s.replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80) || "digest";
export const today = () => new Date().toLocaleDateString("en-CA"); // 2026-01-31, by the reader's own clock

export const downloadDigestFile = (d: Digest, withNotes: boolean) => download(`${fileName(d.meta.number)}.lawlite.json`, digestFile(d, withNotes));

/** Everything the reader has here, except their AI key. */
export function downloadBackup() {
  const { digests, folders, reviewers, study } = getData();
  download(`Lawlite_backup_${today()}.lawlite.json`, JSON.stringify({ lawlite: "backup", version: 1, madeAt: new Date().toISOString(), digests, folders, reviewers, study, settings: getSettings() }));
}
