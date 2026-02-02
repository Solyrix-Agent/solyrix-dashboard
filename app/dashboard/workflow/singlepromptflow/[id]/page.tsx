import AgentBuilder from '@/components/agent/AgentBuilder';

export default async function Home({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === 'new';
  return <AgentBuilder agentId={isNew ? undefined : id} />;
}