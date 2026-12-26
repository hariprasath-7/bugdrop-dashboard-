import { NextResponse } from 'next/server';
import { createProject, listAllProjects, ServerApiError } from '@/lib/serverApi';
import { canAccessProject, getServerSession } from '@/lib/session';

export async function GET() {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const all = await listAllProjects();
    const visible = all.filter((p) => canAccessProject(session, p));
    return NextResponse.json({ projects: visible });
  } catch (err) {
    const status = err instanceof ServerApiError ? err.status : 500;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load projects' },
      { status },
    );
  }
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const project = await createProject({
      ...body,
      ownerUserId: session.userId,
    });
    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    const status = err instanceof ServerApiError ? err.status : 400;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create project' },
      { status },
    );
  }
}
