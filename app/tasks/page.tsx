import { Topbar } from '@/components/Topbar';
import { Card } from '@/components/Card';
import { TasksClient } from './TasksClient';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function TasksPage() {
  const [tasks, goals, projects, clients] = await Promise.all([
    prisma.task.findMany({ orderBy: [{ status: 'asc' }, { dueAt: 'asc' }] }),
    prisma.goal.findMany({ where: { status: 'active' }, select: { id: true, title: true } }),
    prisma.project.findMany({ select: { id: true, name: true, clientId: true } }),
    prisma.client.findMany({ select: { id: true, name: true } }),
  ]);
  return (
    <>
      <Topbar title="Tasks" />
      <div className="p-6">
        <Card>
          <TasksClient initial={{ tasks, goals, projects, clients }} />
        </Card>
      </div>
    </>
  );
}
