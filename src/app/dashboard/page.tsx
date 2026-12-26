import { redirect } from 'next/navigation';
import { DashboardHeader } from '@/components/DashboardHeader';
import { DashboardClient } from '@/components/DashboardClient';
import { listAllProjects } from '@/lib/serverApi';
import { canAccessProject, getServerSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await getServerSession();
  if (!session) redirect('/');

  const allProjects = await listAllProjects();
  const visibleProjects = allProjects.filter((p) => canAccessProject(session, p));

  return (
    <div className="min-h-screen">
      <DashboardHeader
        user={{ githubLogin: session.githubLogin, avatarUrl: session.avatarUrl }}
      />
      <DashboardClient initialProjects={visibleProjects} />
    </div>
  );
}
