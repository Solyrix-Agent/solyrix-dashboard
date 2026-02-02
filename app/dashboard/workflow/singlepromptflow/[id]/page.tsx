import AgentBuilder from '@/components/agent/AgentBuilder';

export default function Home({ params }: { params: { id: string } }) {
  const isNew = params.id === 'new';
  return <AgentBuilder agentId={isNew ? undefined : params.id} />;
}