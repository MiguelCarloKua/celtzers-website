import { caseName, courtLine } from "./format.ts";
import { type Block, digestBlocks, type PaperOptions, WARNING } from "./paper.ts";
import type { Settings } from "./settings.ts";
import { type Digest, PART_ORDER, type Reviewer } from "./types.ts";

/** Page sizes in twentieths of a point, as Word wants them. "Folio" is what is sold as long bond paper. */
const PAPER: Record<Settings["paper"], { width: number; height: number }> = {
  a4: { width: 11906, height: 16838 },
  letter: { width: 12240, height: 15840 },
  folio: { width: 12240, height: 18720 },
};
const MARKER = { yellow: "FDEEA6", coral: "FFD6CB", green: "CDEED7" } as Record<string, string>;

export const paperOptions = (s: Settings, parts = PART_ORDER): PaperOptions => ({ parts, sourceNumbers: s.sourceNumbers, notes: s.notes, cites: s.cites, cite: s.cite });
export const byline = (s: Settings) => [s.student, s.section, s.professor && `For ${s.professor}`].filter(Boolean);

/** Builds the Word file in the browser, with the reader's edits in it. More than one digest makes a reviewer with a list of cases. */
export async function wordFile(digests: Digest[], s: Settings, reviewer?: Pick<Reviewer, "name" | "parts">): Promise<Blob> {
  const { AlignmentType, Bookmark, Document, Footer, HeadingLevel, InternalHyperlink, Packer, PageNumber, Paragraph, TextRun } = await import("docx");
  const options = paperOptions(s, reviewer?.parts);
  const mark = (i: number) => `case_${i + 1}`;

  const build = (b: Block, n: number, first: boolean) => {
    const para = (extra: object, ...children: InstanceType<typeof TextRun>[]) => new Paragraph({ children, spacing: { after: 140 }, ...extra });
    switch (b.is) {
      case "case":
        return new Paragraph({
          heading: reviewer ? HeadingLevel.HEADING_1 : HeadingLevel.TITLE,
          alignment: AlignmentType.LEFT,
          pageBreakBefore: !!reviewer && first,
          spacing: { after: 160 },
          children: reviewer ? [new Bookmark({ id: mark(n), children: [new TextRun(b.text)] })] : [new TextRun(b.text)],
        });
      case "part":
        return new Paragraph({ text: b.text, heading: reviewer ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_1, keepNext: true, spacing: { before: 320, after: 120 } });
      case "date":
        return new Paragraph({ text: b.text, heading: reviewer ? HeadingLevel.HEADING_3 : HeadingLevel.HEADING_2, keepNext: true, spacing: { before: 160, after: 60 } });
      case "note":
        return para({ indent: { left: 360 } }, new TextRun({ text: `Note: ${b.text}`, italics: true, color: "5B5374" }));
      case "cite":
        return para({ spacing: { before: 320, after: 140 } }, new TextRun({ text: b.title, italics: true }), new TextRun(b.text));
      default: {
        const fill = b.highlight && MARKER[b.highlight];
        return para(
          {},
          new TextRun({ text: b.text, ...(fill && { shading: { type: "clear", fill, color: "auto" } }) }),
          ...(b.source ? [new TextRun({ text: ` (${b.source})`, color: "5B5374", size: 19 })] : [])
        );
      }
    }
  };

  const by = byline(s).map((text) => new Paragraph({ children: [new TextRun({ text, color: "5B5374" })], spacing: { after: 40 } }));
  const small = (text: string) => new Paragraph({ spacing: { before: 240 }, children: [new TextRun({ text, italics: true, size: 19, color: "5B5374" })] });
  const front = reviewer
    ? [
        new Paragraph({ text: reviewer.name, heading: HeadingLevel.TITLE, spacing: { after: 160 } }),
        ...by,
        new Paragraph({ text: "Cases", heading: HeadingLevel.HEADING_2, spacing: { before: 320, after: 120 } }),
        ...digests.map(
          (d, i) =>
            new Paragraph({
              spacing: { after: 100 },
              children: [new InternalHyperlink({ anchor: mark(i), children: [new TextRun({ text: `${i + 1}. ${caseName(d.meta)}`, color: "523F9E" })] }), new TextRun({ text: `  ${d.meta.number}`, color: "5B5374" })],
            })
        ),
        small(WARNING),
      ]
    : by.length
      ? [...by, new Paragraph({ text: "" })]
      : [];

  const doc = new Document({
    title: reviewer?.name ?? caseName(digests[0].meta),
    creator: s.student || "Lawlite",
    description: digests.length === 1 ? courtLine(digests[0].meta) : `${digests.length} case digests`,
    styles: {
      default: {
        document: { run: { font: "Georgia", size: 23 } },
        title: { run: { font: "Georgia", size: 36, color: "31255E" } },
        heading1: { run: { font: "Georgia", size: 27, bold: true, color: "523F9E" } },
        heading2: { run: { font: "Georgia", size: 23, bold: true, color: "31255E" } },
        heading3: { run: { font: "Georgia", size: 23, italics: true, color: "31255E" } },
      },
    },
    sections: [
      {
        properties: { page: { size: PAPER[s.paper], margin: { top: 1300, bottom: 1300, left: 1300, right: 1300 } } },
        footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 19, color: "5B5374" })] })] }) },
        children: [
          ...front,
          ...digests.flatMap((d, n) => digestBlocks(d, options).map((b, i) => build(b, n, i === 0))),
          ...(reviewer ? [] : [small(`${WARNING} ${digests[0].url}`)]),
        ],
      },
    ],
  });
  return Packer.toBlob(doc);
}

export async function downloadWord(d: Digest, s: Settings) {
  const { download, fileName } = await import("./files.ts");
  download(`${fileName(d.meta.number)}_digest.docx`, await wordFile([d], s));
}
