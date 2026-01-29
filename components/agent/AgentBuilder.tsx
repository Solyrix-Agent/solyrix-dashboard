'use client';

import React from 'react';
import Header from './Header';
import LeftPanel from './LeftPanel';
import RightPanel from './RightPanel';
import { Button } from '@/components/ui/button';
import { createAgent, AgentData, getKnowledgeBases, KnowledgeBase, getAgentConfig, AgentConfig } from './api';

const AgentBuilder: React.FC = () => {
  const [loading, setLoading] = React.useState(false);
  const [agentData, setAgentData] = React.useState<AgentData>({
    name: 'New Agent',
    metadata: {
      global: {
        instructions: '',
        system_instruction: '',
      },
      greet: {
        status: true,
        type: 'text',
        text: '',
        allow_interruptions: false,
      },
      voice: {
        id: '', // Default voice
      },
      language: {
        id: '', // Default language
      },
      ambience: {
        id: '', // Default ambience
      },
      tools: [],
      knowledgebase: {
        id: '',
        topk: 3,
      },
      idleuser: {
        nudge: 3,
        nudge_interval: 10,
        nudge_text: '[clear_throat] Hello, are you still there? [sigh]',
      },
    },
  });

  const [knowledgeBases, setKnowledgeBases] = React.useState<KnowledgeBase[]>([]);
  const [agentConfig, setAgentConfig] = React.useState<AgentConfig | null>(null);

  React.useEffect(() => {
    const fetchData = async () => {
      // Fetching KBs.
      const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken') || localStorage.getItem('token') || '';
      if (token) {
        console.log("Fetching Knowledge Bases with token:", token.substring(0, 10) + "...");
        const kbs = await getKnowledgeBases(token);
        console.log("Fetched KBs:", kbs);
        setKnowledgeBases(kbs);
      } else {
        console.log("No auth token found for fetching KBs");
      }

      // Fetch Agent Config
      const config = await getAgentConfig();
      if (config) {
        setAgentConfig(config);
        // Set defaults if available and not already set by user interaction (which is unlikely on mount)
        setAgentData(prev => ({
          ...prev,
          metadata: {
            ...prev.metadata,
            voice: {
              id: config.voice.length > 0 ? config.voice[0] : ''
            },
            language: {
              id: config.language.length > 0 ? config.language[0] : ''
            },
            ambience: {
              id: config.ambience.id.length > 0 ? config.ambience.id[0] : ''
            }
          }
        }));
      }
    };
    fetchData();
  }, []);

  const handleCreateAgent = async () => {
    try {
      setLoading(true);
      // Let's try to get a token from localStorage if available, or just pass an empty string if it's handled by a proxy/interceptor.
      // But looking at the user request "Authorization: Bearer <TOKEN>", it implies a token is needed.
      const token = sessionStorage.getItem('authToken') || localStorage.getItem('token') || '';

      const result = await createAgent(token, agentData);
      console.log('Agent created:', result);
      // Maybe show a toast on success
    } catch (error) {
      console.error('Failed to create agent:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full w-full flex-1 rounded-md bg-white px-5 py-4 shadow-sm border border-slate-200">
      {/* Header */}
      <Header onCreate={handleCreateAgent} loading={loading} />

      <div className="flex h-full flex-grow flex-col gap-4 overflow-hidden">
        {/* Main Content */}
        <div className="flex flex-1 w-full flex-row gap-2 overflow-hidden">
          {/* Left Panel */}
          <LeftPanel
            agentData={agentData}
            setAgentData={setAgentData}
            agentConfig={agentConfig}
          />

          {/* Right Panel */}
          <RightPanel
            agentData={agentData}
            setAgentData={setAgentData}
            knowledgeBases={knowledgeBases}
            agentConfig={agentConfig}
          />
        </div>
      </div>
    </div>
  );
};

export default AgentBuilder;