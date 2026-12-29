'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, Lock, Plus, RefreshCw, X } from 'lucide-react';
import type { ProjectRecord } from '@/lib/serverApi';

interface RepoOption {
  id: number;
  owner: string;
  repo: string;
  fullName: string;
  isPrivate: boolean;
  installationId: number;
  homepage: string | null;
}

const LOCALHOST_PRESETS = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:8080',
];

function mergeOrigin(currentText: string, origin: string): string {
  const existing = currentText
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (existing.includes(origin)) return existing.join('\n');
  return [...existing, origin].join('\n');
}

interface ProjectDrawerProps {
  open: boolean;
  onClose: () => void;
  onCreated: (project: ProjectRecord) => void;
  initialProjectKey?: string;
  initialOrigin?: string;
}

export function ProjectDrawer({
  open,
  onClose,
  onCreated,
  initialProjectKey,
  initialOrigin,
}: ProjectDrawerProps) {
  const [repos, setRepos] = useState<RepoOption[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [repoError, setRepoError] = useState<string | null>(null);
  const [repoReauthRequired, setRepoReauthRequired] = useState(false);

  const [selectedRepo, setSelectedRepo] = useState<string>('');
  const [manualOwner, setManualOwner] = useState('');
  const [manualRepo, setManualRepo] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [projectKey, setProjectKey] = useState(initialProjectKey ?? '');
  const [originsText, setOriginsText] = useState(initialOrigin ?? '');
  const [requireOrigin, setRequireOrigin] = useState(true);
  const [exposeIssueUrl, setExposeIssueUrl] = useState(false);
  const [exposeIssueNumber, setExposeIssueNumber] = useState(false);
  const [titlePrefix, setTitlePrefix] = useState('[BugDrop]');
  const [baseLabels, setBaseLabels] = useState('bugdrop');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const appSlug = process.env.NEXT_PUBLIC_GITHUB_APP_SLUG || 'bugdrop1';

  const loadRepos = async () => {
    setLoadingRepos(true);
    setRepoError(null);
    setRepoReauthRequired(false);
    try {
      const res = await fetch('/api/github/repos');
      const data = (await res.json()) as {
        repos?: RepoOption[];
        error?: string;
        code?: string;
      };
      if (
        res.status === 401 ||
        data.code === 'github_reauth_required' ||
        data.code === 'session_expired'
      ) {
        setRepos([]);
        setRepoReauthRequired(true);
        throw new Error(data.error || 'Your GitHub session has expired. Please sign in again.');
      }
      if (!res.ok) throw new Error(data.error || 'Could not load repositories');
      setRepos(data.repos ?? []);
      if (data.repos && data.repos.length > 0 && !selectedRepo) {
        const first = data.repos[0]!;
        setSelectedRepo(first.fullName);
        if (first.homepage && !originsText.trim()) {
          setOriginsText(first.homepage);
        }
      }
    } catch (err) {
      setRepoError(err instanceof Error ? err.message : 'Failed to load repositories');
    } finally {
      setLoadingRepos(false);
    }
  };

  useEffect(() => {
    if (open) {
      setError(null);
      if (initialProjectKey && !projectKey) setProjectKey(initialProjectKey);
      if (initialOrigin && !originsText.trim()) setOriginsText(initialOrigin);
      void loadRepos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialProjectKey, initialOrigin]);

  if (!open) return null;

  const chosenRepo = repos.find((r) => r.fullName === selectedRepo);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const owner = chosenRepo?.owner || manualOwner.trim();
    const repo = chosenRepo?.repo || manualRepo.trim();
    if (!owner || !repo) {
      setError('Select a repository or enter owner and repo manually.');
      return;
    }

    const allowedOrigins = originsText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (allowedOrigins.length === 0) {
      setError('Add at least one allowed origin (e.g. https://app.example.com).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectKey: projectKey.trim() || undefined,
          displayName: displayName.trim() || repo,
          owner,
          repo,
          installationId: chosenRepo?.installationId ?? null,
          allowedOrigins,
          requireOrigin,
          exposeIssueUrl,
          exposeIssueNumber,
          titlePrefix: titlePrefix.trim() || null,
          labels: {
            base: baseLabels
              .split(',')
              .map((l) => l.trim())
              .filter(Boolean),
            autoCreate: true,
          },
        }),
      });
      const data = (await res.json()) as { project?: ProjectRecord; error?: string };
      if (!res.ok || !data.project) {
        throw new Error(data.error || 'Failed to create project');
      }
      onCreated(data.project);
      onClose();
      setDisplayName('');
      setProjectKey('');
      setManualOwner('');
      setManualRepo('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-[var(--border-strong)] bg-[var(--surface-elevated)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Connect a Website</h2>
            <p className="text-xs text-[var(--text-muted)]">
              No env editing or redeploy required — live immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {error && (
              <div className="rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold">GitHub Repository</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void loadRepos()}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    <RefreshCw className={`h-3 w-3 ${loadingRepos ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                  <a
                    href={`https://github.com/apps/${appSlug}/installations/new`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
                  >
                    Install on repo
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              {repos.length > 0 ? (
                <select
                  value={selectedRepo}
                  onChange={(e) => {
                    const nextFullName = e.target.value;
                    setSelectedRepo(nextFullName);
                    const nextRepo = repos.find((r) => r.fullName === nextFullName);
                    if (nextRepo?.homepage) {
                      setOriginsText((prev) => mergeOrigin(prev, nextRepo.homepage!));
                    }
                  }}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                >
                  {repos.map((r) => (
                    <option key={r.id} value={r.fullName}>
                      {r.fullName} {r.isPrivate ? '(private)' : '(public)'}
                    </option>
                  ))}
                  <option value="">Enter owner/repo manually…</option>
                </select>
              ) : (
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-muted)]">
                  <p>
                    {loadingRepos
                      ? 'Loading repositories where BugDrop is installed…'
                      : repoError || 'No repositories detected yet — install the GitHub App or enter manually below.'}
                  </p>
                  {repoReauthRequired && (
                    <a
                      href="/api/auth/login"
                      className="mt-2 inline-flex items-center rounded-md bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                    >
                      Sign in again
                    </a>
                  )}
                </div>
              )}

              {!chosenRepo && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <input
                    type="text"
                    placeholder="owner (e.g. hariprasath-7)"
                    value={manualOwner}
                    onChange={(e) => setManualOwner(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                  />
                  <input
                    type="text"
                    placeholder="repo name"
                    value={manualRepo}
                    onChange={(e) => setManualRepo(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                  />
                </div>
              )}

              {chosenRepo?.isPrivate && (
                <p className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <Lock className="h-3 w-3" /> Private repo — URL &amp; issue number stay hidden from end users by default.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Display Name</label>
                <input
                  type="text"
                  placeholder="My Marketing Site"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">
                  Project Key <span className="font-normal text-[var(--text-muted)]">(optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="auto-generated"
                  value={projectKey}
                  onChange={(e) => setProjectKey(e.target.value.toLowerCase())}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold">Allowed Origins (one per line)</label>
              <textarea
                rows={3}
                value={originsText}
                onChange={(e) => setOriginsText(e.target.value)}
                placeholder={'https://app.example.com\nhttp://localhost:5173'}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
              />
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {chosenRepo?.homepage && (
                  <button
                    type="button"
                    onClick={() => setOriginsText((prev) => mergeOrigin(prev, chosenRepo.homepage!))}
                    className="rounded-md border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--accent)] hover:bg-[var(--accent)]/15"
                  >
                    + {chosenRepo.homepage}
                  </button>
                )}
                {LOCALHOST_PRESETS.map((origin) => {
                  const active = originsText
                    .split(/[\n,]+/)
                    .map((s) => s.trim())
                    .includes(origin);
                  return (
                    <button
                      key={origin}
                      type="button"
                      onClick={() => setOriginsText((prev) => mergeOrigin(prev, origin))}
                      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] transition ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]'
                          : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {origin.replace('http://', '')}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Issue Title Prefix</label>
                <input
                  type="text"
                  value={titlePrefix}
                  onChange={(e) => setTitlePrefix(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Base Labels (comma-separated)</label>
                <input
                  type="text"
                  value={baseLabels}
                  onChange={(e) => setBaseLabels(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <p className="text-xs font-semibold">Security &amp; Privacy</p>
              <label className="flex cursor-pointer items-center justify-between gap-3 text-xs">
                <span className="text-[var(--text-muted)]">Require HTTP Origin header</span>
                <input
                  type="checkbox"
                  checked={requireOrigin}
                  onChange={(e) => setRequireOrigin(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-3 text-xs">
                <span className="text-[var(--text-muted)]">Expose GitHub issue number to reporter</span>
                <input
                  type="checkbox"
                  checked={exposeIssueNumber}
                  onChange={(e) => setExposeIssueNumber(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-3 text-xs">
                <span className="text-[var(--text-muted)]">Expose GitHub issue URL to reporter</span>
                <input
                  type="checkbox"
                  checked={exposeIssueUrl}
                  onChange={(e) => setExposeIssueUrl(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border)] bg-[var(--bg-subtle)] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--bg)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              {submitting ? 'Creating…' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
