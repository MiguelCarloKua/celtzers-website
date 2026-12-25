export type Change = { is: "same" | "gone" | "added"; text: string };

/** What was taken out of `before` and put into `after`, word by word. */
export function compare(before: string, after: string): Change[] {
  const a = before.split(/(\s+)/).filter(Boolean);
  const b = after.split(/(\s+)/).filter(Boolean);
  const out: Change[] = [];
  const put = (is: Change["is"], text: string) => {
    const last = out.at(-1);
    if (last?.is === is) last.text += text;
    else out.push({ is, text });
  };
  if (a.length * b.length > 4_000_000) {
    put("gone", before);
    put("added", after);
    return out;
  }
  // The longest run of words both have, worked out from the end so it can be read from the start.
  const w = b.length + 1;
  const best = new Uint16Array((a.length + 1) * w);
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) best[i * w + j] = a[i] === b[j] ? best[(i + 1) * w + j + 1] + 1 : Math.max(best[(i + 1) * w + j], best[i * w + j + 1]);
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) put("same", (j++, a[i++]));
    else if (i < a.length && (j >= b.length || best[(i + 1) * w + j] >= best[i * w + j + 1])) put("gone", a[i++]);
    else put("added", b[j++]);
  }
  return out;
}
