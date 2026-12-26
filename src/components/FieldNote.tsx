import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";
import type { FieldNote as Note } from "@/constants/faq";

/** A question that opens in place, with a link to the full guide. */
export function FieldNote({ note, group }: { note: Note; group: string }) {
  return (
    <details className="field-note" name={group}>
      <summary>{note.question}</summary>
      <p>{note.answer}</p>
      <Link href={note.link.href} className="text-link">
        {note.link.label} <FiArrowRight aria-hidden="true" />
      </Link>
    </details>
  );
}
