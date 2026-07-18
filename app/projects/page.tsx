import { Topbar } from '@/components/Topbar';
import { Card } from '@/components/Card';
import { prisma } from '@/lib/db';
import { ProjectsClient } from './ProjectsClient';

export const dynamic = 'force-dynamic';

export default async function ProjectsPage() {
  const [projects, clients] = await Promise.all([
    prisma.project.findMany({ include: { client: true, deliverables: true }, orderBy: { updatedAt: 'desc' } }),
    prisma.client.findMany({ select: { id: true, name: true } }),
  ]);
  return (
    <>
      <Topbar title="Projects" />
      <div className="p-6"><Card><ProjectsClient initial={{ projects, clients }} /></Card></div>
    </>
  );
}
