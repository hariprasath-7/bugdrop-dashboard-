'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Check,
  Copy,
  Image as ImageIcon,
  Lock,
  Save,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ProjectNotifications, ProjectRecord, ReportLogEntry } from '@/lib/serverApi';

interface ProjectDetailClientProps {
  initialProject: ProjectRecord;
  initialReports: ReportLogEntry[];
  serverUrl: string;
  pendingOrigin?: string | null;
}

const SEVERITY_STYLE: Record<string, string> = {
  critical: 'bg-[var(--danger-soft)] text-[var(--danger)]',
  high: 'bg-[var(--warning-soft)] text-[var(--warning)]',
  medium: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  low: 'bg-[var(--surface-muted)] text-[var(--text-muted)]',
};

export function ProjectDetailClient({
  initialProject,
  initialReports,
  serverUrl,
  pendingOrigin,
}: ProjectDetailClientProps) {
  const router = useRouter();
  const [project, setProject] = useState(initialProject);
  const [reports, setReports] = useState(initialReports);
  const [approvingOrigin, setApprovingOrigin] = useState(false);
  const [dismissedPendingOrigin, setDismissedPendingOrigin] = useState(false);

  const [displayName, setDisplayName] = useState(project.displayName ?? '');
  const [originsText, setOriginsText] = useState(project.allowedOrigins.join('\n'));
  const [titlePrefix, setTitlePrefix] = useState(project.titlePrefix ?? '');
  const [baseLabels, setBaseLabels] = useState(project.labels.base.join(', '));
  const [requireOrigin, setRequireOrigin] = useState(project.requireOrigin);
  const [exposeIssueNumber, setExposeIssueNumber] = useState(project.exposeIssueNumber);
  const [exposeIssueUrl, setExposeIssueUrl] = useState(project.exposeIssueUrl);
  const [notifyEnabled, setNotifyEnabled] = useState(project.notifications?.enabled ?? true);
  const [notifyUsersText, setNotifyUsersText] = useState(
    (project.notifications?.githubUsers ?? []).join(', '),
  );
  const [notifyMinSeverity, setNotifyMinSeverity] = useState<ProjectNotifications['minSeverity']>(
    project.notifications?.minSeverity ?? 'low',
  );
  const [notifyWarnings, setNotifyWarnings] = useState<string[]>([]);

  const [snippetTab, setSnippetTab] = useState<'react' | 'html' | 'vanilla'>('react');
  const [snippetPosition, setSnippetPosition] = useState<'bottom-left' | 'bottom-right' | 'left' | 'right'>('bottom-left');
  const [snippetTheme, setSnippetTheme] = useState<'auto' | 'light' | 'dark'>('auto');
  const [copied, setCopied] = useState<'install' | 'code' | 'ai' | 'key' | null>(null);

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
      <YourApp />
      <BugDrop
        endpoint="${serverUrl}"
        projectKey="${project.projectKey}"
        position="${snippetPosition}"
        theme="${snippetTheme}"
        excludePaths={['/login', '/auth/*']}
      />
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
  data-exclude-paths="/login,/auth/*"
  defer
></script>`
        : `import { initBugDrop } from '@bugdrop-js/vanilla';

const bugdrop = initBugDrop({
  endpoint: '${serverUrl}',
  projectKey: '${project.projectKey}',
  position: '${snippetPosition}',
  theme: '${snippetTheme}',
  excludePaths: ['/login', '/auth/*'],
});

// Call bugdrop.destroy() on unmount`;

  const aiPrompt =
    snippetTab === 'react'
      ? `Add BugDrop bug reporting to this React/Next.js app:\n1. Install \`@bugdrop-js/react\`.\n2. Mount <BugDrop endpoint="${serverUrl}" projectKey="${project.projectKey}" position="${snippetPosition}" theme="${snippetTheme}" excludePaths={['/login', '/auth/*']} /> once at the root (in Next.js App Router, add it inside app/layout.tsx).\n3. Do not add any GitHub tokens or secrets to frontend code.`
      : snippetTab === 'html'
        ? `Add BugDrop bug reporting to this HTML website by placing this script tag right before </body> (no npm install needed):\n\n<script\n  src="https://unpkg.com/@bugdrop-js/vanilla/dist/bugdrop.global.js"\n  data-endpoint="${serverUrl}"\n  data-project-key="${project.projectKey}"\n  data-position="${snippetPosition}"\n  data-theme="${snippetTheme}"\n  data-exclude-paths="/login,/auth/*"\n  defer\n></script>`
        : `Add BugDrop bug reporting to this app:\n1. Install \`@bugdrop-js/vanilla\`.\n2. Initialize \`initBugDrop({ endpoint: '${serverUrl}', projectKey: '${project.projectKey}', position: '${snippetPosition}', theme: '${snippetTheme}', excludePaths: ['/login', '/auth/*'] })\` once on mount and call \`destroy()\` on unmount.\n3. Do not add any GitHub tokens or secrets to frontend code.`;

  const copyText = async (kind: 'install' | 'code' | 'ai' | 'key', text: string) => {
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
        `Test issue sent${data.id ? ` (${data.id})` : ''}. Check ${project.owner}/${project.repo} → Issues.`,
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

  const handleApproveOrigin = async () => {
    if (!pendingOrigin) return;
    setApprovingOrigin(true);
    setMessage(null);
    setError(null);
    try {
      const nextOrigins = Array.from(new Set([...project.allowedOrigins, pendingOrigin]));
      const res = await fetch(`/api/projects/${encodeURIComponent(project.projectKey)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allowedOrigins: nextOrigins }),
      });
      const data = (await res.json()) as { project?: ProjectRecord; error?: string };
      if (!res.ok || !data.project) throw new Error(data.error || 'Failed to approve origin');
      setProject(data.project);
      setOriginsText(data.project.allowedOrigins.join('\n'));
      setDismissedPendingOrigin(true);
      setMessage(`Origin "${pendingOrigin}" authorized and live immediately.`);
      router.replace(`/dashboard/${encodeURIComponent(project.projectKey)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve origin');
    } finally {
      setApprovingOrigin(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    setNotifyWarnings([]);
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
          notifications: {
            enabled: notifyEnabled,
            githubUsers: notifyUsersText
              .split(/[\n,]+/)
              .map((u) => u.trim().replace(/^@+/, ''))
              .filter(Boolean),
            minSeverity: notifyMinSeverity,
          },
        }),
      });
      const data = (await res.json()) as {
        project?: ProjectRecord;
        warnings?: string[];
        error?: string;
      };
      if (!res.ok || !data.project) throw new Error(data.error || 'Update failed');
      setProject(data.project);
      if (data.project.notifications) {
        setNotifyEnabled(data.project.notifications.enabled);
        setNotifyUsersText(data.project.notifications.githubUsers.join(', '));
        setNotifyMinSeverity(data.project.notifications.minSeverity);
      }
      setNotifyWarnings(data.warnings ?? []);
      setMessage('Settings saved and live immediately.');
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
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Projects
      </Link>

      <div className="mt-4 flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--text)]">
              {project.displayName || project.repo}
            </h1>
            {!project.exposeIssueUrl && !project.exposeIssueNumber && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--success)]">
                <Lock className="h-2.5 w-2.5" /> Private
              </span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
            <button
              type="button"
              onClick={() => void copyText('key', project.projectKey)}
              className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)]"
            >
              {project.projectKey}
              {copied === 'key' ? (
                <Check className="h-2.5 w-2.5 text-[var(--success)]" />
              ) : (
                <Copy className="h-2.5 w-2.5 text-[var(--text-muted)]" />
              )}
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[11px]">
              {project.owner}/{project.repo}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSendTest()}
            disabled={testing}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text)] transition hover:border-[var(--border-strong)] disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5 text-[var(--accent)]" />
            {testing ? 'Sending test…' : 'Send Test Issue'}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--danger)]/30 px-3 text-xs font-medium text-[var(--danger)] transition hover:bg-[var(--danger-soft)] disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>

      {pendingOrigin &&
        !dismissedPendingOrigin &&
        !project.allowedOrigins.some(
          (o) => o.replace(/\/+$/, '').toLowerCase() === pendingOrigin.replace(/\/+$/, '').toLowerCase(),
        ) && (
          <div
            role="region"
            aria-label="Authorize origin"
            className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3.5 sm:flex-row sm:items-center"
          >
            <div className="space-y-0.5 text-xs">
              <p className="font-semibold text-[var(--text)]">Authorize new origin?</p>
              <p className="text-[var(--text-secondary)]">
                Allow{' '}
                <code className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[11px]">
                  {pendingOrigin}
                </code>{' '}
                to send reports to <strong className="text-[var(--text)]">{project.projectKey}</strong>.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setDismissedPendingOrigin(true)}
                className="inline-flex h-8 items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)]"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={() => void handleApproveOrigin()}
                disabled={approvingOrigin}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" />
                {approvingOrigin ? 'Authorizing…' : 'Approve origin'}
              </button>
            </div>
          </div>
        )}

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]"
        >
          {error}
        </div>
      )}
      {message && (
        <div
          role="status"
          className="mt-5 rounded-lg border border-[var(--success)]/30 bg-[var(--success-soft)] px-3.5 py-2.5 text-xs text-[var(--success)]"
        >
          {message}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Settings panel */}
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-7">
          <h2 className="text-sm font-semibold tracking-[-0.01em] text-[var(--text)]">
            Configuration
          </h2>

          <form onSubmit={handleSave} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Display name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none transition focus:border-[var(--accent-border)]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Issue title prefix
                </label>
                <input
                  type="text"
                  value={titlePrefix}
                  onChange={(e) => setTitlePrefix(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none transition focus:border-[var(--accent-border)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                Allowed origins (one per line)
              </label>
              <textarea
                rows={3}
                value={originsText}
                onChange={(e) => setOriginsText(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs outline-none transition focus:border-[var(--accent-border)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                Base labels (comma-separated)
              </label>
              <input
                type="text"
                value={baseLabels}
                onChange={(e) => setBaseLabels(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none transition focus:border-[var(--accent-border)]"
              />
            </div>

            <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/60">
              <label className="flex cursor-pointer items-center justify-between px-3.5 py-2.5 text-xs">
                <span className="text-[var(--text-secondary)]">Require HTTP Origin header</span>
                <input
                  type="checkbox"
                  checked={requireOrigin}
                  onChange={(e) => setRequireOrigin(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between px-3.5 py-2.5 text-xs">
                <span className="text-[var(--text-secondary)]">Expose GitHub issue number</span>
                <input
                  type="checkbox"
                  checked={exposeIssueNumber}
                  onChange={(e) => setExposeIssueNumber(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between px-3.5 py-2.5 text-xs">
                <span className="text-[var(--text-secondary)]">Expose GitHub issue URL</span>
                <input
                  type="checkbox"
                  checked={exposeIssueUrl}
                  onChange={(e) => setExposeIssueUrl(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
            </div>

            <div className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/60 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Bell className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span className="text-xs font-semibold text-[var(--text)]">
                    GitHub notifications
                  </span>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span>{notifyEnabled ? 'Enabled' : 'Off'}</span>
                  <input
                    type="checkbox"
                    checked={notifyEnabled}
                    onChange={(e) => {
                      setNotifyEnabled(e.target.checked);
                      if (!e.target.checked) setNotifyWarnings([]);
                    }}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </label>
              </div>

              {notifyEnabled && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1 sm:col-span-2">
                    <label
                      htmlFor="notify-github-users"
                      className="text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      GitHub usernames (comma-separated, optional)
                    </label>
                    <input
                      id="notify-github-users"
                      type="text"
                      value={notifyUsersText}
                      onChange={(e) => setNotifyUsersText(e.target.value)}
                      placeholder={
                        project.ownerGithubLogin
                          ? `Default: ${project.ownerGithubLogin}`
                          : 'e.g. alice, bob'
                      }
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-mono text-xs outline-none transition focus:border-[var(--accent-border)]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="notify-min-severity"
                      className="text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      Minimum severity
                    </label>
                    <select
                      id="notify-min-severity"
                      value={notifyMinSeverity}
                      onChange={(e) =>
                        setNotifyMinSeverity(e.target.value as ProjectNotifications['minSeverity'])
                      }
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] outline-none transition focus:border-[var(--accent-border)]"
                    >
                      <option value="low">All (low+)</option>
                      <option value="medium">Medium+</option>
                      <option value="high">High+</option>
                      <option value="critical">Critical only</option>
                    </select>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] sm:col-span-3">
                    Auto-assigns and <code className="font-mono">@mentions</code> recipients on new
                    issues.{' '}
                    {project.ownerGithubLogin ? (
                      <>
                        Leave blank to notify{' '}
                        <code className="font-mono text-[var(--text-secondary)]">
                          @{project.ownerGithubLogin}
                        </code>
                        .
                      </>
                    ) : (
                      'Add usernames explicitly for org repos.'
                    )}{' '}
                    Non-collaborators still receive an <code className="font-mono">@mention</code>{' '}
                    without blocking issue creation.
                  </p>
                  {notifyWarnings.length > 0 && (
                    <div
                      role="status"
                      className="flex items-start gap-2 rounded-lg border border-[var(--warning)]/30 bg-[var(--warning-soft)] px-3 py-2 text-[11px] text-[var(--warning)] sm:col-span-3"
                    >
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <div className="space-y-0.5">
                        {notifyWarnings.map((warning, i) => (
                          <p key={i}>{warning}</p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
              style={{ boxShadow: 'var(--shadow-button)' }}
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </form>
        </section>

        {/* Snippet panel */}
        <section className="space-y-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold tracking-[-0.01em] text-[var(--text)]">
            Install snippet
          </h2>

          <div
            role="tablist"
            aria-label="Framework snippet"
            className="grid grid-cols-3 gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 text-[11px]"
          >
            {(
              [
                { id: 'react', label: 'React / Next' },
                { id: 'html', label: 'HTML tag' },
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
                    ? 'bg-[var(--surface-elevated)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {installCmd && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-[11px] text-[var(--text-secondary)]">
              <span className="truncate">
                <span className="select-none text-[var(--text-muted)]">$ </span>
                {installCmd}
              </span>
              <button
                type="button"
                onClick={() => void copyText('install', installCmd)}
                className="shrink-0 text-[var(--text-muted)] hover:text-[var(--text)]"
                aria-label="Copy install command"
              >
                {copied === 'install' ? (
                  <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <select
              value={snippetPosition}
              onChange={(e) => setSnippetPosition(e.target.value as typeof snippetPosition)}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] outline-none transition focus:border-[var(--accent-border)]"
            >
              <option value="bottom-left">Bottom left</option>
              <option value="bottom-right">Bottom right</option>
              <option value="left">Left middle</option>
              <option value="right">Right middle</option>
            </select>
            <select
              value={snippetTheme}
              onChange={(e) => setSnippetTheme(e.target.value as typeof snippetTheme)}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] outline-none transition focus:border-[var(--accent-border)]"
            >
              <option value="auto">Theme: Auto</option>
              <option value="light">Theme: Light</option>
              <option value="dark">Theme: Dark</option>
            </select>
          </div>

          <div className="relative">
            <pre className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5 font-mono text-[11px] leading-relaxed text-[var(--text-secondary)]">
              {snippetCode}
            </pre>
            <button
              type="button"
              onClick={() => void copyText('code', snippetCode)}
              className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)]"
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
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent)] transition hover:opacity-90"
          >
            {copied === 'ai' ? (
              <>
                <Check className="h-3.5 w-3.5" /> Prompt copied — paste into your editor
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" /> Copy AI setup prompt
              </>
            )}
          </button>
        </section>
      </div>

      {/* Dense report log */}
      <section className="mt-6 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
          <h2 className="text-sm font-semibold tracking-[-0.01em] text-[var(--text)]">
            Recent reports
          </h2>
          <span className="bd-tabular font-mono text-[11px] text-[var(--text-muted)]">
            {reports.length} logged
          </span>
        </div>

        {reports.length === 0 ? (
          <div className="px-5 py-12 text-center text-xs text-[var(--text-muted)]">
            No reports logged yet. Click <strong className="text-[var(--text-secondary)]">Send Test Issue</strong> above to verify your connection.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[11px] font-medium text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Report</th>
                  <th className="px-5 py-2.5 font-medium">Category</th>
                  <th className="px-5 py-2.5 font-medium">Severity</th>
                  <th className="px-5 py-2.5 font-medium">Issue</th>
                  <th className="px-5 py-2.5 font-medium">Assets</th>
                  <th className="px-5 py-2.5 text-right font-medium">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {reports.map((report) => (
                  <tr key={report.id} className="transition hover:bg-[var(--surface-hover)]">
                    <td className="px-5 py-3">
                      <div className="font-medium text-[var(--text)]">{report.title}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                        {report.id}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                        {report.category}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          SEVERITY_STYLE[report.severity] ?? SEVERITY_STYLE.low
                        }`}
                      >
                        {report.severity}
                      </span>
                    </td>
                    <td className="bd-tabular px-5 py-3 font-mono text-[var(--text-secondary)]">
                      {report.issueNumber ? `#${report.issueNumber}` : '—'}
                    </td>
                    <td className="bd-tabular px-5 py-3 text-[var(--text-muted)]">
                      {report.screenshotCount > 0 ? (
                        <span className="inline-flex items-center gap-1">
                          <ImageIcon className="h-3 w-3" /> {report.screenshotCount}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="bd-tabular px-5 py-3 text-right font-mono text-[11px] text-[var(--text-muted)]">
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
