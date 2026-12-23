import { ContentPage } from "@/components/ContentPage";
import { Blocks } from "@/components/RichText";
import { pageMetadata } from "@/constants/metadata";
import { guidePages } from "@/constants/pages";
import { guides } from "@/content/guides";
import { getMainnetReading } from "@/utils/reading";
import type { Metadata } from "next";

// Guides quote the latest stored reading, so refresh them now and then.
export const revalidate = 3600;
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () =>
  guidePages.map(({ path }) => ({ slug: path.replace("/learn/", "") }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return pageMetadata(`/learn/${(await params).slug}`);
}

export default async function GuidePage({ params }: Props) {
  const path = `/learn/${(await params).slug}`;
  const article = guides[path](await getMainnetReading());
  return (
    <ContentPage path={path} answer={article.answer} sources={article.sources}>
      <nav aria-label="On this page" className="toc">
        <ul>
          {article.sections.map(({ id, heading }) => (
            <li key={id}>
              <a href={`#${id}`}>{heading}</a>
            </li>
          ))}
        </ul>
      </nav>
      {article.sections.map(({ id, heading, body }) => (
        <section key={id} aria-labelledby={id}>
          <h2 id={id}>{heading}</h2>
          <Blocks blocks={body} />
        </section>
      ))}
    </ContentPage>
  );
}
