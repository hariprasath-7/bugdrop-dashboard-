'use client';

import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  GitCommitHorizontal,
  Globe,
  Lock,
  Terminal,
} from 'lucide-react';

type SnippetTab = 'react' | 'html' | 'vanilla';

const SNIPPETS: Record<SnippetTab, { label: string; install: string | null; code: string }> = {
  react: {
    label: 'React / Next.js',
    install: 'npm install @bugdrop-js/react',
    code: `import { BugDrop } from '@bugdrop-js/react';

export function App() {
  return (
    <>
      <YourApp />
      <BugDrop
        endpoint="https://bugdrop-server.vercel.app"
        projectKey="acme-storefront"
        excludePaths={['/login', '/auth/*']}
      />
    </>
  );
}`,
  },
  html: {
    label: 'HTML / Script',
    install: null,
    code: `<script
  src="https://unpkg.com/@bugdrop-js/vanilla/dist/bugdrop.global.js"
  data-endpoint="https://bugdrop-server.vercel.app"
  data-project-key="acme-storefront"
  data-exclude-paths="/login,/auth/*"
  defer
></script>`,
  },
  vanilla: {
    label: 'Vanilla / Vue / Svelte',
    install: 'npm install @bugdrop-js/vanilla',
    code: `import { initBugDrop } from '@bugdrop-js/vanilla';

const bugdrop = initBugDrop({
  endpoint: 'https://bugdrop-server.vercel.app',
  projectKey: 'acme-storefront',
  excludePaths: ['/login', '/auth/*'],
});`,
  },
};

export function HeroArtifact() {
  const [view, setView] = useState<'flow' | 'snippet'>('flow');
  const [tab, setTab] = useState<SnippetTab>('react');
  const [copied, setCopied] = useState(false);

  const activeSnippet = SNIPPETS[tab];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(
      activeSnippet.install ? `${activeSnippet.install}\n\n${activeSnippet.code}` : activeSnippet.code,
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      className="bd-rise w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-left"
      style={{ boxShadow: 'var(--shadow-artifact)', animationDelay: '0.12s' }}
    >
      {/* Window chrome */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)]/70 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="inline-flex h-2 w-2 rounded-full bg-[var(--success)]" />
          <span className="font-mono text-[11px] text-[var(--text-secondary)]">
            acme/storefront-web
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-medium">
            <Lock className="h-2.5 w-2.5" /> Private
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setView('flow')}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              view === 'flow'
                ? 'bg-[var(--surface-elevated)] text-[var(--text)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            Report → Issue
          </button>
          <button
            type="button"
            onClick={() => setView('snippet')}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              view === 'snippet'
                ? 'bg-[var(--surface-elevated)] text-[var(--text)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            Install Snippet
          </button>
        </div>
      </div>

      {view === 'flow' ? (
        <div className="grid grid-cols-1 divide-y divide-[var(--border)] md:grid-cols-12 md:divide-x md:divide-y-0">
          {/* Left pane: synthetic widget capture */}
          <div className="bg-[var(--bg-subtle)]/60 p-5 md:col-span-5">
            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
              <span className="font-medium text-[var(--text-secondary)]">Captured in widget</span>
              <span>Example report</span>
            </div>

            <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <p className="text-sm font-medium tracking-[-0.01em] text-[var(--text)]">
                Checkout button stays disabled after applying coupon
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                Applied SAVE20 on mobile Safari and the Pay button stopped responding.
              </p>

              {/* Annotated screenshot mock */}
              <div className="mt-3.5 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                  <span className="font-mono">checkout-annotated.webp</span>
                  <span className="bd-tabular">1440×900 · 48 KB</span>
                </div>
                <div className="mt-2.5 space-y-2 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[var(--text-muted)]">Subtotal</span>
                    <span className="bd-tabular font-medium text-[var(--text)]">$84.00</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[var(--text-muted)]">Coupon SAVE20</span>
                    <span className="bd-tabular font-medium text-[var(--success)]">−$16.80</span>
                  </div>
                  <div className="relative pt-1">
                    <div className="h-7 w-full rounded-md bg-[var(--accent)]/20 text-center text-[11px] font-medium leading-7 text-[var(--text-muted)]">
                      Pay $67.20
                    </div>
                    <div className="pointer-events-none absolute -inset-0.5 rounded-md border-2 border-rose-500/80" />
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                <span className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[var(--accent)]">
                  Bug
                </span>
                <span className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 text-[var(--text-muted)]">
                  1 screenshot
                </span>
                <span className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 text-[var(--text-muted)]">
                  Blur applied
                </span>
              </div>
            </div>
          </div>

          {/* Right pane: resulting GitHub Issue */}
          <div className="p-5 md:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--success-soft)] text-[var(--success)]">
                  <AlertCircle className="h-3.5 w-3.5" />
                </span>
                <span className="font-mono text-xs font-medium text-[var(--text-secondary)]">
                  #142
                </span>
                <span className="rounded-full bg-[var(--success-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--success)]">
                  Open
                </span>
              </div>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                bd-8f31c902 · created in 1.1s
              </span>
            </div>

            <h3 className="mt-3 text-base font-semibold tracking-[-0.02em] text-[var(--text)]">
              [BugDrop] Checkout button stays disabled after applying coupon
            </h3>

            <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[var(--text-secondary)]">
                bugdrop
              </span>
              <span className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[var(--accent)]">
                type: bug
              </span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[var(--text-secondary)]">
                severity: high
              </span>
            </div>

            {/* Structured diagnostics */}
            <div className="mt-4 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/50 text-xs">
              <div className="flex flex-col gap-1 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <span className="inline-flex shrink-0 items-center gap-2 text-[var(--text-muted)]">
                  <Globe className="h-3.5 w-3.5" /> Page URL
                </span>
                <span className="truncate font-mono text-[11px] text-[var(--text-secondary)]">
                  https://acme.shop/checkout
                </span>
              </div>
              <div className="flex flex-col gap-1 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <span className="inline-flex shrink-0 items-center gap-2 text-[var(--text-muted)]">
                  <Terminal className="h-3.5 w-3.5" /> Failed request
                </span>
                <span className="truncate font-mono text-[11px] text-[var(--danger)]">
                  POST /api/coupons/apply · 502 · 243ms
                </span>
              </div>
              <div className="flex flex-col gap-1 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <span className="inline-flex shrink-0 items-center gap-2 text-[var(--text-muted)]">
                  <GitCommitHorizontal className="h-3.5 w-3.5" /> Breadcrumbs
                </span>
                <span className="truncate font-mono text-[11px] text-[var(--text-secondary)]">
                  /cart → /checkout → button &quot;Apply&quot;
                </span>
              </div>
            </div>

            <p className="mt-3.5 text-[11px] text-[var(--text-muted)]">
              Screenshot committed to orphan branch{' '}
              <code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 font-mono text-[var(--text-secondary)]">
                bugdrop-assets
              </code>{' '}
              inside the same private repo — $0 external storage.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 text-xs">
              {(Object.keys(SNIPPETS) as SnippetTab[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setTab(key);
                    setCopied(false);
                  }}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    tab === key
                      ? 'bg-[var(--surface-elevated)] text-[var(--text)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {SNIPPETS[key].label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)]"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-[var(--success)]" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Copy snippet
                </>
              )}
            </button>
          </div>

          {activeSnippet.install && (
            <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 font-mono text-xs text-[var(--text-secondary)]">
              <span className="select-none text-[var(--text-muted)]">$ </span>
              {activeSnippet.install}
            </div>
          )}

          <pre className="mt-2.5 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 font-mono text-xs leading-relaxed text-[var(--text-secondary)]">
            {activeSnippet.code}
          </pre>
        </div>
      )}
    </div>
  );
}
