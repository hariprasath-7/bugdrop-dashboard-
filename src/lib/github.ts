export interface GitHubRepoOption {
  id: number;
  owner: string;
  repo: string;
  fullName: string;
  isPrivate: boolean;
  installationId: number;
  homepage: string | null;
}

export interface GitHubTokenSet {
  accessToken: string;
  expiresAt?: number;
  refreshToken?: string;
  refreshTokenExpiresAt?: number;
}

export class GitHubApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'GitHubApiError';
  }
}

interface GitHubTokenResponse {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  refresh_token_expires_in?: number;
  error?: string;
  error_description?: string;
}

function parseTokenSet(data: GitHubTokenResponse, fallbackMessage: string): GitHubTokenSet {
  if (!data.access_token) {
    throw new GitHubApiError(data.error_description || data.error || fallbackMessage, 401);
  }
  const nowSeconds = Math.floor(Date.now() / 1000);
  const expiresAt =
    typeof data.expires_in === 'number' && Number.isFinite(data.expires_in) && data.expires_in > 0
      ? nowSeconds + Math.floor(data.expires_in)
      : undefined;
  const refreshToken =
    typeof data.refresh_token === 'string' && data.refresh_token ? data.refresh_token : undefined;
  const refreshTokenExpiresAt =
    typeof data.refresh_token_expires_in === 'number' &&
    Number.isFinite(data.refresh_token_expires_in) &&
    data.refresh_token_expires_in > 0
      ? nowSeconds + Math.floor(data.refresh_token_expires_in)
      : undefined;

  return {
    accessToken: data.access_token,
    expiresAt,
    refreshToken,
    refreshTokenExpiresAt,
  };
}

async function parseGitHubErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as {
      message?: string;
      error_description?: string;
      error?: string;
    };
    const detail = body.message || body.error_description || body.error;
    if (detail) {
      return `${fallback} (${res.status}): ${detail}`;
    }
  } catch {
    // Non-JSON error body; keep status-only fallback.
  }
  return `${fallback} (${res.status})`;
}

function normalizeHomepageOrigin(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export async function exchangeGitHubCode(code: string): Promise<GitHubTokenSet> {
  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error('GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET must be configured.');
  }

  const res = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
    }),
  });

  if (!res.ok) {
    throw new GitHubApiError(
      await parseGitHubErrorMessage(res, 'GitHub token exchange failed'),
      res.status,
    );
  }

  const data = (await res.json()) as GitHubTokenResponse;
  return parseTokenSet(data, 'GitHub did not return an access token.');
}

export async function refreshGitHubToken(refreshToken: string): Promise<GitHubTokenSet> {
  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error('GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET must be configured.');
  }

  const res = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
  });

  if (!res.ok) {
    throw new GitHubApiError(
      await parseGitHubErrorMessage(res, 'GitHub token refresh failed'),
      res.status,
    );
  }

  const data = (await res.json()) as GitHubTokenResponse;
  return parseTokenSet(data, 'GitHub did not return a refreshed access token.');
}

export async function fetchGitHubUser(accessToken: string): Promise<{
  id: number;
  login: string;
  avatarUrl: string | null;
  email: string | null;
}> {
  const res = await fetch('https://api.github.com/user', {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${accessToken}`,
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });

  if (!res.ok) {
    throw new GitHubApiError(
      await parseGitHubErrorMessage(res, 'Failed to fetch GitHub profile'),
      res.status,
    );
  }

  const data = (await res.json()) as {
    id: number;
    login: string;
    avatar_url?: string | null;
    email?: string | null;
  };

  return {
    id: data.id,
    login: data.login,
    avatarUrl: data.avatar_url ?? null,
    email: data.email ?? null,
  };
}

export async function listInstalledRepos(accessToken: string): Promise<GitHubRepoOption[]> {
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${accessToken}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };

  const instRes = await fetch('https://api.github.com/user/installations?per_page=100', {
    headers,
    cache: 'no-store',
  });
  if (!instRes.ok) {
    throw new GitHubApiError(
      await parseGitHubErrorMessage(instRes, 'Failed to list GitHub App installations'),
      instRes.status,
    );
  }

  const instData = (await instRes.json()) as { installations?: Array<{ id: number }> };
  const installations = instData.installations ?? [];
  const results: GitHubRepoOption[] = [];

  for (const inst of installations) {
    const repoRes = await fetch(
      `https://api.github.com/user/installations/${inst.id}/repositories?per_page=100`,
      { headers, cache: 'no-store' },
    );
    if (!repoRes.ok) continue;

    const repoData = (await repoRes.json()) as {
      repositories?: Array<{
        id: number;
        name: string;
        full_name: string;
        private: boolean;
        homepage?: string | null;
        owner: { login: string };
      }>;
    };

    for (const r of repoData.repositories ?? []) {
      results.push({
        id: r.id,
        owner: r.owner.login,
        repo: r.name,
        fullName: r.full_name,
        isPrivate: r.private,
        installationId: inst.id,
        homepage: normalizeHomepageOrigin(r.homepage),
      });
    }
  }

  return results.sort((a, b) => a.fullName.localeCompare(b.fullName));
}
