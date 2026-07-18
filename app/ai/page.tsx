import { Topbar } from '@/components/Topbar';
import { Card } from '@/components/Card';
import { AssistantClient } from './AssistantClient';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function AIPage() {
  const recent = await prisma.chatMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 20 });
  return (
    <>
      <Topbar title="Ask BlueOS" />
      <div className="p-6"><Card><AssistantClient initial={recent.reverse()} /></Card></div>
    </>
  );
}
