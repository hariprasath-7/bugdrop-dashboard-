'use client';

import { useEffect, useState } from 'react';
import { BugDrop } from '@bugdrop-js/react';
import { Play } from 'lucide-react';

const DEMO_ENDPOINT = 'https://demo.bugdrop.local';

/**
 * Interactive landing-page demo using the real @bugdrop-js/react widget.
 * Intercepts only demo.bugdrop.local submissions so visitors can test capture,
 * annotation, and submit UX with zero spam sent to any real GitHub repo.
 */
export function LandingDemoWidget() {
  const [notice, setNotice] = useState(false);

  useEffect(() => {
    const origFetch = window.fetch;
    const patchedFetch: typeof window.fetch = async (input, init) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;

      if (url.startsWith(`${DEMO_ENDPOINT}/v1/reports`)) {
        await new Promise((resolve) => setTimeout(resolve, 450));
        return new Response(
          JSON.stringify({
            id: `bd-demo${Math.random().toString(16).slice(2, 6)}`,
            status: 'created',
          }),
          {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      }
      return origFetch.call(window, input, init);
    };

    window.fetch = patchedFetch;
    return () => {
      window.fetch = origFetch;
    };
  }, []);

  return (
    <>
      <BugDrop
        endpoint={DEMO_ENDPOINT}
        projectKey="landing-demo"
        position="bottom-right"
        theme="auto"
        dialogTitle="Try BugDrop (Demo Mode)"
        dialogSubtitle="Capture a screenshot, annotate it, and hit Send — simulated safely in your browser."
        successTitle="Demo report sent!"
        successMessage="Nothing was posted to GitHub. Sign in with GitHub to connect your own private repo in 30 seconds."
        showReference
        showSeverity
        onSuccess={() => {
          setNotice(true);
          setTimeout(() => setNotice(false), 5000);
        }}
        renderTrigger={({ open }) => (
          <button
            type="button"
            onClick={open}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--text)] transition hover:border-[var(--accent)]"
          >
            <Play className="h-3.5 w-3.5 text-[var(--accent)]" />
            Try live demo
          </button>
        )}
      />

      {notice && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl border border-[var(--success)]/40 bg-[var(--surface)] px-4 py-2.5 text-xs font-medium text-[var(--text)] shadow-lg"
        >
          Demo complete — sign in with GitHub to connect your own repo.
        </div>
      )}
    </>
  );
}
