'use client';

import React from 'react';
import {
  Grid,
  Book,
  Volume2,
  Mic,
  Phone,
  CheckSquare,
  Shield,
  Webhook,
  Link,
  MoreHorizontal,
  Plus,
  Wrench
} from 'lucide-react';
import AccordionSection from './AccordionSection';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { AgentData, KnowledgeBase, AgentConfig } from './api';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface RightPanelProps {
  agentData: AgentData;
  setAgentData: React.Dispatch<React.SetStateAction<AgentData>>;
  knowledgeBases: KnowledgeBase[];
  agentConfig: AgentConfig | null;
}

const RightPanel: React.FC<RightPanelProps> = ({ agentData, setAgentData, knowledgeBases, agentConfig }) => {
  return (
    <div className="w-[400px] h-full border-l bg-white">
      <ScrollArea className="h-full">
        <div className="p-4 flex flex-col gap-1">

          {/* Functions Section */}
          <AccordionSection
            icon={<Wrench size={18} className="text-muted-foreground" />}
            title="Functions"
            defaultOpen={true}
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                {/* Function Item - Existing ones from agentData or example */}
                {agentData.metadata.tools && agentData.metadata.tools.length > 0 ? (
                  agentData.metadata.tools.map((tool, index) => (
                    <div key={index} className="flex items-center justify-between p-2 rounded-md border bg-card hover:bg-accent/50 transition-colors group">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <Phone size={16} />
                        </div>
                        <div className="flex flex-col truncate">
                          <span className="text-sm font-medium truncate">{tool}</span>
                          <span className="text-[10px] text-muted-foreground truncate">Tool</span>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                        <MoreHorizontal size={16} />
                      </Button>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-muted-foreground p-2">No tools added</div>
                )}

                {/* Example static item for "end_call" if we want to show it always or if it's in the list */}
                {/* For now, just listing from agentData.metadata.tools */}

              </div>

              <Button variant="outline" size="sm" className="w-full gap-2 border-dashed">
                <Plus size={14} />
                <span>Add Function</span>
              </Button>
            </div>
          </AccordionSection>

          <Separator className="my-2 opacity-50" />

          {/* Other Sections */}
          <AccordionSection
            icon={<Book size={18} className="text-muted-foreground" />}
            title="Knowledge Base"
          >
            <div className="flex flex-col gap-2">
              <div className="p-1">
                <Select
                  value={agentData.metadata.knowledgebase?.id || ''}
                  onValueChange={(value) => {
                    setAgentData(prev => ({
                      ...prev,
                      metadata: {
                        ...prev.metadata,
                        knowledgebase: {
                          topk: 3, // Default value
                          ...prev.metadata.knowledgebase,
                          id: value,
                        }
                      }
                    }));
                  }}
                >
                  <SelectTrigger className="w-full bg-white">
                    <SelectValue placeholder="Select Knowledge Base" />
                  </SelectTrigger>
                  <SelectContent>
                    {knowledgeBases && knowledgeBases.length > 0 ? (
                      knowledgeBases.map((kb) => (
                        <SelectItem key={kb.id} value={kb.id}>
                          {kb.filename || kb.name || kb.id.substring(0, 15)}
                        </SelectItem>
                      ))
                    ) : (
                      <div className="p-2 text-sm text-muted-foreground text-center">No KBs found</div>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </AccordionSection>
          <div className="h-20"></div>
        </div>
      </ScrollArea>
    </div>
  );
};

export default RightPanel;