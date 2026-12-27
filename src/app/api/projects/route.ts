import { NextResponse } from 'next/server';
import { createProject, listAllProjects, ServerApiError } from '@/lib/serverApi';
import { canAccessProject, getServerSession, isSuperAdmin } from '@/lib/session';

const DEFAULT_MAX_PROJECTS_PER_USER = 5;

function getMaxProjectsPerUser(): number {
  const raw = Number.parseInt(process.env.BUGDROP_MAX_PROJECTS_PER_USER ?? '', 10);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_MAX_PROJECTS_PER_USER;
}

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
    if (!isSuperAdmin(session)) {
      const all = await listAllProjects();
      const ownedCount = all.filter((p) => p.ownerUserId === session.userId).length;
      const maxProjects = getMaxProjectsPerUser();
      if (ownedCount >= maxProjects) {
        return NextResponse.json(
          {
            error: `Free plan limit reached (${maxProjects} projects). Delete an unused project or self-host bugdrop-server for unlimited projects.`,
          },
          { status: 403 },
        );
      }
    }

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
