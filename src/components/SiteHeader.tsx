import Image from "next/image";
import Link from "next/link";
import { FiArrowUpRight } from "react-icons/fi";

const links = [
  { href: "/networks", label: "Networks" },
  { href: "/history", label: "History" },
  { href: "/calculator", label: "Calculator" },
  { href: "/learn", label: "Learn" },
];

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/space/mainnet" className="wordmark" aria-label="AI3 Info home">
        <Image src="/images/ai3-info.svg" alt="" width={42} height={42} />
        <span>AI3 Info</span>
      </Link>
      <nav className="header-nav" aria-label="Main">
        {links.map(({ href, label }) => (
          <Link key={href} href={href}>
            {label}
          </Link>
        ))}
      </nav>
      <a
        className="text-link"
        href="https://autonomys.xyz"
        target="_blank"
        rel="noreferrer"
      >
        Meet Autonomys <FiArrowUpRight />
      </a>
    </header>
  );
}
