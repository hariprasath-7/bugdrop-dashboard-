import { NextResponse } from 'next/server';
import { listInstalledRepos } from '@/lib/github';
import { getServerSession } from '@/lib/session';

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const repos = await listInstalledRepos(session.githubToken);
    return NextResponse.json({ repos });
  } catch (err) {
    console.error('[bugdrop-dashboard] Failed listing repos:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load GitHub repositories' },
      { status: 502 },
    );
  }
}
