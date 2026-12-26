import { guidePages, pages } from "@/constants/pages";
import Link from "next/link";
import { FC } from "react";
import { FaGithub, FaHeart, FaLinkedin } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import { FiArrowUpRight } from "react-icons/fi";

// Static on purpose: this renders inside client components, and importing the
// network list from the SDK would add all of it to the browser bundle.
const groups = [
  {
    heading: "Explore",
    links: [
      { path: "/space/mainnet", label: "Autonomys Mainnet" },
      { path: "/space/chronos", label: "Autonomys Chronos Testnet" },
      ...pages.filter(({ path }) =>
        ["/networks", "/history", "/supply", "/staking"].includes(path),
      ),
    ],
  },
  {
    heading: "Tools",
    links: pages.filter(({ path }) =>
      ["/calculator", "/storage-cost", "/convert"].includes(path),
    ),
  },
  { heading: "Learn", links: guidePages },
  {
    heading: "Reference",
    links: pages.filter(({ path }) =>
      ["/learn", "/glossary", "/developers", "/about"].includes(path),
    ),
  },
];

export const Footer: FC = () => {
  return (
    <footer aria-label="Footer" role="contentinfo">
      <nav className="footer-nav" aria-label="All pages">
        {groups.map(({ heading, links }) => (
          <div key={heading}>
            <p>{heading}</p>
            <ul>
              {links.map(({ path, label }) => (
                <li key={path}>
                  <Link href={path} prefetch={false}>
                    {path === "/learn" ? "All guides" : label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="site-footer">
      <p className="footer-brand">AI3 Info</p>
      <a
        href="https://github.com/marc-aurele-besner/ai3-info"
        target="_blank"
        rel="noopener noreferrer"
        className="text-link"
        aria-label="Open project GitHub repository in a new tab"
      >
        <FaGithub aria-hidden="true" />
        GitHub repo
        <FiArrowUpRight aria-hidden="true" />
      </a>
      <p className="footer-credit">
        Made with <FaHeart className="footer-heart" aria-label="love" /> by
        Marc-Aurèle
      </p>
      <div className="footer-social" aria-label="Social links">
        <a
          href="https://github.com/marc-aurele-besner"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Visit Marc-Aurèle on GitHub"
        >
          <FaGithub size={16} aria-hidden="true" />
        </a>
        <a
          href="https://www.linkedin.com/in/marc-aurele-besner/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Visit Marc-Aurèle on LinkedIn"
        >
          <FaLinkedin size={16} aria-hidden="true" />
        </a>
        <a
          href="https://x.com/marcaureleb"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Visit Marc-Aurèle on X (Twitter)"
        >
          <FaXTwitter size={16} aria-hidden="true" />
        </a>
      </div>
      </div>
    </footer>
  );
};
