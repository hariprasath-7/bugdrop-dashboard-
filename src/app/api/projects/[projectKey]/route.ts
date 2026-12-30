import { NextResponse } from 'next/server';
import { deleteProject, getProject, ServerApiError, updateProjectWithMeta } from '@/lib/serverApi';
import { canAccessProject, getServerSession } from '@/lib/session';

export async function GET(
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
  return NextResponse.json({ project });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ projectKey: string }> },
) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { projectKey } = await context.params;
  const existing = await getProject(projectKey);
  if (!existing || !canAccessProject(session, existing)) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const result = await updateProjectWithMeta(projectKey, body);
    return NextResponse.json(result);
  } catch (err) {
    const status = err instanceof ServerApiError ? err.status : 400;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update project' },
      { status },
    );
  }
}

export async function DELETE(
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

  await deleteProject(projectKey);
  return NextResponse.json({ deleted: true, projectKey });
}
