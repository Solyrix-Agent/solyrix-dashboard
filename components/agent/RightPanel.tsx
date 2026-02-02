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
  Wrench,
  Trash,
  Sparkles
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
                          <Wrench size={16} />
                        </div>
                        <div className="flex flex-col truncate">
                          <span className="text-sm font-medium truncate">{tool}</span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity hover:text-white"
                        onClick={() => {
                          setAgentData(prev => ({
                            ...prev,
                            metadata: {
                              ...prev.metadata,
                              tools: prev.metadata.tools?.filter((_, i) => i !== index)
                            }
                          }));
                        }}
                      >
                        <Trash size={16} />
                      </Button>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-muted-foreground p-2">No tools added</div>
                )}
              </div>

              <Select
                onValueChange={(value) => {
                  if (!agentData.metadata.tools?.includes(value)) {
                    setAgentData(prev => ({
                      ...prev,
                      metadata: {
                        ...prev.metadata,
                        tools: [...(prev.metadata.tools || []), value]
                      }
                    }));
                  }
                }}
              >
                <SelectTrigger className="w-full border-dashed gap-2 justify-center text-muted-foreground hover:bg-accent/50">
                  <span>Add Tool</span>
                </SelectTrigger>
                <SelectContent>
                  {agentConfig?.tools?.map((tool) => (
                    <SelectItem
                      key={tool}
                      value={tool}
                      disabled={agentData.metadata.tools?.includes(tool)}
                    >
                      {tool}
                    </SelectItem>
                  ))}
                  {(!agentConfig?.tools || agentConfig.tools.length === 0) && (
                    <SelectItem value="none" disabled>No tools available</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </AccordionSection>

          <Separator className="my-2 opacity-50" />

          {/* Other Sections */}
          <AccordionSection
            icon={<Book size={18} className="text-muted-foreground" />}
            title="Knowledge Base"
          >
            <div className="flex flex-col gap-2">
              <div className="p-1 flex flex-col gap-2">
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

                {agentData.metadata.knowledgebase?.id && (
                  <div className="flex items-center gap-2 px-1">
                    <span className="text-sm text-muted-foreground whitespace-nowrap">Top K:</span>
                    <input
                      type="number"
                      className="flex h-9 w-full rounded-md border border-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      value={agentData.metadata.knowledgebase.topk || 3}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        setAgentData(prev => ({
                          ...prev,
                          metadata: {
                            ...prev.metadata,
                            knowledgebase: {
                              ...prev.metadata.knowledgebase!,
                              topk: isNaN(val) ? 0 : val
                            }
                          }
                        }));
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </AccordionSection>

          {/* Prompts & Expressions Section */}
          <AccordionSection icon={<Sparkles size={18} className="text-muted-foreground" />} title="Prompts & Expressions">
            <div className="flex flex-col gap-4 p-1">
              {/* Tone */}
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-slate-700">Tone</span>
                <div className="flex flex-wrap gap-2">
                  {agentConfig?.tone?.map((t, i) => (
                    <div key={i} className="px-2 py-1 bg-slate-100 rounded text-xs text-slate-600 border border-slate-200 cursor-pointer hover:bg-slate-200 transition-colors" title="Click to copy" onClick={() => navigator.clipboard.writeText(t)}>
                      {t}
                    </div>
                  ))}
                </div>
              </div>
              {/* Emotions */}
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-slate-700">Emotions</span>
                <div className="flex flex-wrap gap-2">
                  {agentConfig?.emotions?.map((e, i) => (
                    <div key={i} className="px-2 py-1 bg-purple-50 rounded text-xs text-purple-600 border border-purple-100 cursor-pointer hover:bg-purple-100 transition-colors" title="Click to copy" onClick={() => navigator.clipboard.writeText(e)}>
                      {e}
                    </div>
                  ))}
                </div>
              </div>
              {/* Effects */}
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-slate-700">Effects</span>
                <div className="flex flex-wrap gap-2">
                  {agentConfig?.effects?.map((ef, i) => (
                    <div key={i} className="px-2 py-1 bg-amber-50 rounded text-xs text-amber-600 border border-amber-100 cursor-pointer hover:bg-amber-100 transition-colors" title="Click to copy" onClick={() => navigator.clipboard.writeText(ef)}>
                      {ef}
                    </div>
                  ))}
                </div>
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