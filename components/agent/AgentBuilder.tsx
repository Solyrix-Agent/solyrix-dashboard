'use client';

import React from 'react';
import Header from './Header';
import LeftPanel from './LeftPanel';
import RightPanel from './RightPanel';
import { Button } from '@/components/ui/button';
import { createAgent, AgentData, getKnowledgeBases, KnowledgeBase, getAgentConfig, AgentConfig, getAgentById, updateAgent } from './api';
import { useToast } from "@/components/ui/use-toast";
import { Skeleton } from '../ui/skeleton';

interface AgentBuilderProps {
  agentId?: string;
}

const AgentBuilder: React.FC<AgentBuilderProps> = ({ agentId }) => {
  const [loading, setLoading] = React.useState(false);
  const [initialLoading, setInitialLoading] = React.useState(!!agentId);
  const { toast } = useToast();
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
      const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken') || localStorage.getItem('token') || '';

      // Fetching KBs.
      if (token) {
        try {
          const kbs = await getKnowledgeBases(token);
          setKnowledgeBases(kbs);
        } catch (e) {
          console.warn("Failed to fetch KBs", e);
        }
      }

      // Fetch Agent Config
      const config = await getAgentConfig();
      if (config) {
        setAgentConfig(config);
        // Only set defaults if we are NOT editing an existing agent, or if the agent data is empty/default
        if (!agentId) {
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
      }

      // Fetch Agent Data if ID is present
      if (agentId && token) {
        try {
          console.log("Fetching Agent Data for ID:", agentId);
          const agent = await getAgentById(token, agentId);
          if (agent) {
            // Merge fetched data with default structure to ensure all fields exist
            // We need to be careful not to overwrite valid empty strings with defaults if not desired, 
            // but here we just want to ensure structure matches.
            // Assuming API returns matching structure.
            setAgentData({
              name: agent.name,
              metadata: {
                ...agent.metadata,
                // Ensure all nested objects exist even if API returns partial (though it shouldn't for a full fetch)
                greet: agent.metadata.greet || { status: true, type: 'text', text: '', allow_interruptions: false },
                idleuser: agent.metadata.idleuser || { nudge: 3, nudge_interval: 10, nudge_text: '' },
                knowledgebase: agent.metadata.knowledgebase || { id: '', topk: 3 },
              }
            });
          }
        } catch (error) {
          console.error("Failed to fetch agent details:", error);
          toast({
            title: "Error",
            description: "Failed to load agent details",
            variant: "destructive",
          });
        } finally {
          setInitialLoading(false);
        }
      } else {
        setInitialLoading(false);
      }
    };
    fetchData();
  }, [agentId, toast]);

  const handleSaveAgent = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken') || localStorage.getItem('token') || '';

      if (agentId) {
        // Update
        await updateAgent(token, agentId, agentData);
        toast({
          title: "Success",
          description: "Agent updated successfully",
          variant: "success",
        });
      } else {
        // Create
        const result = await createAgent(token, agentData);
        console.log('Agent created:', result);
        toast({
          title: "Success",
          description: "Agent created successfully",
          variant: "success",
        });
        // Optionally redirect or clear form?
      }
    } catch (error) {
      console.error('Failed to save agent:', error);
      toast({
        title: "Error",
        description: `Failed to ${agentId ? 'update' : 'create'} agent`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex flex-col h-full w-full flex-1 rounded-md bg-white px-5 py-4 shadow-sm border border-slate-200">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Skeleton className="w-5 h-5 rounded-full" />
            <Skeleton className="h-6 w-40" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        <div className="flex h-full flex-grow flex-col gap-4 overflow-hidden">
          <div className="flex flex-1 w-full flex-row gap-2 overflow-hidden">
            <Skeleton className="h-full flex-1 rounded-xl" />
            <Skeleton className="h-full w-[400px] rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full flex-1 rounded-md bg-white px-5 py-4 shadow-sm border border-slate-200">
      {/* Header */}
      <Header
        onCreate={handleSaveAgent}
        loading={loading}
        buttonText={agentId ? "Update Agent" : "Create Agent"}
        title={agentId ? "Edit Agent" : "Create Agent"}
      />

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