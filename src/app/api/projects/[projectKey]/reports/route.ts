import { NextResponse } from 'next/server';
import { getProject, listProjectReports } from '@/lib/serverApi';
import { canAccessProject, getServerSession } from '@/lib/session';

export async function GET(
  _request: Request,
  context: { params: Promise<{ projectKey: string }> },
) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { projectKey } = await context.params;
  const existing = await getProject(projectKey);
  if (!existing || !canAccessProject(session, existing)) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const reports = await listProjectReports(projectKey, 50);
  return NextResponse.json({ reports });
}
