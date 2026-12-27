'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bug, LogOut } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

interface DashboardHeaderProps {
  user: {
    githubLogin: string;
    avatarUrl: string | null;
  };
}

export function DashboardHeader({ user }: DashboardHeaderProps) {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-sm font-semibold tracking-[-0.02em]"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--accent)] text-white">
              <Bug className="h-3.5 w-3.5" />
            </span>
            <span>BugDrop</span>
          </Link>
          <span className="h-4 w-px bg-[var(--border-strong)]" aria-hidden="true" />
          <nav className="flex items-center gap-4 text-xs font-medium text-[var(--text-muted)]">
            <Link href="/dashboard" className="text-[var(--text)] transition">
              Projects
            </Link>
            <a
              href="https://github.com/hariprasath-7/bugdrop#readme"
              target="_blank"
              rel="noreferrer"
              className="hidden transition hover:text-[var(--text)] sm:inline"
            >
              Docs
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <div className="hidden items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] sm:flex">
            {user.avatarUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl}
                alt={user.githubLogin}
                className="h-4 w-4 rounded-full ring-1 ring-[var(--border-strong)]"
              />
            )}
            <span className="font-mono text-[11px]">{user.githubLogin}</span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
