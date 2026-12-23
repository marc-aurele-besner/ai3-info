import Link from "next/link";
import type { ReactNode } from "react";
import type { Block } from "@/content/types";

const token = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g;

/** Renders inline [links](/path), **bold** and `code` from content strings. */
export function RichText({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  let end = 0;
  for (const match of text.matchAll(token)) {
    const [whole, label, href, bold, code] = match;
    nodes.push(text.slice(end, match.index));
    end = match.index + whole.length;
    if (bold) nodes.push(<strong key={end}>{bold}</strong>);
    else if (code) nodes.push(<code key={end}>{code}</code>);
    else if (href.startsWith("/"))
      nodes.push(
        <Link key={end} href={href}>
          {label}
        </Link>,
      );
    else
      nodes.push(
        <a key={end} href={href} target="_blank" rel="noopener noreferrer">
          {label}
        </a>,
      );
  }
  nodes.push(text.slice(end));
  return <>{nodes}</>;
}

export function DataTable({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: string[];
  rows: string[][];
}) {
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label={caption}>
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {head.map((cell, index) =>
              cell ? (
                <th key={index} scope="col">
                  {cell}
                </th>
              ) : (
                <td key={index} />
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, index) =>
                index === 0 ? (
                  <th key={index} scope="row">
                    <RichText text={cell} />
                  </th>
                ) : (
                  <td key={index}>
                    <RichText text={cell} />
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return blocks.map((block, index) => {
    if (typeof block === "string")
      return (
        <p key={index}>
          <RichText text={block} />
        </p>
      );
    if ("table" in block) return <DataTable key={index} {...block.table} />;
    const items = "list" in block ? block.list : block.steps;
    const List = "list" in block ? "ul" : "ol";
    return (
      <List key={index}>
        {items.map((item) => (
          <li key={item}>
            <RichText text={item} />
          </li>
        ))}
      </List>
    );
  });
}
