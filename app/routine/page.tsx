import { Topbar } from '@/components/Topbar';
import { Card } from '@/components/Card';
import { prisma } from '@/lib/db';
import { RoutineClient } from './RoutineClient';

export const dynamic = 'force-dynamic';

export default async function RoutinePage() {
  const [routine, recent] = await Promise.all([
    prisma.routineSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} }),
    prisma.dailyLog.findMany({ orderBy: { date: 'desc' }, take: 14 }),
  ]);
  return (
    <>
      <Topbar title="Daily routine" />
      <div className="p-6 space-y-4">
        <Card title="Routine settings"><RoutineClient initial={{ routine, recent }} /></Card>
      </div>
    </>
  );
}
