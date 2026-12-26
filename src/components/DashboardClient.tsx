'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Globe, Lock, Plus, Search, ShieldCheck } from 'lucide-react';
import type { ProjectRecord } from '@/lib/serverApi';
import { ProjectDrawer } from './ProjectDrawer';

interface DashboardClientProps {
  initialProjects: ProjectRecord[];
}

export function DashboardClient({ initialProjects }: DashboardClientProps) {
  const [projects, setProjects] = useState<ProjectRecord[]>(initialProjects);
  const [query, setQuery] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);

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

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Connect any website directly to a private GitHub repository with zero env edits.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-sm font-medium text-white shadow-sm transition hover:bg-[var(--accent-hover)]"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <Lock className="h-3.5 w-3.5" /> Connected Projects
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight">{projects.length}</p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <Globe className="h-3.5 w-3.5" /> Allowed Origins
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight">{totalOrigins}</p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <ShieldCheck className="h-3.5 w-3.5" /> Hardened Projects
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight">
            {protectedCount}/{projects.length}
          </p>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
        <Search className="h-4 w-4 text-[var(--text-muted)]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search projects by key, name, or repository…"
          className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-muted)]"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center">
          <p className="text-sm font-medium">No projects found</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Connect your first website to generate a project key and copy-paste snippet.
          </p>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-3.5 w-3.5" /> New Project
          </button>
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Repository</th>
                  <th className="px-4 py-3">Origins</th>
                  <th className="px-4 py-3">Privacy</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((project) => (
                  <tr key={project.projectKey} className="transition hover:bg-[var(--surface-muted)]/60">
                    <td className="px-4 py-3.5">
                      <div className="font-medium">{project.displayName || project.repo}</div>
                      <div className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">
                        {project.projectKey}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[var(--text-muted)]">
                      {project.owner}/{project.repo}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-xs">
                        {project.allowedOrigins.length} origin
                        {project.allowedOrigins.length === 1 ? '' : 's'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {!project.exposeIssueUrl && !project.exposeIssueNumber ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success)]/12 px-2 py-0.5 text-[11px] font-medium text-[var(--success)]">
                          <Lock className="h-3 w-3" /> Private
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                          Public URL
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/dashboard/${encodeURIComponent(project.projectKey)}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium transition hover:border-[var(--accent)]"
                      >
                        Manage <ArrowUpRight className="h-3.5 w-3.5" />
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
      />
    </main>
  );
}
