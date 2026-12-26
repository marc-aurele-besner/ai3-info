import { siteName } from "@/constants/metadata";
import { getPage, pages } from "@/constants/pages";
import { ImageResponse } from "next/og";

// One share image per page in pages.ts, drawn at build time.
export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () =>
  pages.map(({ path }) => ({ path: path.slice(1).split("/") }));

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const page = getPage(`/${(await params).path.join("/")}`);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        color: "#c4d2fa",
        background: "linear-gradient(135deg, #000000 55%, #142039 100%)",
      }}
    >
      <div style={{ display: "flex", fontSize: 34 }}>{siteName}</div>
      <div
        style={{
          display: "flex",
          fontSize: 76,
          lineHeight: 1.1,
          letterSpacing: -2,
          maxWidth: 980,
        }}
      >
        {page.heading}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 28,
          color: "#9caed3",
        }}
      >
        <span>Autonomys Network explorer</span>
        <span>ai3.info</span>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
