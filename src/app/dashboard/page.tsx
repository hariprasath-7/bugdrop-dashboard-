import { redirect } from 'next/navigation';
import { DashboardHeader } from '@/components/DashboardHeader';
import { DashboardClient } from '@/components/DashboardClient';
import { listAllProjects } from '@/lib/serverApi';
import { canAccessProject, getServerSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

function normalizeOrigin(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().replace(/\/+$/, '');
  return /^https?:\/\/[^/\s]+$/.test(trimmed) ? trimmed : undefined;
}

export default async function DashboardPage(props: {
  searchParams: Promise<{ setup?: string; projectKey?: string; origin?: string }>;
}) {
  const searchParams = await props.searchParams;
  const setupProjectKey = searchParams.projectKey?.trim().toLowerCase().slice(0, 64) || undefined;
  const setupOrigin = normalizeOrigin(searchParams.origin);
  const hasSetup = searchParams.setup === '1' || Boolean(setupProjectKey) || Boolean(setupOrigin);

  const session = await getServerSession();
  if (!session) {
    if (hasSetup) {
      const nextParams = new URLSearchParams({ setup: '1' });
      if (setupProjectKey) nextParams.set('projectKey', setupProjectKey);
      if (setupOrigin) nextParams.set('origin', setupOrigin);
      redirect(`/?next=${encodeURIComponent(`/dashboard?${nextParams.toString()}`)}`);
    }
    redirect('/');
  }

  const allProjects = await listAllProjects();
  const visibleProjects = allProjects.filter((p) => canAccessProject(session, p));

  return (
    <div className="min-h-screen">
      <DashboardHeader
        user={{ githubLogin: session.githubLogin, avatarUrl: session.avatarUrl }}
      />
      <DashboardClient
        initialProjects={visibleProjects}
        initialSetup={hasSetup ? { projectKey: setupProjectKey, origin: setupOrigin } : null}
      />
    </div>
  );
}
