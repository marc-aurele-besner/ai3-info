import { ContentPage } from "@/components/ContentPage";
import { RichText } from "@/components/RichText";
import { pageMetadata, url } from "@/constants/metadata";
import { glossary, glossarySources } from "@/content/glossary";

export const metadata = pageMetadata("/glossary");

const plainText = (text: string) =>
  text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

export default function GlossaryPage() {
  return (
    <ContentPage
      path="/glossary"
      answer={`${glossary.length} terms you will meet when you farm on Autonomys or read its network stats, in plain language.`}
      sources={glossarySources}
      jsonLd={[
        {
          "@type": "DefinedTermSet",
          "@id": `${url}/glossary#terms`,
          name: "Autonomys glossary",
          hasDefinedTerm: glossary.map(({ id, term, definition }) => ({
            "@type": "DefinedTerm",
            "@id": `${url}/glossary#${id}`,
            name: term,
            description: plainText(definition),
          })),
        },
      ]}
    >
      <dl className="glossary">
        {glossary.map(({ id, term, definition }) => (
          <div key={id} id={id}>
            <dt>
              <a href={`#${id}`}>{term}</a>
            </dt>
            <dd>
              <RichText text={definition} />
            </dd>
          </div>
        ))}
      </dl>
    </ContentPage>
  );
}
