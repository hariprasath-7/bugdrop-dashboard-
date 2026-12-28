'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Check,
  Copy,
  Lock,
  Plus,
  Search,
} from 'lucide-react';
import type { ProjectRecord } from '@/lib/serverApi';
import { ProjectDrawer } from './ProjectDrawer';

interface DashboardClientProps {
  initialProjects: ProjectRecord[];
  initialSetup?: { projectKey?: string; origin?: string } | null;
}

export function DashboardClient({ initialProjects, initialSetup }: DashboardClientProps) {
  const [projects, setProjects] = useState<ProjectRecord[]>(initialProjects);
  const [query, setQuery] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(Boolean(initialSetup));
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.projectKey.toLowerCase().includes(q) ||
        (p.displayName ?? '').toLowerCase().includes(q) ||
        `${p.owner}/${p.repo}`.toLowerCase().includes(q),
    );
  }, [projects, query]);

  const totalOrigins = projects.reduce((sum, p) => sum + p.allowedOrigins.length, 0);
  const protectedCount = projects.filter((p) => p.requireOrigin && !p.exposeIssueUrl).length;

  const copyProjectKey = async (key: string) => {
    await navigator.clipboard.writeText(key);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--text)]">
            Projects
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Connect websites to private GitHub repositories and manage origins live.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
          style={{ boxShadow: 'var(--shadow-button)' }}
        >
          <Plus className="h-3.5 w-3.5" />
          New Project
        </button>
      </div>

      {/* Quiet hairline metric strip (no heavy KPI boxes) */}
      <div className="mt-7 grid grid-cols-3 divide-x divide-[var(--border)] border-y border-[var(--border)] py-4">
        <div className="pr-4 sm:pr-6">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">Connected</p>
          <p className="bd-tabular mt-1 text-xl font-semibold tracking-[-0.02em] text-[var(--text)]">
            {projects.length}
          </p>
        </div>
        <div className="px-4 sm:px-6">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">Allowed origins</p>
          <p className="bd-tabular mt-1 text-xl font-semibold tracking-[-0.02em] text-[var(--text)]">
            {totalOrigins}
          </p>
        </div>
        <div className="pl-4 sm:pl-6">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">Hardened</p>
          <p className="bd-tabular mt-1 text-xl font-semibold tracking-[-0.02em] text-[var(--text)]">
            {protectedCount}
            <span className="text-sm font-normal text-[var(--text-muted)]">/{projects.length}</span>
          </p>
        </div>
      </div>

      {/* Search toolbar */}
      <div className="mt-6 flex items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 transition focus-within:border-[var(--accent-border)]">
          <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by project key, name, or owner/repo…"
            className="w-full bg-transparent text-xs outline-none placeholder:text-[var(--text-muted)] sm:text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              Clear
            </button>
          )}
        </div>
        <span className="bd-tabular hidden text-xs text-[var(--text-muted)] sm:inline">
          {filtered.length} result{filtered.length === 1 ? '' : 's'}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-14 text-center">
          <p className="text-sm font-semibold text-[var(--text)]">
            {query ? 'No matching projects' : 'No projects connected yet'}
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[var(--text-muted)]">
            {query
              ? 'Try clearing your filter or searching with another repository name.'
              : 'Connect your first private GitHub repository to generate a project key and copy-paste snippet.'}
          </p>
          {!query && (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="mt-5 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-3.5 w-3.5" /> Connect Repository
            </button>
          )}
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-[13px]">
              <thead className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[11px] font-medium text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Project</th>
                  <th className="px-4 py-2.5 font-medium">Repository</th>
                  <th className="px-4 py-2.5 font-medium">Origins</th>
                  <th className="px-4 py-2.5 font-medium">Privacy</th>
                  <th className="px-4 py-2.5 text-right font-medium">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((project) => (
                  <tr
                    key={project.projectKey}
                    className="group transition hover:bg-[var(--surface-hover)]"
                  >
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/dashboard/${encodeURIComponent(project.projectKey)}`}
                        className="font-medium text-[var(--text)] transition hover:text-[var(--accent)]"
                      >
                        {project.displayName || project.repo}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          {project.projectKey}
                        </span>
                        <button
                          type="button"
                          onClick={() => void copyProjectKey(project.projectKey)}
                          aria-label={`Copy ${project.projectKey}`}
                          title="Copy projectKey"
                          className="inline-flex h-4 w-4 items-center justify-center rounded text-[var(--text-muted)] opacity-0 transition hover:text-[var(--text)] focus:opacity-100 group-hover:opacity-100"
                        >
                          {copiedKey === project.projectKey ? (
                            <Check className="h-3 w-3 text-[var(--success)]" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[var(--text-secondary)]">
                      {project.owner}/{project.repo}
                    </td>
                    <td className="bd-tabular px-4 py-3.5 text-xs text-[var(--text-muted)]">
                      {project.allowedOrigins.length} domain
                      {project.allowedOrigins.length === 1 ? '' : 's'}
                    </td>
                    <td className="px-4 py-3.5">
                      {!project.exposeIssueUrl && !project.exposeIssueNumber ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--success-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--success)]">
                          <Lock className="h-2.5 w-2.5" /> Private
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--warning-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--warning)]">
                          Exposed URL
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/dashboard/${encodeURIComponent(project.projectKey)}`}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                      >
                        Open
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ProjectDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onCreated={(project) => setProjects((prev) => [project, ...prev])}
        initialProjectKey={initialSetup?.projectKey}
        initialOrigin={initialSetup?.origin}
      />
    </main>
  );
}
