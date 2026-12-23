// Page copy as data, so the HTML pages and /llms-full.txt render the same text.
// Strings support inline [links](/path), **bold** and `code`.
export type Block =
  | string
  | { list: string[] }
  | { steps: string[] }
  | { table: { caption: string; head: string[]; rows: string[][] } };

export type Section = { id: string; heading: string; body: Block[] };

export type Source = { label: string; url: string };

export type Article = {
  /** Answers the page's main question in two or three sentences. */
  answer: string;
  sections: Section[];
  sources: Source[];
};
