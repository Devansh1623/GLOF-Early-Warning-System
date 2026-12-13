import React, { useCallback, useEffect, useState } from 'react';

const SEEN_KEY = 'glof_free_tier_notice_seen';

/** One-time (per tab) popup warning that the first request can be slow. */
export default function FreeTierNotice() {
  const [open, setOpen] = useState(() => !sessionStorage.getItem(SEEN_KEY));

  const close = useCallback(() => {
    sessionStorage.setItem(SEEN_KEY, '1');
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  if (!open) return null;

  return (
    <div className="notice-backdrop" onClick={close}>
      <div
        className="notice-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="free-tier-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="free-tier-title">Your first sign-in may take a while</h3>
        <p>
          GLOFWatch is hosted on a free tier, so the server goes to sleep when nobody is using it.
          Waking it up can take about a minute. After that, everything loads normally.
        </p>
        <button type="button" className="btn btn-primary" onClick={close} autoFocus>
          Got it
        </button>
      </div>
    </div>
  );
}
