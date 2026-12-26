"use client";

import { Footer } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";
import { StatusScene } from "@/components/StatusScene";
import Link from "next/link";
import { useEffect } from "react";
import { FiArrowRight, FiRefreshCw } from "react-icons/fi";

interface ErrorPageProps {
  error: Error;
  reset: () => void;
}

export default function Error({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error("Error:", error);
  }, [error]);

  return (
    <div className="observatory home">
      <SiteHeader />
      <main className="status-page">
        <StatusScene scene="broken" />
        <div className="status-text">
        <h1>Something went wrong</h1>
        <p>{error.message || "An unexpected error occurred"}</p>
        <div className="status-actions">
          <button className="button-primary" onClick={reset}>
            <FiRefreshCw aria-hidden="true" /> Try again
          </button>
          <Link href="/space/mainnet" className="text-link">
            Go back home <FiArrowRight aria-hidden="true" />
          </Link>
        </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
