import { url } from "@/constants/metadata";
import type { Article, Block } from "./types";

const absolute = (text: string) => text.replaceAll("](/", `](${url}/`);

function blockToMarkdown(block: Block): string {
  if (typeof block === "string") return block;
  if ("list" in block) return block.list.map((item) => `- ${item}`).join("\n");
  if ("steps" in block)
    return block.steps.map((item, index) => `${index + 1}. ${item}`).join("\n");
  const row = (cells: string[]) => `| ${cells.join(" | ")} |`;
  const { caption, head, rows } = block.table;
  return [
    `${caption}:`,
    "",
    row(head),
    row(head.map(() => "---")),
    ...rows.map(row),
  ].join("\n");
}

export function articleToMarkdown(heading: string, article: Article): string {
  return absolute(
    [
      `## ${heading}`,
      article.answer,
      ...article.sections.flatMap((section) => [
        `### ${section.heading}`,
        ...section.body.map(blockToMarkdown),
      ]),
      `Sources: ${article.sources
        .map(({ label, url: link }) => `[${label}](${link})`)
        .join(", ")}`,
    ].join("\n\n"),
  );
}
