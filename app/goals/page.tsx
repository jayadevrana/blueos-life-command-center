import { Topbar } from '@/components/Topbar';
import { Card } from '@/components/Card';
import { prisma } from '@/lib/db';
import { GoalsClient } from './GoalsClient';

export const dynamic = 'force-dynamic';

export default async function GoalsPage() {
  const goals = await prisma.goal.findMany({ include: { milestones: true }, orderBy: { updatedAt: 'desc' } });
  return (
    <>
      <Topbar title="Goals" />
      <div className="p-6"><Card><GoalsClient initial={goals} /></Card></div>
    </>
  );
}
