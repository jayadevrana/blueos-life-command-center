import { Topbar } from '@/components/Topbar';
import { Card } from '@/components/Card';
import { prisma } from '@/lib/db';
import { ClientsClient } from './ClientsClient';

export const dynamic = 'force-dynamic';

export default async function ClientsPage() {
  const clients = await prisma.client.findMany({ include: { projects: true, payments: true }, orderBy: { updatedAt: 'desc' } });
  return (
    <>
      <Topbar title="Clients" />
      <div className="p-6"><Card><ClientsClient initial={clients} /></Card></div>
    </>
  );
}
