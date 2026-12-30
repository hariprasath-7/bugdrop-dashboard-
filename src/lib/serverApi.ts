export interface ProjectNotifications {
  enabled: boolean;
  githubUsers: string[];
  minSeverity: 'low' | 'medium' | 'high' | 'critical';
}

export interface ProjectRecord {
  id: string;
  projectKey: string;
  ownerUserId: string | null;
  ownerGithubLogin?: string | null;
  displayName: string | null;
  owner: string;
  repo: string;
  installationId: number | null;
  allowedOrigins: string[];
  requireOrigin: boolean;
  assetsBranch: string;
  storage: 'github-branch' | 's3';
  exposeIssueUrl: boolean;
  exposeIssueNumber: boolean;
  titlePrefix: string | null;
  labels: { base: string[]; autoCreate: boolean };
  rateLimit: { windowMs?: number; perIp?: number; perProject?: number };
  turnstile: { enabled: boolean; secretEnv?: string };
  notifications?: ProjectNotifications;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReportLogEntry {
  id: string;
  projectKey: string;
  title: string;
  category: string;
  severity: string;
  issueNumber: number | null;
  screenshotCount: number;
  pageUrl: string | null;
  reporterName: string | null;
  reporterEmail: string | null;
  createdAt: string;
}

export interface BugDropUser {
  id: string;
  githubUserId: number;
  githubLogin: string;
  avatarUrl: string | null;
  email: string | null;
}

export class ServerApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ServerApiError';
  }
}

function getConfig() {
  const baseUrl = (process.env.BUGDROP_SERVER_URL ?? '').trim().replace(/\/+$/, '');
  const apiKey = (process.env.BUGDROP_ADMIN_API_KEY ?? '').trim();
  if (!baseUrl || !apiKey) {
    throw new Error('BUGDROP_SERVER_URL and BUGDROP_ADMIN_API_KEY must be configured.');
  }
  return { baseUrl, apiKey };
}

async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const { baseUrl, apiKey } = getConfig();
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...(init?.headers ?? {}),
    },
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new ServerApiError(data.error || `Request failed (${res.status})`, res.status);
  }
  return data;
}

export async function syncGitHubUser(input: {
  githubUserId: number;
  githubLogin: string;
  avatarUrl?: string | null;
  email?: string | null;
}): Promise<BugDropUser> {
  const data = await adminFetch<{ user: BugDropUser }>('/v1/admin/users/sync', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.user;
}

export async function listAllProjects(): Promise<ProjectRecord[]> {
  const data = await adminFetch<{ projects: ProjectRecord[] }>('/v1/admin/projects');
  return data.projects;
}

export async function getProject(projectKey: string): Promise<ProjectRecord | null> {
  try {
    const data = await adminFetch<{ project: ProjectRecord }>(
      `/v1/admin/projects/${encodeURIComponent(projectKey)}`,
    );
    return data.project;
  } catch (err) {
    if (err instanceof ServerApiError && err.status === 404) return null;
    throw err;
  }
}

export async function createProject(payload: Record<string, unknown>): Promise<ProjectRecord> {
  const data = await adminFetch<{ project: ProjectRecord }>('/v1/admin/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.project;
}

export interface UpdateProjectResult {
  project: ProjectRecord;
  warnings?: string[];
  invalidNotifyUsers?: string[];
}

export async function updateProjectWithMeta(
  projectKey: string,
  payload: Record<string, unknown>,
): Promise<UpdateProjectResult> {
  const data = await adminFetch<UpdateProjectResult>(
    `/v1/admin/projects/${encodeURIComponent(projectKey)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return {
    project: data.project,
    ...(data.warnings && data.warnings.length > 0 ? { warnings: data.warnings } : {}),
    ...(data.invalidNotifyUsers && data.invalidNotifyUsers.length > 0
      ? { invalidNotifyUsers: data.invalidNotifyUsers }
      : {}),
  };
}

export async function updateProject(
  projectKey: string,
  payload: Record<string, unknown>,
): Promise<ProjectRecord> {
  const result = await updateProjectWithMeta(projectKey, payload);
  return result.project;
}

export async function deleteProject(projectKey: string): Promise<void> {
  await adminFetch(`/v1/admin/projects/${encodeURIComponent(projectKey)}`, {
    method: 'DELETE',
  });
}

export async function listProjectReports(projectKey: string, limit = 50): Promise<ReportLogEntry[]> {
  const data = await adminFetch<{ reports: ReportLogEntry[] }>(
    `/v1/admin/projects/${encodeURIComponent(projectKey)}/reports?limit=${limit}`,
  );
  return data.reports;
}
