import { Footer } from "@/components/Footer";
import { JsonLd } from "@/components/JsonLd";
import { RichText } from "@/components/RichText";
import { SiteHeader } from "@/components/SiteHeader";
import { author, pageJsonLd } from "@/constants/metadata";
import { getPage } from "@/constants/pages";
import type { Source } from "@/content/types";
import { formatDate } from "@/utils/reading";
import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  path: string;
  /** Direct answer or summary shown under the heading. */
  answer: string;
  children: ReactNode;
  sources?: Source[];
  /** Extra JSON-LD nodes describing content visible on this page. */
  jsonLd?: Record<string, unknown>[];
};

/** Shared frame for every page that is not a 3D network page. */
export function ContentPage({
  path,
  answer,
  children,
  sources,
  jsonLd = [],
}: Props) {
  const page = getPage(path);
  const parent = path.startsWith("/learn/") ? getPage("/learn") : null;
  return (
    <div className="observatory">
      <JsonLd data={pageJsonLd(page, jsonLd)} />
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <SiteHeader />
      <main id="content" className="content-page">
        <nav aria-label="Breadcrumb" className="breadcrumb">
          <ol>
            <li>
              <Link href="/space/mainnet">AI3 Info</Link>
            </li>
            {parent && (
              <li>
                <Link href={parent.path}>{parent.label}</Link>
              </li>
            )}
            <li aria-current="page">{page.label}</li>
          </ol>
        </nav>
        <h1>{page.heading}</h1>
        <p className="lede">
          <RichText text={answer} />
        </p>
        <p className="byline">
          By{" "}
          <a href={author.url} target="_blank" rel="author noopener">
            {author.name}
          </a>{" "}
          · Updated{" "}
          <time dateTime={page.updated}>{formatDate(page.updated)}</time>
        </p>
        {children}
        {sources && (
          <section aria-labelledby="sources">
            <h2 id="sources">Sources</h2>
            <ul>
              {sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer">
                    {source.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        <PageCards heading="Keep reading" paths={page.related} />
      </main>
      <Footer />
    </div>
  );
}

export function PageCards({
  heading,
  paths,
}: {
  heading: string;
  paths: string[];
}) {
  return (
    <section>
      <h2>{heading}</h2>
      <ul className="page-cards">
        {paths.map(getPage).map((page) => (
          <li key={page.path}>
            <Link href={page.path}>{page.heading}</Link>
            <p>{page.description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
