import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, Bug, Github, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { getServerSession } from '@/lib/session';
import { ThemeToggle } from '@/components/ThemeToggle';

const ERROR_MESSAGES: Record<string, string> = {
  oauth_not_configured: 'GitHub OAuth is not configured yet. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.',
  invalid_oauth_state: 'Sign-in session expired. Please try again.',
  oauth_failed: 'Could not complete GitHub sign-in. Check your OAuth callback URL and credentials.',
};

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

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-muted)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
          Multi-tenant bug reporting console
        </div>

        <h1 className="mt-6 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Send website bugs straight to private GitHub Issues.
        </h1>
        <p className="mt-4 max-w-xl text-base text-[var(--text-muted)]">
          Connect any private repository once, allow your domains, and drop{' '}
          <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-sm">
            @bugdrop-js/react
          </code>{' '}
          into your site — no env editing or redeploys needed.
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
        </div>

        <div className="mt-16 grid w-full max-w-4xl grid-cols-1 gap-4 text-left sm:grid-cols-3">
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
            <h2 className="mt-3 text-sm font-semibold">Built-in annotations</h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              Users capture, crop, highlight, blur sensitive data, and attach console errors in one click.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
