import { Topbar } from '@/components/Topbar';
import { Card } from '@/components/Card';
import { prisma } from '@/lib/db';
import { PaymentsClient } from './PaymentsClient';

export const dynamic = 'force-dynamic';

export default async function PaymentsPage() {
  const [payments, clients, projects] = await Promise.all([
    prisma.payment.findMany({ include: { client: true, project: true }, orderBy: { dueDate: 'asc' } }),
    prisma.client.findMany({ select: { id: true, name: true } }),
    prisma.project.findMany({ select: { id: true, name: true, clientId: true } }),
  ]);
  return (
    <>
      <Topbar title="Payments" />
      <div className="p-6"><Card><PaymentsClient initial={{ payments, clients, projects }} /></Card></div>
    </>
  );
}
