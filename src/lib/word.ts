import type { Digest, PartKey } from "./types";
import { PART_NAMES, PART_ORDER } from "./types";
import { caseName, courtLine } from "./format";

/** Builds the Word file in the browser, with the reader's edits in it. */
export async function wordFile(d: Digest): Promise<Blob> {
  const { AlignmentType, Document, HeadingLevel, Packer, Paragraph, TextRun } = await import("docx");
  const para = (text: string) => new Paragraph({ children: [new TextRun(text)], spacing: { after: 140 } });
  const section = (key: PartKey) => {
    const lines = d.parts[key];
    if (!lines.length) return [];
    let date = "";
    return [
      new Paragraph({ text: PART_NAMES[key], heading: HeadingLevel.HEADING_1, spacing: { before: 320, after: 120 } }),
      ...lines.flatMap((l) => {
        const head = key === "history" && l.date && l.date !== date;
        date = l.date ?? date;
        return [...(head ? [new Paragraph({ text: date, heading: HeadingLevel.HEADING_2, spacing: { before: 160, after: 60 } })] : []), para(l.text)];
      }),
    ];
  };
  const doc = new Document({
    title: caseName(d.meta),
    creator: "Lawlite",
    styles: {
      default: {
        document: { run: { font: "Georgia", size: 23 } },
        title: { run: { font: "Georgia", size: 36, color: "31255E" } },
        heading1: { run: { font: "Georgia", size: 27, bold: true, color: "523F9E" } },
        heading2: { run: { font: "Georgia", size: 23, bold: true, color: "31255E" } },
      },
    },
    sections: [
      {
        children: [
          new Paragraph({ text: caseName(d.meta), heading: HeadingLevel.TITLE, alignment: AlignmentType.LEFT, spacing: { after: 160 } }),
          para([d.meta.number, d.meta.date].filter(Boolean).join(", ")),
          para(courtLine(d.meta)),
          ...PART_ORDER.flatMap(section),
          para(""),
          new Paragraph({ children: [new TextRun({ text: `Made with Lawlite from ${d.url}. For study only. Check it against the decision.`, italics: true, size: 19, color: "5B5374" })] }),
        ],
      },
    ],
  });
  return Packer.toBlob(doc);
}

export async function downloadWord(d: Digest) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(await wordFile(d));
  link.download = `${d.meta.number.replace(/[^\w.-]+/g, "_")}_digest.docx`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
