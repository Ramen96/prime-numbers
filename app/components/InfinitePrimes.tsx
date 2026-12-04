"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import { describeRate } from "@/lib/formatRate";
import { urlForJump } from "@/lib/jumpUrl";
import { NEW_RECORD_SESSION, sessionAfterJump } from "@/lib/personalRecords";
import { CALCULATING_LINES } from "@/lib/mentatLines";
import { usePrimeBuffer } from "@/lib/primes/usePrimeBuffer";
import { reportVisiblePrime, toggleFavorite, usePersonalData } from "@/lib/usePersonalData";
import { Cpu } from "./Cpu";
import fadingNotice from "./FadingNotice.module.scss";
import { JumpForm } from "./JumpForm";
import { PrimeList } from "./PrimeList";
import { FittedNumber } from "./FittedNumber";
import { GpuSwitchAndStatus } from "./GpuSwitch";
import { useNumberPopover } from "./NumberPopover";
import { useMentatLine } from "./useMentatLine";

const numberFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Below 0.1 ms, the timer may not be precise enough to say more than that. */
function formatBatchDuration(durationMs: number | null): string {
  if (durationMs === null) return "—";
  return durationMs < 0.1 ? "< 0.1 ms" : `${durationMs.toFixed(2)} ms`;
}

/** Decimal units (1 MB = 10^6 bytes), as people read them. */
function formatMemory(bytes: number | null): string {
  if (bytes === null) return "—";
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  if (bytes >= 1e6) return `${numberFormatter.format(bytes / 1e6)} MB`;
  return `${numberFormatter.format(bytes / 1e3)} KB`;
}

function storedPrime(decimal: string | null): bigint | null {
  return decimal === null ? null : BigInt(decimal);
}

interface Props {
  intro: ReactNode;
  /** The first 500 primes, computed on the server so they're in the HTML. */
  firstBatchFromServer: readonly string[];
}

export function InfinitePrimes({ intro, firstBatchFromServer }: Props) {
  const {
    batches,
    status,
    primesPerSecond,
    heat,
    meltdown,
    primesTakeMinutes,
    lastBatchDurationMs,
    lastSetupMs,
    lastVerificationMs,
    basePrimeMemoryBytes,
    sievingThreads,
    errorMessage,
    calculationIsSlow,
    reachedMemoryLimit,
    gpuStatus,
    switchGpu,
    proving,
    stop,
    lastJump,
    jumpTo,
    reportView,
    takeScrollInstruction,
  } = usePrimeBuffer(firstBatchFromServer);

  // --heat and --meltdown live on the root element (see app/heat.scss) so the
  // site nav follows the counter too. Back to cool when leaving the page.
  useEffect(() => {
    document.documentElement.style.setProperty("--heat", String(heat));
  }, [heat]);
  useEffect(() => {
    document.documentElement.style.setProperty("--meltdown", String(meltdown));
  }, [meltdown]);
  useEffect(() => {
    return () => {
      document.documentElement.style.removeProperty("--heat");
      document.documentElement.style.removeProperty("--meltdown");
    };
  }, []);

  const personalData = usePersonalData();
  const favoritePrimes = useMemo(
    () => new Set(personalData.data.favorites),
    [personalData.data.favorites],
  );

  // Whether scrolling still counts toward "furthest scroll" (only from 2, with no jump).
  const recordSessionRef = useRef(NEW_RECORD_SESSION);
  const handleLargestVisiblePrime = useCallback(
    (prime: bigint) => reportVisiblePrime(prime, recordSessionRef.current),
    [],
  );

  /** Every jump goes through here: the jump form, ?jump= links and favorites. */
  const handleJump = useCallback(
    (target: bigint, written: string | null = null) => {
      recordSessionRef.current = sessionAfterJump(target);
      jumpTo(target);
      // Make the URL shareable without reloading or adding a history entry per jump
      // (as typed, “1e100”, when that's shorter than the digits).
      window.history.replaceState(null, "", urlForJump(window.location.href, target, written));
    },
    [jumpTo],
  );

  // One popup for every shortened number on the page: the list's and the stats'.
  const { show: showFullNumber, popover: fullNumberPopover } = useNumberPopover();

  // The frontier is the largest prime currently held.
  const lastBatch = batches[batches.length - 1];
  const frontier = lastBatch ? lastBatch.primes[lastBatch.primes.length - 1] : null;
  const isBuildingBasePrimes = status === "building-base-primes";
  // A rate, or below one prime a second, the time each prime takes (lib/formatRate.ts).
  const rateReading = primesPerSecond !== null ? describeRate(primesPerSecond) : null;
  // Dune easter egg: sometimes a Mentat line instead of the "—" (lib/mentatLines.ts).
  const mentatLine = useMentatLine(CALCULATING_LINES, status === "computing" || isBuildingBasePrimes);

  return (
    <main
      className={`mx-auto w-full max-w-3xl desktop:grid desktop:h-[calc(100dvh-var(--storage-notice-height))] desktop:max-w-6xl desktop:grid-cols-[minmax(20rem,28rem)_minmax(0,44rem)] desktop:grid-rows-[auto_auto_auto_1fr] desktop:justify-center desktop:gap-x-12 desktop:px-8`}
    >
      <div className="px-5 pt-6 pb-4 desktop:col-start-1 desktop:row-start-1 desktop:px-0 desktop:pt-10">
        {intro}
      </div>

      {/* One screen tall, minus the sticky mobile nav bar and the storage notice. */}
      <div className="flex h-[calc(100dvh-var(--mobile-nav-height)-var(--storage-notice-height))] flex-col desktop:contents">
        <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-[color-mix(in_oklch,var(--heat-color)_30%,var(--rule))] bg-[color-mix(in_oklch,var(--heat-color)_7%,var(--background))] px-5 py-4 desktop:col-start-1 desktop:row-start-2 desktop:rounded-xl desktop:border desktop:px-5">
          <Cpu />
          {/* A size container, so the counter's font can follow its box (cqi): an 8-digit rate,
              “88,888,888”, is 6em wide in this font, so at most 16.5cqi keeps it on one line at any width. */}
          <div className="@container min-w-40 flex-1">
            <div className="font-mono text-[min(clamp(2rem,8vw,3.75rem),16.5cqi)] leading-none font-bold tabular-nums wrap-anywhere text-(--heat-text) transition-colors duration-600 desktop:text-[min(3.25rem,16.5cqi)]">
              {status === "stopped" ? (
                "stopped"
              ) : rateReading ? (
                rateReading.value
              ) : mentatLine ? (
                // Exactly one counter line tall (1em of the counter's font), so
                // nothing below moves; the line itself is small, two lines at most.
                <span data-testid="mentat-line" className="flex h-[1em] items-center">
                  <span className="line-clamp-2 font-sans text-xs leading-tight font-normal italic desktop:text-sm">
                    {mentatLine}
                  </span>
                </span>
              ) : (
                "—"
              )}
            </div>
            <div className="flex min-h-11 items-center justify-between gap-3">
              <p aria-live="polite" className="text-xs tracking-widest text-muted uppercase">
                {isBuildingBasePrimes ? (
                  <span className="text-(--heat-text)">Building base primes…</span>
                ) : (
                  (rateReading?.unit ?? "primes per second")
                )}
              </p>
              {/* Always laid out, only shown during a slow calculation, so it never shifts the page.
                  Once primes take minutes it reads “Give up” (same action). Both labels share one
                  grid cell, the unused one hidden, so it's always as wide as the longer. */}
              <button
                type="button"
                onClick={stop}
                aria-label={primesTakeMinutes ? "Give up: stop calculating" : "Stop calculating"}
                data-testid="stop-button"
                // grid! (important) outranks the shared style's inline-flex, so both labels share one cell
                className={`button grid! shrink-0 place-items-center ${calculationIsSlow ? "" : "invisible"}`}
              >
                <span className={`col-start-1 row-start-1 ${primesTakeMinutes ? "invisible" : ""}`} aria-hidden>
                  Stop
                </span>
                <span className={`col-start-1 row-start-1 ${primesTakeMinutes ? "" : "invisible"}`} aria-hidden>
                  Give up
                </span>
              </button>
            </div>
            <dl className="mt-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-[0.8rem] text-muted tabular-nums">
              <dt>frontier</dt>
              <dd className="min-w-0 text-foreground">
                <FittedNumber value={frontier} onShowFull={showFullNumber} />
              </dd>
              <dt>last batch</dt>
              <dd className="text-foreground">{formatBatchDuration(lastBatchDurationMs)}</dd>
              <dt>setup</dt>
              <dd className="text-foreground">
                {lastSetupMs === null ? "—" : `in ${formatBatchDuration(lastSetupMs)}`}
              </dd>
              <dt>memory</dt>
              <dd className="text-foreground">
                {basePrimeMemoryBytes === null ? "—" : `${formatMemory(basePrimeMemoryBytes)} of base primes`}
              </dd>
              <dt>threads · GPU</dt>
              {/* a size container: the GPU's words show only where they fit (GpuSwitch.tsx) */}
              <dd className="@container flex min-w-0 items-center gap-2 text-foreground">
                <span data-testid="thread-count">{sievingThreads ?? "—"}</span>
                <GpuSwitchAndStatus status={gpuStatus} onSwitch={switchGpu} />
              </dd>
              <dt>checked</dt>
              <dd className="text-foreground">
                {lastVerificationMs === null ? "—" : `in ${formatBatchDuration(lastVerificationMs)}`}
              </dd>
              <dt>furthest scroll</dt>
              <dd className="flex min-w-0 items-baseline text-foreground">
                <FittedNumber
                  value={storedPrime(personalData.data.records.furthestScroll)}
                  onShowFull={showFullNumber}
                  className="flex-1"
                />
                {personalData.furthestScrollRecordBeaten && (
                  <span role="status" className={`${fadingNotice.fadingNotice} ml-2 shrink-0 text-(--heat-text)`}>
                    New record!
                  </span>
                )}
              </dd>
              <dt>biggest visited</dt>
              <dd className="min-w-0 text-foreground">
                <FittedNumber
                  value={storedPrime(personalData.data.records.biggestPrimeVisited)}
                  onShowFull={showFullNumber}
                />
              </dd>
            </dl>
            {fullNumberPopover}
            {personalData.storageIsFull && (
              <p role="status" className="mt-1 text-xs text-(--hot-text)">
                Your browser’s storage is full, so favorites and records aren’t being saved.
              </p>
            )}
          </div>
        </header>

        <div className="desktop:col-start-1 desktop:row-start-3">
          <JumpForm onJump={handleJump} lastJump={lastJump} />
          {/* desktop only: on phones every line here takes height from the list */}
          <p className="hidden py-3 text-sm desktop:block">
            <Link href="/is-prime" className="link-card">
              Is your number prime? Check it, with a proof →
            </Link>
          </p>
        </div>

        <section
          aria-label="Prime numbers"
          className="flex min-h-0 flex-1 flex-col desktop:col-start-2 desktop:row-span-4 desktop:row-start-1 desktop:border-x desktop:border-rule"
        >
          <div className="min-h-0 flex-1">
            <PrimeList
              batches={batches}
              status={status}
              reachedMemoryLimit={reachedMemoryLimit}
              proving={proving}
              errorMessage={errorMessage}
              reportView={reportView}
              takeScrollInstruction={takeScrollInstruction}
              favoritePrimes={favoritePrimes}
              onToggleFavorite={toggleFavorite}
              onShowFullPrime={showFullNumber}
              onLargestVisiblePrime={handleLargestVisiblePrime}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
