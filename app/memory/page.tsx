import { Topbar } from '@/components/Topbar';
import { Card } from '@/components/Card';
import { prisma } from '@/lib/db';
import { MemoryClient } from './MemoryClient';

export const dynamic = 'force-dynamic';

export default async function MemoryPage() {
  const items = await prisma.memory.findMany({ orderBy: [{ pinned: 'desc' }, { weight: 'desc' }, { updatedAt: 'desc' }] });
  return (
    <>
      <Topbar title="Memory" />
      <div className="p-6"><Card><MemoryClient initial={items} /></Card></div>
    </>
  );
}
