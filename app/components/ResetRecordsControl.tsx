"use client";

import { useEffect, useRef, useState } from "react";


/** "Reset records", with a confirmation step so it can't happen by accident. */
export function ResetRecordsControl({ onResetRecords }: { onResetRecords: () => void }) {
  const [isConfirming, setIsConfirming] = useState(false);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const resetButtonRef = useRef<HTMLButtonElement>(null);
  const wasConfirmingRef = useRef(false);

  // Keep keyboard focus in a sensible place as the confirmation opens and closes.
  useEffect(() => {
    if (isConfirming) confirmButtonRef.current?.focus();
    else if (wasConfirmingRef.current) resetButtonRef.current?.focus();
    wasConfirmingRef.current = isConfirming;
  }, [isConfirming]);

  if (!isConfirming) {
    return (
      <button
        ref={resetButtonRef}
        type="button"
        onClick={() => setIsConfirming(true)}
        className="button"
      >
        Reset records
      </button>
    );
  }

  return (
    <div role="group" aria-label="Confirm resetting records" className="text-sm">
      <p className="mb-1">Reset your furthest scroll and biggest prime visited?</p>
      <div className="flex gap-2">
        <button
          ref={confirmButtonRef}
          type="button"
          onClick={() => {
            onResetRecords();
            setIsConfirming(false);
          }}
          className="button button-danger"
        >
          Reset
        </button>
        <button
          type="button"
          onClick={() => setIsConfirming(false)}
          className="button"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
