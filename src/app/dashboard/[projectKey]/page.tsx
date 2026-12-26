import { notFound, redirect } from 'next/navigation';
import { DashboardHeader } from '@/components/DashboardHeader';
import { ProjectDetailClient } from '@/components/ProjectDetailClient';
import { getProject, listProjectReports } from '@/lib/serverApi';
import { canAccessProject, getServerSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function ProjectDetailPage(props: {
  params: Promise<{ projectKey: string }>;
}) {
  const session = await getServerSession();
  if (!session) redirect('/');

  const { projectKey } = await props.params;
  const project = await getProject(projectKey);
  if (!project || !canAccessProject(session, project)) {
    notFound();
  }

  const reports = await listProjectReports(projectKey, 50);
  const serverUrl = (
    process.env.NEXT_PUBLIC_BUGDROP_SERVER_URL ||
    process.env.BUGDROP_SERVER_URL ||
    'https://bugdrop-server.vercel.app'
  ).replace(/\/+$/, '');

  return (
    <div className="min-h-screen">
      <DashboardHeader
        user={{ githubLogin: session.githubLogin, avatarUrl: session.avatarUrl }}
      />
      <ProjectDetailClient
        initialProject={project}
        initialReports={reports}
        serverUrl={serverUrl}
      />
    </div>
  );
}
