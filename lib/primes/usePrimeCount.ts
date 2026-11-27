"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COUNT_TARGET } from "../primeCountChart.ts";
import type { CountSample } from "./primeCounting.ts";
import type { PrimeCountRequest, PrimeCountResponse } from "./primeCountProtocol.ts";
import { PRIME_COUNT_WORKER_NAME } from "./workerNames.ts";

export type PrimeCountStatus =
  | { kind: "waiting" }
  | { kind: "counting" }
  /** Stopped by the reader, or the tab hidden: `byReader` false means it carries on when the tab shows again. */
  | { kind: "paused"; byReader: boolean }
  | { kind: "reached-target" }
  | { kind: "memory-limit" }
  | { kind: "mismatch"; x: bigint; counted: bigint; published: bigint }
  | { kind: "error"; message: string };

export interface PrimeCount {
  status: PrimeCountStatus;
  /** Samples counted in this browser, ascending. */
  samples: CountSample[];
  /** Every prime up to here is counted. */
  countedUpTo: bigint;
  /** Starts counting (the chart is in view), or carries on after the tab was hidden. */
  start: () => void;
  stop: () => void;
  /** Past the target, until stopped. */
  keepCounting: () => void;
}

/**
 * The counting worker (primeCount.worker.ts), started the first time the chart
 * asks, carrying on from the count made when the page was built (`start`,
 * `startCount`), up to COUNT_TARGET until the reader asks for more. It pauses
 * while the tab is hidden and ends when the page goes.
 */
export function usePrimeCount(start: bigint, startCount: bigint): PrimeCount {
  const [status, setStatus] = useState<PrimeCountStatus>({ kind: "waiting" });
  const [samples, setSamples] = useState<CountSample[]>([]);
  const [countedUpTo, setCountedUpTo] = useState(start);
  const workerRef = useRef<Worker | null>(null);
  const targetRef = useRef<bigint | null>(COUNT_TARGET);
  const statusRef = useRef(status);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const send = useCallback(
    (request: PrimeCountRequest) => {
      let worker = workerRef.current;
      if (!worker) {
        worker = new Worker(new URL("./primeCount.worker.ts", import.meta.url), { type: "module", name: PRIME_COUNT_WORKER_NAME });
        worker.onmessage = (event: MessageEvent<PrimeCountResponse>) => {
          const response = event.data;
          if ("countedUpTo" in response) setCountedUpTo(response.countedUpTo);
          switch (response.type) {
            case "counted":
              if (response.samples.length > 0) setSamples((current) => [...current, ...response.samples]);
              break;
            case "reached-target":
              setStatus({ kind: "reached-target" });
              break;
            case "memory-limit":
              setStatus({ kind: "memory-limit" });
              break;
            case "mismatch":
              setStatus({ kind: "mismatch", x: response.x, counted: response.counted, published: response.published });
              break;
            case "unchecked":
              setStatus({ kind: "error", message: "the sieve settled a number without crossing it off, so the count can’t be trusted" });
              break;
            case "error":
              setStatus({ kind: "error", message: response.message });
              break;
          }
        };
        worker.onerror = (event) => {
          event.preventDefault();
          setStatus({ kind: "error", message: event.message || "the counting worker stopped" });
        };
        workerRef.current = worker;
      }
      worker.postMessage(request);
    },
    [],
  );

  const count = useCallback(() => {
    setStatus({ kind: "counting" });
    send({ type: "count", start, startCount, target: targetRef.current });
  }, [send, start, startCount]);

  const begin = useCallback(() => {
    const current = statusRef.current;
    if (current.kind === "waiting" || (current.kind === "paused" && !current.byReader)) count();
  }, [count]);

  const pause = useCallback(
    (byReader: boolean) => {
      if (statusRef.current.kind !== "counting") return;
      send({ type: "pause" });
      setStatus({ kind: "paused", byReader });
    },
    [send],
  );

  const keepCounting = useCallback(() => {
    targetRef.current = null;
    count();
  }, [count]);

  useEffect(() => {
    const onVisibility = () => (document.hidden ? pause(false) : begin());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, [begin, pause]);

  return { status, samples, countedUpTo, start: begin, stop: () => pause(true), keepCounting };
}
