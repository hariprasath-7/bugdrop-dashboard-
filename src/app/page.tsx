import { redirect } from 'next/navigation';
import { ArrowRight, Bug, Github } from 'lucide-react';
import { getServerSession, sanitizeDashboardRedirect } from '@/lib/session';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LandingDemoWidget } from '@/components/LandingDemoWidget';
import { HeroArtifact } from '@/components/HeroArtifact';

const ERROR_MESSAGES: Record<string, string> = {
  oauth_not_configured:
    'GitHub OAuth is not configured yet. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.',
  invalid_oauth_state: 'Sign-in session expired. Please try again.',
  oauth_failed:
    'Could not complete GitHub sign-in. Check your OAuth Redirect URI and credentials.',
};

const WORKFLOW = [
  {
    title: 'Connect a private repo',
    detail:
      'Sign in with GitHub, install the BugDrop1 App on one or more repos, and allow your domains. Homepage URLs auto-fill.',
  },
  {
    title: 'Drop in one snippet',
    detail:
      'Use React, Next.js, Vue, Svelte, or a single HTML script tag — or hit Copy AI Setup Prompt and paste into your editor.',
  },
  {
    title: 'Triage inside GitHub',
    detail:
      'Every submission includes annotated screenshots, console errors, redacted failed requests, and safe click breadcrumbs.',
  },
];

const CAPABILITIES = [
  {
    label: 'Privacy',
    title: 'Private repositories stay private',
    detail:
      'GitHub App credentials live only on the server. Repo URLs and issue numbers are stripped from responses by default, and query-string secrets are redacted before leaving the browser.',
  },
  {
    label: 'Storage',
    title: 'Zero storage bills',
    detail:
      'Compressed WebP screenshots are committed atomically to an orphan bugdrop-assets branch inside the target repository. No S3 bucket or paid CDN required.',
  },
  {
    label: 'Isolation',
    title: 'Shadow DOM from day one',
    detail:
      'Tailwind resets, Bootstrap globals, and custom themes never break the floating button or annotation modal. Draggable, tuckable, and mobile-compact by default.',
  },
  {
    label: 'Control',
    title: 'Hosted free or self-hosted',
    detail:
      'Run up to 5 projects free on the hosted console, or deploy bugdrop-server and your own GitHub App on Vercel or Docker with zero lock-in.',
  },
];

export default async function HomePage(props: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const searchParams = await props.searchParams;
  const nextPath = searchParams.next ? sanitizeDashboardRedirect(searchParams.next) : null;
  const session = await getServerSession();
  if (session) redirect(nextPath ?? '/dashboard');

  const loginHref = nextPath
    ? `/api/auth/login?next=${encodeURIComponent(nextPath)}`
    : '/api/auth/login';
  const errorText = searchParams.error ? ERROR_MESSAGES[searchParams.error] : null;

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      <div
        aria-hidden="true"
        className="bd-hero-grid pointer-events-none absolute inset-x-0 top-0 h-[620px]"
      />

      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <a href="/" className="flex items-center gap-2 text-sm font-semibold tracking-[-0.02em]">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--accent)] text-white">
                <Bug className="h-3.5 w-3.5" />
              </span>
              <span>BugDrop</span>
            </a>
            <nav className="hidden items-center gap-5 text-xs font-medium text-[var(--text-muted)] sm:flex">
              <a href="#workflow" className="transition hover:text-[var(--text)]">
                How it works
              </a>
              <a href="#architecture" className="transition hover:text-[var(--text)]">
                Architecture
              </a>
              <a
                href="https://github.com/hariprasath-7/bugdrop#readme"
                target="_blank"
                rel="noreferrer"
                className="transition hover:text-[var(--text)]"
              >
                Docs
              </a>
              <a
                href="https://github.com/hariprasath-7/bugdrop-server"
                target="_blank"
                rel="noreferrer"
                className="transition hover:text-[var(--text)]"
              >
                Self-host
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <a
              href={loginHref}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--text)] px-3 text-xs font-medium text-[var(--bg)] transition hover:opacity-90"
            >
              <Github className="h-3.5 w-3.5" />
              Sign in
            </a>
          </div>
        </div>
      </header>

      <main className="relative flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="bd-rise text-[clamp(2.25rem,5vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.038em] text-[var(--text)] [text-wrap:balance]">
              Website bugs, straight into private GitHub Issues.
            </h1>
            <p
              className="bd-rise mx-auto mt-5 max-w-[54ch] text-base leading-relaxed text-[var(--text-muted)] sm:text-[17px]"
              style={{ animationDelay: '0.05s' }}
            >
              One lightweight widget for React, Next.js, Vue, Svelte, or plain HTML. Users capture
              and annotate issues without leaving the page — reports land with diagnostics in your
              own repo.
            </p>

            {errorText && (
              <div className="mx-auto mt-6 max-w-md rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-4 py-2.5 text-xs text-[var(--danger)]">
                {errorText}
              </div>
            )}

            <div
              className="bd-rise mt-8 flex flex-wrap items-center justify-center gap-3"
              style={{ animationDelay: '0.09s' }}
            >
              <a
                href={loginHref}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)]"
                style={{ boxShadow: 'var(--shadow-button)' }}
              >
                <Github className="h-4 w-4" />
                Continue with GitHub
                <ArrowRight className="h-4 w-4" />
              </a>
              <LandingDemoWidget />
            </div>

            <p className="mt-4 text-xs text-[var(--text-muted)]">
              Free up to 5 projects · No GitHub tokens in frontend code · MIT open source
            </p>
          </div>

          <div className="mt-12 sm:mt-16">
            <HeroArtifact />
          </div>
        </section>

        {/* Workflow rail */}
        <section
          id="workflow"
          className="border-t border-[var(--border)] bg-[var(--bg-subtle)]/50"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="max-w-xl">
              <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--text)] sm:text-3xl">
                From signup to first issue in under a minute.
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                No backend setup, no PEM keys to paste, no redeploying your server when adding a new
                website.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 divide-y divide-[var(--border)] border-y border-[var(--border)] md:grid-cols-3 md:divide-x md:divide-y-0">
              {WORKFLOW.map((item) => (
                <div key={item.title} className="py-7 md:px-7 md:first:pl-0 md:last:pr-0">
                  <h3 className="text-sm font-semibold tracking-[-0.01em] text-[var(--text)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Architecture ledger */}
        <section id="architecture" className="border-t border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--text)] sm:text-3xl">
                  Built like developer infrastructure.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
                  Keep repositories private, avoid third-party file storage, and own the entire
                  pipeline if you outgrow the free tier.
                </p>
              </div>

              <div className="divide-y divide-[var(--border)] border-t border-[var(--border)] lg:col-span-8 lg:border-t-0">
                {CAPABILITIES.map((cap) => (
                  <div
                    key={cap.title}
                    className="grid grid-cols-1 gap-2 py-6 sm:grid-cols-12 sm:gap-6 lg:first:pt-0"
                  >
                    <div className="font-mono text-xs text-[var(--text-muted)] sm:col-span-3">
                      {cap.label}
                    </div>
                    <div className="sm:col-span-9">
                      <h3 className="text-sm font-semibold tracking-[-0.01em] text-[var(--text)]">
                        {cap.title}
                      </h3>
                      <p className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-[var(--text-muted)]">
                        {cap.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="border-t border-[var(--border)] bg-[var(--bg-subtle)]/50">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="text-xl font-semibold tracking-[-0.025em] text-[var(--text)] sm:text-2xl">
                Stop copying screenshots from chat into GitHub.
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                Connect your first repository now — free for up to 5 projects.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={loginHref}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--text)] px-4 text-sm font-medium text-[var(--bg)] transition hover:opacity-90"
              >
                <Github className="h-4 w-4" />
                Get started free
              </a>
              <a
                href="https://github.com/hariprasath-7/bugdrop"
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              >
                View source
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] py-7 text-xs text-[var(--text-muted)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 font-medium text-[var(--text-secondary)]">
            <Bug className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>BugDrop</span>
            <span className="font-normal text-[var(--text-muted)]">· MIT License</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <a
              href="https://www.npmjs.com/package/@bugdrop-js/react"
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-[var(--text)]"
            >
              @bugdrop-js/react
            </a>
            <a
              href="https://www.npmjs.com/package/@bugdrop-js/vanilla"
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-[var(--text)]"
            >
              @bugdrop-js/vanilla
            </a>
            <a
              href="https://www.npmjs.com/package/@bugdrop-js/core"
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-[var(--text)]"
            >
              @bugdrop-js/core
            </a>
            <a
              href="https://github.com/hariprasath-7/bugdrop-server"
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-[var(--text)]"
            >
              Self-host
            </a>
            <a
              href="https://github.com/hariprasath-7/bugdrop-dashboard-"
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-[var(--text)]"
            >
              Dashboard repo
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
