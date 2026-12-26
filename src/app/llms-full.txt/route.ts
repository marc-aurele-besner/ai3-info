import { url } from "@/constants/metadata";
import { guidePages } from "@/constants/pages";
import { glossary } from "@/content/glossary";
import { guides } from "@/content/guides";
import { articleToMarkdown } from "@/content/markdown";
import { getMainnetReading } from "@/utils/reading";

export const revalidate = 3600;

/** The guides and glossary as one Markdown file, from the same source as HTML. */
export async function GET() {
  const reading = await getMainnetReading();
  const articles = guidePages.map(
    ({ path, heading, updated }) =>
      `${articleToMarkdown(heading, guides[path](reading))}\n\nPage: ${url}${path} (updated ${updated})`,
  );
  const terms = glossary.map(
    ({ term, definition }) =>
      `- **${term}**: ${definition.replaceAll("](/", `](${url}/`)}`,
  );
  const body = [
    "# AI3 Info: guides to the Autonomys Network",
    ...articles,
    "## Glossary",
    terms.join("\n"),
  ].join("\n\n");
  return new Response(`${body}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
