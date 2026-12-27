import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  Bug,
  Code2,
  GitPullRequest,
  Github,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getServerSession } from '@/lib/session';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LandingDemoWidget } from '@/components/LandingDemoWidget';

const ERROR_MESSAGES: Record<string, string> = {
  oauth_not_configured: 'GitHub OAuth is not configured yet. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.',
  invalid_oauth_state: 'Sign-in session expired. Please try again.',
  oauth_failed: 'Could not complete GitHub sign-in. Check your OAuth callback URL and credentials.',
};

const STEPS = [
  {
    number: '01',
    icon: Github,
    title: 'Connect your private repo',
    description:
      'Sign in with GitHub, install the BugDrop GitHub App on any repo, and allow your website domain.',
  },
  {
    number: '02',
    icon: Code2,
    title: 'Paste 1 snippet',
    description:
      'Copy the ready-made React / Next.js, plain HTML <script>, or Vanilla JS snippet into your app.',
  },
  {
    number: '03',
    icon: GitPullRequest,
    title: 'Get clean GitHub Issues',
    description:
      'Users capture & annotate screenshots. Reports arrive with console errors, failed requests, and steps.',
  },
];

export default async function HomePage(props: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getServerSession();
  if (session) redirect('/dashboard');

  const searchParams = await props.searchParams;
  const errorText = searchParams.error ? ERROR_MESSAGES[searchParams.error] : null;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5 text-sm font-semibold tracking-tight">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
              <Bug className="h-4 w-4" />
            </span>
            <span>BugDrop</span>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <a
              href="https://github.com/hariprasath-7/bugdrop"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]"
            >
              GitHub
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-4 py-14 text-center sm:px-6 sm:py-20">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-muted)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
          Free up to 5 projects · Hosted or Self-Hosted
        </div>

        <h1 className="mt-6 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Send website bugs straight to private GitHub Issues.
        </h1>
        <p className="mt-4 max-w-xl text-base text-[var(--text-muted)]">
          Connect any private repository in 30 seconds, paste one snippet for{' '}
          <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-sm">
            React
          </code>
          ,{' '}
          <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-sm">
            HTML
          </code>
          , or{' '}
          <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-sm">
            Vanilla JS
          </code>
          , and stop chasing screenshots in chat.
        </p>

        {errorText && (
          <div className="mt-6 max-w-md rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-2.5 text-xs text-[var(--danger)]">
            {errorText}
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/api/auth/login"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--text)] px-5 text-sm font-medium text-[var(--bg)] shadow-sm transition hover:opacity-90"
          >
            <Github className="h-4 w-4" />
            Continue with GitHub
            <ArrowRight className="h-4 w-4" />
          </Link>
          <LandingDemoWidget />
        </div>

        <section className="mt-16 w-full max-w-4xl text-left">
          <h2 className="text-center text-xs font-semibold uppercase tracking-widest text-[var(--text-muted)]">
            How it works
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)]/10 text-[var(--accent)]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold">{step.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <div className="mt-10 grid w-full max-w-4xl grid-cols-1 gap-4 text-left sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <Lock className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="mt-3 text-sm font-semibold">Private by default</h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              GitHub App keys stay on the server. Repo URLs and issue numbers stay hidden from end users.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="mt-3 text-sm font-semibold">Zero env edits</h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              Add new websites and allowed origins right from the dashboard — synced live to Postgres.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <Bug className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="mt-3 text-sm font-semibold">Rich debugging context</h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              Auto-attaches annotated screenshots, console errors, failed network calls, and user steps.
            </p>
          </div>
        </div>
      </main>

      <footer className="border-t border-[var(--border)] py-6 text-center text-xs text-[var(--text-muted)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-5 gap-y-2 px-4">
          <a
            href="https://www.npmjs.com/package/@bugdrop-js/react"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--text)]"
          >
            @bugdrop-js/react
          </a>
          <a
            href="https://www.npmjs.com/package/@bugdrop-js/vanilla"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--text)]"
          >
            @bugdrop-js/vanilla
          </a>
          <a
            href="https://github.com/hariprasath-7/bugdrop-server"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--text)]"
          >
            Self-host backend
          </a>
          <a
            href="https://github.com/hariprasath-7/bugdrop"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--text)]"
          >
            MIT Open Source
          </a>
        </div>
      </footer>
    </div>
  );
}
