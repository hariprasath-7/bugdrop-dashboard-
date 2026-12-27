import { NextResponse } from 'next/server';
import { getProject } from '@/lib/serverApi';
import { canAccessProject, getServerSession } from '@/lib/session';

function pickTestOrigin(allowedOrigins: string[]): string {
  const fallback =
    (process.env.NEXT_PUBLIC_DASHBOARD_URL ?? '').trim().replace(/\/+$/, '') ||
    'https://bugdrop-dashboard.vercel.app';

  for (const raw of allowedOrigins) {
    const clean = raw.trim().replace(/\/+$/, '');
    if (!clean) continue;
    if (clean === '*') return fallback;
    if (clean.includes('*.')) return clean.replace('*.', 'test.');
    return clean;
  }
  return fallback;
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ projectKey: string }> },
) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { projectKey } = await context.params;
  const project = await getProject(projectKey);
  if (!project || !canAccessProject(session, project)) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  if (project.turnstile.enabled) {
    return NextResponse.json(
      {
        error:
          'This project has Cloudflare Turnstile enabled — please send a test report from your live website.',
      },
      { status: 400 },
    );
  }

  const serverUrl = (process.env.BUGDROP_SERVER_URL ?? '').trim().replace(/\/+$/, '');
  if (!serverUrl) {
    return NextResponse.json({ error: 'BUGDROP_SERVER_URL is not configured' }, { status: 500 });
  }

  const testOrigin = pickTestOrigin(project.allowedOrigins);
  const res = await fetch(`${serverUrl}/v1/reports`, {
    method: 'POST',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      Origin: testOrigin,
    },
    body: JSON.stringify({
      projectKey: project.projectKey,
      title: 'BugDrop connection test',
      description:
        'This test report was sent from the BugDrop Dashboard to confirm your repository integration is working. You can safely close this issue.',
      category: 'other',
      severity: 'low',
      reporter: { name: session.githubLogin },
      environment: {
        url: testOrigin,
        userAgent: 'BugDrop Dashboard Connection Test',
        viewport: { width: 1280, height: 720 },
        timestamp: new Date().toISOString(),
      },
      consoleErrors: [],
      metadata: { source: 'dashboard-test', triggeredBy: session.githubLogin },
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    id?: string;
    issueNumber?: number;
    error?: string;
  };
  if (!res.ok) {
    return NextResponse.json(
      { error: data.error || `Test report failed (HTTP ${res.status})` },
      { status: res.status >= 400 && res.status < 600 ? res.status : 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    id: data.id ?? null,
    issueNumber: data.issueNumber ?? null,
  });
}
