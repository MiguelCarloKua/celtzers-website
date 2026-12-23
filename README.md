# Lawlite: CeLTZer's Case Digest Generator Tool

Paste a Philippine Supreme Court case from **Lawphil**. Lawlite writes a digest with the issue and the ruling first, and shows you the paragraph of the decision behind each line.

> **Disclaimer:** Lawlite is for supplementary academic use only. Do not rely on it as the sole basis for understanding or interpreting court cases. Outputs may contain inaccuracies. Always verify with the original case file.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer and a [Gemini API key](https://aistudio.google.com/apikey).

```bash
npm install
cp .env.example .env   # then put your key in .env
npm run dev
```

Open http://localhost:3000.

| Setting | What it does |
|---|---|
| `GEMINI_API_KEY` | Your key. Keep it out of Git. |
| `GEMINI_MODEL` | Optional. The default is `gemini-3.5-flash-lite`. |

Everyone who can open the site uses your key, so set a spending limit in Google before you put it online. Lawlite also limits each visitor and the whole site (see `.env.example`), but it counts in memory, so a host that runs several copies counts in each one.

## What it does

- **Checks every line.** The AI names the paragraphs behind each line. Lawlite compares the words, finds a closer paragraph if they do not agree, and says so when nothing fits.
- **Does not guess sections silently.** If a decision has no clear headings, it marks its best guess and asks you to confirm it.
- **Shows real progress.** Each step ticks when the server has finished it, and you can read each part as it arrives.
- **Keeps your digests.** They are saved in your browser, with your edits, and open right away.
- **Exports** to Word, or copies one section.

## How it is built

- `src/lib/lawphil.ts` reads a Lawphil page: names, date, division, justice, paragraphs and sections
- `src/lib/gemini.ts` holds the prompts and the call to Gemini
- `src/lib/sources.ts` checks lines against paragraphs, and works out ROUGE scores
- `src/lib/pipeline.ts` runs the steps and streams them to the page
- `src/lib/limit.ts` limits how many digests can be made
- `src/components/` holds the screens, and `art/` the drawn people

Next.js, React, TypeScript and Tailwind CSS. Run the tests with `npm test`.

The original Python version, with BERTScore, is in `python/`. The website no longer uses it.

---

## Credits

Developed by **Pierre Genric Cabinbin**, **Jordan Chester Chong**, **Miguel Carlo Kua**, and **Rommel Kendrick Salen**.

---

## License

For educational use. Not affiliated with Lawphil or the Arellano University School of Law.
