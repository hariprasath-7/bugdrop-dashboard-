'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, Copy, Save, Send, Sparkles, Trash2 } from 'lucide-react';
import type { ProjectRecord, ReportLogEntry } from '@/lib/serverApi';

interface ProjectDetailClientProps {
  initialProject: ProjectRecord;
  initialReports: ReportLogEntry[];
  serverUrl: string;
}

export function ProjectDetailClient({
  initialProject,
  initialReports,
  serverUrl,
}: ProjectDetailClientProps) {
  const router = useRouter();
  const [project, setProject] = useState(initialProject);
  const [reports, setReports] = useState(initialReports);

  const [displayName, setDisplayName] = useState(project.displayName ?? '');
  const [originsText, setOriginsText] = useState(project.allowedOrigins.join('\n'));
  const [titlePrefix, setTitlePrefix] = useState(project.titlePrefix ?? '');
  const [baseLabels, setBaseLabels] = useState(project.labels.base.join(', '));
  const [requireOrigin, setRequireOrigin] = useState(project.requireOrigin);
  const [exposeIssueNumber, setExposeIssueNumber] = useState(project.exposeIssueNumber);
  const [exposeIssueUrl, setExposeIssueUrl] = useState(project.exposeIssueUrl);

  const [snippetTab, setSnippetTab] = useState<'react' | 'html' | 'vanilla'>('react');
  const [snippetPosition, setSnippetPosition] = useState<'bottom-left' | 'bottom-right' | 'left' | 'right'>('bottom-left');
  const [snippetTheme, setSnippetTheme] = useState<'auto' | 'light' | 'dark'>('auto');
  const [copied, setCopied] = useState<'install' | 'code' | 'ai' | null>(null);

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const installCmd =
    snippetTab === 'react'
      ? 'npm install @bugdrop-js/react'
      : snippetTab === 'vanilla'
        ? 'npm install @bugdrop-js/vanilla'
        : null;

  const snippetCode =
    snippetTab === 'react'
      ? `import { BugDrop } from '@bugdrop-js/react';

export function App() {
  return (
    <>
      <BugDrop
        endpoint="${serverUrl}"
        projectKey="${project.projectKey}"
        position="${snippetPosition}"
        theme="${snippetTheme}"
      />
      <YourApp />
    </>
  );
}`
      : snippetTab === 'html'
        ? `<script
  src="https://unpkg.com/@bugdrop-js/vanilla/dist/bugdrop.global.js"
  data-endpoint="${serverUrl}"
  data-project-key="${project.projectKey}"
  data-position="${snippetPosition}"
  data-theme="${snippetTheme}"
  defer
></script>`
        : `import { initBugDrop } from '@bugdrop-js/vanilla';

const bugdrop = initBugDrop({
  endpoint: '${serverUrl}',
  projectKey: '${project.projectKey}',
  position: '${snippetPosition}',
  theme: '${snippetTheme}',
});

// Optional: bugdrop.open(), bugdrop.close(), bugdrop.destroy();`;

  const aiPrompt =
    snippetTab === 'react'
      ? `Add BugDrop bug reporting to this React/Next.js app:\n1. Install \`@bugdrop-js/react\`.\n2. Mount <BugDrop endpoint="${serverUrl}" projectKey="${project.projectKey}" position="${snippetPosition}" theme="${snippetTheme}" excludePaths={['/login', '/auth/*']} /> once at the root (in Next.js App Router, add it inside app/layout.tsx).\n3. Do not add any GitHub tokens or secrets to frontend code.`
      : snippetTab === 'html'
        ? `Add BugDrop bug reporting to this HTML website by placing this script tag right before </body> (no npm install needed):\n\n<script\n  src="https://unpkg.com/@bugdrop-js/vanilla/dist/bugdrop.global.js"\n  data-endpoint="${serverUrl}"\n  data-project-key="${project.projectKey}"\n  data-position="${snippetPosition}"\n  data-theme="${snippetTheme}"\n  data-exclude-paths="/login,/auth/*"\n  defer\n></script>`
        : `Add BugDrop bug reporting to this app:\n1. Install \`@bugdrop-js/vanilla\`.\n2. Initialize \`initBugDrop({ endpoint: '${serverUrl}', projectKey: '${project.projectKey}', position: '${snippetPosition}', theme: '${snippetTheme}', excludePaths: ['/login', '/auth/*'] })\` once on mount and call \`destroy()\` on unmount.\n3. Do not add any GitHub tokens or secrets to frontend code.`;

  const copyText = async (kind: 'install' | 'code' | 'ai', text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(kind);
    setTimeout(() => setCopied(null), 1600);
  };

  const handleSendTest = async () => {
    setTesting(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.projectKey)}/test`, {
        method: 'POST',
      });
      const data = (await res.json()) as { ok?: boolean; id?: string | null; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not send test issue');
      setMessage(
        `Test issue sent${data.id ? ` (${data.id})` : ''}! Check ${project.owner}/${project.repo} → Issues.`,
      );
      const repRes = await fetch(`/api/projects/${encodeURIComponent(project.projectKey)}/reports`);
      if (repRes.ok) {
        const repData = (await repRes.json()) as { reports?: ReportLogEntry[] };
        if (repData.reports) setReports(repData.reports);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send test issue');
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const allowedOrigins = originsText
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch(`/api/projects/${encodeURIComponent(project.projectKey)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: displayName.trim() || null,
          allowedOrigins,
          titlePrefix: titlePrefix.trim() || null,
          requireOrigin,
          exposeIssueNumber,
          exposeIssueUrl,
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
      if (!res.ok || !data.project) throw new Error(data.error || 'Update failed');
      setProject(data.project);
      setMessage('Saved — changes are live immediately.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete project "${project.projectKey}"? Existing GitHub issues stay safe.`)) {
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.projectKey)}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Delete failed');
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project');
      setDeleting(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to projects
      </Link>

      <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {project.displayName || project.repo}
          </h1>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
            {project.projectKey} · {project.owner}/{project.repo}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSendTest()}
            disabled={testing}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text)] transition hover:border-[var(--accent)] disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5 text-[var(--accent)]" />
            {testing ? 'Sending test…' : 'Send Test Issue'}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--danger)]/40 px-3 text-xs font-medium text-[var(--danger)] transition hover:bg-[var(--danger)]/10 disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {deleting ? 'Deleting…' : 'Delete Project'}
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
        <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-3">
          <h2 className="text-sm font-semibold">Project Settings</h2>

          {error && (
            <div className="rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-lg border border-[var(--success)]/40 bg-[var(--success)]/10 px-3 py-2 text-xs text-[var(--success)]">
              {message}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Display Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Issue Title Prefix</label>
                <input
                  type="text"
                  value={titlePrefix}
                  onChange={(e) => setTitlePrefix(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">Allowed Origins (one per line)</label>
              <textarea
                rows={3}
                value={originsText}
                onChange={(e) => setOriginsText(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">Base Labels (comma-separated)</label>
              <input
                type="text"
                value={baseLabels}
                onChange={(e) => setBaseLabels(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <label className="flex cursor-pointer items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">Require HTTP Origin header</span>
                <input
                  type="checkbox"
                  checked={requireOrigin}
                  onChange={(e) => setRequireOrigin(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">Expose GitHub issue number</span>
                <input
                  type="checkbox"
                  checked={exposeIssueNumber}
                  onChange={(e) => setExposeIssueNumber(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">Expose GitHub issue URL</span>
                <input
                  type="checkbox"
                  checked={exposeIssueUrl}
                  onChange={(e) => setExposeIssueUrl(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </form>
        </section>

        <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold">Install Snippet</h2>

          <div
            role="tablist"
            aria-label="Framework snippet"
            className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1 text-xs"
          >
            {(
              [
                { id: 'react', label: 'React / Next.js' },
                { id: 'html', label: 'HTML / Script' },
                { id: 'vanilla', label: 'Vanilla JS' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={snippetTab === tab.id}
                onClick={() => {
                  setSnippetTab(tab.id);
                  setCopied(null);
                }}
                className={`rounded-md px-2 py-1.5 font-medium transition ${
                  snippetTab === tab.id
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {installCmd && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs">
              <span className="truncate">{installCmd}</span>
              <button
                type="button"
                onClick={() => void copyText('install', installCmd)}
                className="shrink-0 text-[var(--text-muted)] hover:text-[var(--text)]"
                aria-label="Copy install command"
              >
                {copied === 'install' ? <Check className="h-3.5 w-3.5 text-[var(--success)]" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <select
              value={snippetPosition}
              onChange={(e) => setSnippetPosition(e.target.value as typeof snippetPosition)}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs outline-none"
            >
              <option value="bottom-left">Bottom left</option>
              <option value="bottom-right">Bottom right</option>
              <option value="left">Left middle</option>
              <option value="right">Right middle</option>
            </select>
            <select
              value={snippetTheme}
              onChange={(e) => setSnippetTheme(e.target.value as typeof snippetTheme)}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs outline-none"
            >
              <option value="auto">Theme: Auto</option>
              <option value="light">Theme: Light</option>
              <option value="dark">Theme: Dark</option>
            </select>
          </div>

          <div className="relative">
            <pre className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-[11px] leading-relaxed">
              {snippetCode}
            </pre>
            <button
              type="button"
              onClick={() => void copyText('code', snippetCode)}
              className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-medium hover:border-[var(--accent)]"
            >
              {copied === 'code' ? (
                <>
                  <Check className="h-3 w-3 text-[var(--success)]" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Copy
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => void copyText('ai', aiPrompt)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-3 py-2 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)]/15"
          >
            {copied === 'ai' ? (
              <>
                <Check className="h-3.5 w-3.5" /> AI prompt copied — paste into your editor!
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" /> Copy AI Setup Prompt
              </>
            )}
          </button>
        </section>
      </div>

      <section className="mt-6 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="border-b border-[var(--border)] px-5 py-3.5">
          <h2 className="text-sm font-semibold">Recent Reports ({reports.length})</h2>
        </div>
        {reports.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-[var(--text-muted)]">
            No reports logged yet. New submissions will appear here automatically.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-2.5">Report</th>
                  <th className="px-5 py-2.5">Type / Severity</th>
                  <th className="px-5 py-2.5">Issue</th>
                  <th className="px-5 py-2.5">Screenshots</th>
                  <th className="px-5 py-2.5">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {reports.map((report) => (
                  <tr key={report.id}>
                    <td className="px-5 py-3">
                      <div className="font-medium text-[var(--text)]">{report.title}</div>
                      <div className="font-mono text-[11px] text-[var(--text-muted)]">{report.id}</div>
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5">
                        {report.category}
                      </span>{' '}
                      <span className="text-[var(--text-muted)]">{report.severity}</span>
                    </td>
                    <td className="px-5 py-3 font-mono text-[var(--text-muted)]">
                      {report.issueNumber ? `#${report.issueNumber}` : '—'}
                    </td>
                    <td className="px-5 py-3">{report.screenshotCount}</td>
                    <td className="px-5 py-3 text-[var(--text-muted)]">
                      {new Date(report.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
