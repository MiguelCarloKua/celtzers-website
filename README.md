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
| `DIGESTS_PER_VISITOR` | Optional. How many digests one visitor can make every 10 minutes. The default is 12. |
| `DIGESTS_PER_HOUR` | Optional. How many everyone together can make in an hour. The default is 120. |

Everyone who can open the site uses your key, so set a spending limit in Google before you put it online. Lawlite also limits each visitor and the whole site (see `.env.example`), but it counts in memory, so a host that runs several copies counts in each one.

## What it does

- **Checks every line.** The AI names the paragraphs behind each line. Lawlite compares the words, finds a closer paragraph if they do not agree, and says so when nothing fits.
- **Does not guess sections silently.** If a decision has no clear headings, it marks its best guess and asks you to confirm it.
- **Shows real progress.** Each step ticks when the server has finished it, and you can read each part as it arrives.
- **Writes as much as you want.** A digest can be full or short, and can also have the doctrine, each side's arguments and the separate opinions. Every one of those lines is checked the same way.
- **Shows the full decision** beside the digest, with the matching paragraph marked, the lines you still have to check, notes, highlights, and keys for all of it.
- **Lists the cases and laws cited.** It finds them by how they are written, without AI. A link shows up only when you have a digest of that case, or when the decision itself links to it.
- **Keeps your digests** in your browser, in subjects you name, with tags and favorites. You can make up to ten at once.
- **Makes a reviewer** out of several digests, with a list of cases in front.
- **Prints and exports** to Word or PDF, on one page if you like, with your name, paper size and citation format.
- **Helps you study** with cards, a quiz and recitation practice, all made from your own digests without AI.
- **Works without a connection** for everything you saved.

A digest can be wrong, and so can a card or reviewer made from it.

## Where your things are kept

There are no accounts and no database. Digests, notes, subjects, reviewers and study progress are in IndexedDB in your browser. If the browser does not allow that, Lawlite uses localStorage, and if that is blocked too, it says that nothing will be kept. Digests saved by the first version of the site move over by themselves, and the old copy is removed only after the new one reads back the same.

Clearing site data removes everything, so use **Back up everything** in Settings. A backup, or a digest someone sent you, is a plain JSON file. Lawlite copies only the fields it knows, limits their size, and shows them as text.

**Your own Gemini key** is optional. It stays in localStorage, goes to `/api/digest` in a header only when you make a digest, is used for that one request, and is never logged, stored on the server or put in a backup. Anyone who can use your browser can read it.

## When a study card comes back

| You answered | What happens |
|---|---|
| I knew it | It moves up one step. The steps are 1, 3, 7, 14, 30 and 60 days. |
| Partly | It stays on its step and comes back tomorrow. |
| I missed it | It goes back to the start, and comes back later in the same sitting. |

A wrong answer in a quiz brings its card back the same day. A right one changes nothing, because picking from a list is easier than remembering. The code is in `src/lib/study.ts`.

## How it is built

- `src/lib/lawphil.ts` reads a Lawphil page: names, date, division, justice, paragraphs and sections
- `src/lib/gemini.ts` holds the prompts and the call to Gemini
- `src/lib/sources.ts` checks lines against paragraphs, and works out ROUGE scores
- `src/lib/pipeline.ts` runs the steps and streams them to the page
- `src/lib/limit.ts` limits how many digests can be made
- `src/lib/cites.ts` finds the cases and laws cited
- `src/lib/storage.ts` and `store.ts` keep the reader's things in the browser, and `check.ts` checks everything that comes from a file
- `src/lib/settings.ts` and `prefs.ts` hold the settings
- `src/lib/paper.ts` lays out a digest once for print, Word and copying
- `src/lib/study.ts` makes the cards, quiz, recitation and schedule
- `src/app/api/` has three routes: `digest` makes one, `decision` opens a page without AI, and `limit` says how many digests are left
- `public/sw.js` opens saved digests without a connection. It never keeps anything from `/api`
- `src/components/` holds the screens, and `art/` the drawn people

Next.js, React, TypeScript and Tailwind CSS. Run the tests with `npm test`.

The original Python version, with BERTScore, is in `python/`. The website no longer uses it.

---

## Credits

Developed by **Pierre Genric Cabinbin**, **Jordan Chester Chong**, **Miguel Carlo Kua**, and **Rommel Kendrick Salen**.

---

## License

For educational use. Not affiliated with Lawphil or the Arellano University School of Law.
