"use client";

import Link from "next/link";
import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";
import { FiArrowRight, FiArrowUpRight } from "react-icons/fi";
import { type FieldNote as Note, fieldNotes } from "@/constants/faq";
import { planCubes } from "@/scene/cubes";
import type { Week } from "@/scene/crown";
import { type ChapterId, chaptersFor } from "@/scene/descent";
import type { StageSettings } from "@/scene/stage";
import {
  changeLine,
  jarLine,
  markLine,
  milestoneLine,
  placeLine,
  planetLine,
  timesOver,
} from "@/scene/story";
import { useDescent } from "@/scene/useDescent";
import type { ApiData } from "@/utils/api";
import { usePrefersReducedMotion } from "@/utils/hooks";
import {
  contributionShare,
  formatBytes,
  formatOneIn,
  formatShare,
  SAMPLE_DATA,
  storageBytes,
} from "@/utils/storage";
import { useNetworkData } from "@/utils/useNetworkData";
import { BlockSparkline } from "./BlockSparkline";
import { ContributionInput } from "./ContributionInput";
import { FieldNote } from "./FieldNote";
import { Footer } from "./Footer";
import { HistoryChapter } from "./HistoryChapter";
import { ModelControls } from "./ModelControls";
import { NetworkBar } from "./NetworkBar";
import { SceneLoader } from "./SceneLoader";
import { SiteHeader } from "./SiteHeader";

type Props = {
  networkId: string;
  networks: { id: string; name: string; deprecated: boolean }[];
  /** Last stored reading, rendered on the server so crawlers see real numbers. */
  initialData?: ApiData | null;
  /** Weekly samples, for networks that have them. */
  weeks?: Week[];
};

const metrics = {
  space: "Space pledged",
  chain: "Chain size",
  blocks: "Block height",
} as const;

/** One stop of the descent. Its text stays pinned while the model moves. */
function Chapter({
  id,
  side,
  children,
}: {
  id: ChapterId;
  side: "left" | "right";
  children: ReactNode;
}) {
  return (
    <section className={`chapter ${side}`} id={id} data-chapter>
      <div className="chapter-pin">
        <div className="chapter-text">{children}</div>
      </div>
    </section>
  );
}

function Reading({ value, pending }: { value?: string; pending: boolean }) {
  if (value !== undefined) return value;
  if (!pending) return "—";
  return (
    <>
      <span className="skeleton skeleton-reading" />
      <span className="sr-only">Loading</span>
    </>
  );
}

export function Observatory({ networkId, networks, initialData, weeks }: Props) {
  const film = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [demo, setDemo] = useState(false);
  const {
    data: liveData,
    error,
    loading,
    history,
    refresh,
  } = useNetworkData(networkId, demo, initialData);
  const data = demo ? SAMPLE_DATA : liveData;
  const [model, setModel] = useState<
    Pick<
      StageSettings,
      "view" | "layout" | "metric" | "spread" | "playing" | "selected"
    >
  >({
    view: "station",
    layout: "globe",
    metric: "space",
    spread: 15,
    playing: true,
    selected: null,
  });
  const changeModel = useCallback(
    (change: Partial<typeof model>) =>
      setModel((current) => ({ ...current, ...change })),
    [],
  );
  const selectCell = useCallback(
    (selected: number | null) => changeModel({ selected }),
    [changeModel],
  );
  const count = model.view === "station" ? 64 : 125;
  const [capacity, setCapacity] = useState(10);
  const contribution = capacity * 1e12;

  const reading = useMemo<StageSettings["reading"]>(
    () =>
      data && {
        height: data.blockHeight,
        pledged: data.spacePledged,
        chain: data.blockchainSize,
        pledgedBytes: storageBytes(data.spacePledgedBytes, data.spacePledged),
        chainBytes: storageBytes(data.blockchainSizeBytes, data.blockchainSize),
      },
    [data],
  );
  const settings = useMemo<StageSettings>(
    () => ({ ...model, reducedMotion, contribution, reading }),
    [model, reducedMotion, contribution, reading],
  );
  const pledged = reading?.pledgedBytes ?? null;
  const chain = reading?.chainBytes ?? null;
  const network = useMemo(() => planCubes(pledged, chain), [pledged, chain]);
  const withYours = useMemo(
    () => planCubes(pledged, chain, contribution),
    [pledged, chain, contribution],
  );

  const [closeUp, setCloseUp] = useState(false);
  const leaveCloseUp = useCallback(() => setCloseUp(false), []);
  const chapters = useMemo(() => chaptersFor(!!weeks), [weeks]);
  const latestWeek = weeks?.[weeks.length - 1];
  const { chapter, stage, attach } = useDescent(film, {
    chapters,
    weeks: weeks?.length ?? 0,
    reducedMotion,
    findIn: closeUp ? withYours : null,
    onLeaveCloseUp: leaveCloseUp,
  });

  const share =
    pledged !== null && pledged > 0
      ? contributionShare(capacity, pledged)
      : null;
  const stale =
    !demo &&
    !!data &&
    (error ||
      data.cached ||
      !data.updatedAt ||
      Date.now() - Date.parse(data.updatedAt) > 120000);
  const current = networks.find(({ id }) => id === networkId);
  const networkName = current?.name ?? networkId;
  const place = networkName.replace(/ Testnet$/, "");
  const status = demo
    ? "Sample data"
    : error
      ? data
        ? "Last known reading"
        : "Connection unavailable"
      : stale
        ? "Cached reading"
        : data
          ? "Live network"
          : "Connecting";
  // Nothing to show yet, and nothing has failed: still waiting on a reading.
  const pending = !data && !error;
  const height = reading?.height.toLocaleString("en-US");
  const [look, whatIsPledged, whyPledge, whyLarger, fresh] = fieldNotes(count);
  const notes = (group: string, ...list: Note[]) => (
    <div className="field-notes">
      {list.map((note) => (
        <FieldNote key={note.question} note={note} group={group} />
      ))}
    </div>
  );
  const flyButton = (closeUp || !!withYours?.yours) && (
    <button
      className="button-primary in-3d"
      onClick={() => setCloseUp(!closeUp)}
    >
      {closeUp ? "Pull back out" : "Fly to your cubes"}
    </button>
  );

  return (
    <div className="observatory home">
      <a className="skip-link" href="#explore">
        Skip to network explorer
      </a>
      <SiteHeader />
      <NetworkBar
        networkId={networkId}
        networks={networks}
        status={status}
        live={!!data && !demo && !stale && !error}
        updatedAt={demo ? undefined : data?.updatedAt}
        loading={loading}
        demo={demo}
        onDemo={setDemo}
        onRefresh={refresh}
      >
        {!demo && (error || current?.deprecated) && (
          <div className="notice" role={error ? "status" : undefined}>
            {current?.deprecated ? (
              <span>
                {networkName} is deprecated and may not return readings.{" "}
                <Link href="/networks">Compare the active networks</Link>
              </span>
            ) : (
              <span>
                {error} {data && "The last successful reading is still shown."}
              </span>
            )}
            {error && (
              <span className="notice-actions">
                <button onClick={refresh} disabled={loading}>
                  {loading ? "Retrying…" : "Retry connection"}
                </button>
                {!data && (
                  <button onClick={() => setDemo(true)}>Use sample data</button>
                )}
              </span>
            )}
          </div>
        )}
        {demo && (
          <div className="notice sample-notice">
            You’re in the playground. These are illustrative sample values,
            shared across all networks.
            {weeks && " Only the weekly history is real."}
          </div>
        )}
      </NetworkBar>
      <main className="film" ref={film}>
        <div className="film-stage">
          <p className="ghost" aria-hidden="true">
            {place}
          </p>
          <SceneLoader
            settings={settings}
            weeks={weeks}
            onSelect={selectCell}
            onStage={attach}
          />
        </div>
        <div className="film-track">
          <section className="chapter hero" id="arrive" data-chapter>
            <div className="chapter-pin">
              <div className="hero-top">
                <h1>
                  Autonomys <span className="sr-only">{place}</span>
                  {place !== networkName && " Testnet"}
                </h1>
                <p>
                  Watch the live space pledged, chain size and block height of
                  Autonomys {networkName} take shape in 3D, then see how your
                  own storage would compare.
                </p>
              </div>
              <div className="hero-readings">
                {(["space", "chain", "blocks"] as const).map((key) => (
                  <a key={key} href={`#${key}`}>
                    <span>{metrics[key]}</span>
                    <strong>
                      <Reading
                        value={
                          key === "space"
                            ? reading?.pledged
                            : key === "chain"
                              ? reading?.chain
                              : height
                        }
                        pending={pending}
                      />
                    </strong>
                  </a>
                ))}
                <div className="hero-actions">
                  <a className="button-primary" href="#space">
                    Start the descent
                  </a>
                  <a className="text-button" href="#sandbox">
                    Compare your storage
                  </a>
                </div>
              </div>
            </div>
          </section>

          <Chapter id="space" side="left">
            <p className="chapter-name">{metrics.space}</p>
            <strong className="chapter-reading">
              <Reading value={reading?.pledged} pending={pending} />
            </strong>
            <h2>Storage, working together.</h2>
            {network && <p className="lead in-3d">{markLine(network)}</p>}
            <p>
              Disk space committed by farmers to help secure the network.
              {!demo &&
                latestWeek &&
                pledged !== null &&
                ` ${changeLine(pledged, latestWeek)}`}
            </p>
            {notes("space", whatIsPledged, whyPledge)}
          </Chapter>

          {weeks && <HistoryChapter weeks={weeks} capacity={capacity} />}

          <Chapter id="chain" side="right">
            <p className="chapter-name">{metrics.chain}</p>
            <strong className="chapter-reading">
              <Reading value={reading?.chain} pending={pending} />
            </strong>
            <h2>A growing shared history.</h2>
            {network && chain !== null && (
              <p className="lead in-3d">{jarLine(network)}</p>
            )}
            <p>
              The reported blockchain size.{" "}
              {!!pledged && !!chain && timesOver(pledged, chain)}
            </p>
            {notes("chain", whyLarger)}
          </Chapter>

          <Chapter id="blocks" side="left">
            <p className="chapter-name">{metrics.blocks}</p>
            <strong className="chapter-reading">
              <Reading value={height} pending={pending} />
            </strong>
            <h2>One block at a time.</h2>
            {reading && (
              <p className="lead in-3d">
                These are the latest blocks, each with its number. The green one
                is the newest.
              </p>
            )}
            <p>
              {reading
                ? milestoneLine(reading.height)
                : "A higher reading means the chain has advanced."}{" "}
              <Link href="/learn/block-time" className="inline-link">
                How block time works
              </Link>
            </p>
            <div className="block-trend">
              <span>Observed this visit</span>
              <p>
                {demo ? (
                  "Sample mode · live observation paused"
                ) : history.length > 1 ? (
                  <BlockSparkline history={history} />
                ) : (
                  "New blocks will appear here as the network updates."
                )}
              </p>
            </div>
            {notes("blocks", fresh)}
            <p className="fine-print" suppressHydrationWarning>
              {demo
                ? "Sample values · not a live network reading"
                : data?.updatedAt
                  ? `Read at ${new Date(data.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}${stale ? " · may be out of date" : ""}`
                  : "Waiting for a timestamped reading"}
            </p>
          </Chapter>

          <Chapter id="sandbox" side="right">
            <h2 className="big">What could your space do?</h2>
            {withYours && <p className="in-3d">{planetLine(withYours)}</p>}
            <ContributionInput capacity={capacity} onChange={setCapacity} />
            <div className="sandbox-result" aria-live="polite">
              <span>Share after adding your storage</span>
              <strong>
                <Reading
                  value={share !== null ? formatShare(share) : undefined}
                  pending={pending}
                />
              </strong>
              {share !== null && (
                <p className="share-ratio">
                  {formatOneIn(share)
                    ? `About ${formatOneIn(share)} of the network’s space.`
                    : "Most of the network’s space."}
                </p>
              )}
              <p>
                {share !== null
                  ? `Your ${formatBytes(contribution)} + ${data?.spacePledged} currently pledged.`
                  : pending
                    ? "Waiting for the network’s space pledged…"
                    : "Connect to a network or choose sample data to calculate your share."}
              </p>
            </div>
            {flyButton}
            <p className="fine-print">
              Storage comparison only, not a reward estimate. Uses decimal TB (1
              TB = 1,000 GB).
            </p>
          </Chapter>

          <Chapter id="place" side="left">
            <h2 className="big">There’s your place in it</h2>
            <p className="lead">
              {withYours
                ? placeLine(withYours)
                : "Connect to a network or choose sample data to find your place."}
            </p>
            <p className="in-3d">
              Seen from above, the ring and everything it holds draw the AI3
              Info logo.
            </p>
            {flyButton}
            <Link href="/calculator" className="text-link">
              Open the farming calculator <FiArrowRight aria-hidden="true" />
            </Link>
            <button
              className="text-link"
              onClick={() => {
                changeModel({ view: "storage", selected: null });
                document.getElementById("explore")?.scrollIntoView();
              }}
            >
              See your contribution in the Storage lab{" "}
              <FiArrowUpRight aria-hidden="true" />
            </button>
            <p className="fine-print">
              In the lab, the green satellite is you. It is enlarged for
              visibility.
            </p>
          </Chapter>

          <section className="chapter free" id="explore" data-chapter>
            <div className="chapter-pin">
              <div className="free-top">
                <h2>The model is yours</h2>
                <p className="in-3d">
                  Drag to orbit. Scrolling keeps moving the page.
                </p>
              </div>
              <div className="model-dock">
                <ModelControls
                  settings={settings}
                  count={count}
                  metrics={metrics}
                  onChange={changeModel}
                  onReset={() => {
                    changeModel({ spread: 15, selected: null });
                    stage.current?.resetView();
                  }}
                  onZoom={(factor) => stage.current?.zoom(factor)}
                />
                <FieldNote note={look} group="explore" />
              </div>
            </div>
          </section>
        </div>
        <nav
          className="rail"
          aria-label="Chapters"
          style={{ "--stops": chapters.length } as CSSProperties}
        >
          <ol>
            {chapters.map(({ id, label }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  aria-current={chapter === id ? "step" : undefined}
                >
                  <span>{label}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </main>
      <Footer />
    </div>
  );
}
