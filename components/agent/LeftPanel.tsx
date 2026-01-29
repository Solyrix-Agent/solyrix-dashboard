import React from 'react';
import { Settings } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { AgentData, AgentConfig } from './api';

interface LeftPanelProps {
    agentData: AgentData;
    setAgentData: React.Dispatch<React.SetStateAction<AgentData>>;
    agentConfig: AgentConfig | null;
}

const LeftPanel: React.FC<LeftPanelProps> = ({ agentData, setAgentData, agentConfig }) => {

    const handleVoiceChange = (value: string) => {
        setAgentData(prev => ({
            ...prev,
            metadata: {
                ...prev.metadata,
                voice: { ...prev.metadata.voice, id: value }
            }
        }));
    };

    const handleLanguageChange = (value: string) => {
        setAgentData(prev => ({
            ...prev,
            metadata: {
                ...prev.metadata,
                language: { ...prev.metadata.language, id: value }
            }
        }));
    };

    const handleSystemPromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const value = e.target.value;
        setAgentData(prev => ({
            ...prev,
            metadata: {
                ...prev.metadata,
                global: {
                    ...prev.metadata.global,
                    system_instruction: value,
                    instructions: value // Keeping them in sync for now as requested by user logic ambiguity? Or just one?
                    // User example showed both. I'll update both for safety or just one.
                    // The prompt says "instructions": "Be polite", "system_instruction": "You are a..."
                    // I will just update system_instruction for the main prompt.
                    // And let's update instructions too just in case, or leave it.
                    // Actually, let's just update system_instruction.
                }
            }
        }));
    };

    const handleGreetingParamsChange = (key: string, value: any) => {
        setAgentData(prev => ({
            ...prev,
            metadata: {
                ...prev.metadata,
                greet: { ...prev.metadata.greet, [key]: value }
            }
        }));
    };

    const handleWelcomeTypeChange = (value: string) => {
        const isAiFirst = value === 'ai-first';
        handleGreetingParamsChange('status', isAiFirst);
    };

    return (
        <div className="h-full flex-1 overflow-y-auto">
            <Card className="h-full w-full border-none shadow-none bg-white">
                <CardContent className="p-4 flex flex-col gap-6">
                    {/* Configuration Controls */}
                    <div className="flex w-full flex-row justify-between gap-4">
                        <div className="flex flex-1 gap-2">
                            {/* Voice Settings */}
                            <div className="w-full">
                                <Label className="text-xs text-muted-foreground mb-1.5 block">Voice</Label>
                                <div className="flex gap-1">
                                    <Select
                                        value={agentData.metadata.voice.id}
                                        onValueChange={handleVoiceChange}
                                    >
                                        <SelectTrigger className="w-full bg-white">
                                            <div className="flex items-center gap-2">
                                                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-muted">
                                                    <img className="h-5 w-5 rounded-full" alt={agentData.metadata.voice.id || "Voice"} src="/thumb.png" />
                                                </div>
                                                <span className="truncate">{agentData.metadata.voice.id || "--"}</span>
                                            </div>
                                        </SelectTrigger>
                                        <SelectContent>
                                            {agentConfig?.voice.map((v) => (
                                                <SelectItem key={v} value={v}>
                                                    {v}
                                                </SelectItem>
                                            ))}
                                            {/* Fallback */}
                                            {(!agentConfig || agentConfig.voice.length === 0) && (
                                                <SelectItem value="placeholder" disabled>...</SelectItem>
                                            )}
                                        </SelectContent>
                                    </Select>
                                    <Button variant="outline" size="icon" className="shrink-0">
                                        <Settings className="h-4 w-4 text-muted-foreground" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex w-full flex-row gap-4">
                        {/* Language Selector */}
                        <div className="w-1/2">
                            <Label className="text-xs text-muted-foreground mb-1.5 block">Language</Label>
                            <Select
                                value={agentData.metadata.language.id}
                                onValueChange={handleLanguageChange}
                            >
                                <SelectTrigger className="w-full bg-white">
                                    <SelectValue placeholder="Select Language">
                                        {agentData.metadata.language.id || "--"}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {agentConfig?.language.map((l) => (
                                        <SelectItem key={l} value={l}>
                                            {l}
                                        </SelectItem>
                                    ))}
                                    {(!agentConfig || agentConfig.language.length === 0) && (
                                        <SelectItem value="placeholder" disabled>...</SelectItem>
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Main Prompt Textarea */}
                    <div className="flex flex-col gap-2 flex-1">
                        <Label className="text-sm font-medium">System Prompt</Label>
                        <div className="relative flex-1">
                            <Textarea
                                className="min-h-[150px] text-sm resize-none bg-white"
                                placeholder="Type in a universal prompt for your agent"
                                id="message-2"
                                value={agentData.metadata.global.system_instruction}
                                onChange={handleSystemPromptChange}
                            />
                        </div>
                    </div>

                    {/* Welcome Message */}
                    <div className="flex flex-col gap-2">
                        <Label className="text-sm font-medium">Welcome Message</Label>
                        <Select
                            value={agentData.metadata.greet.status ? 'ai-first' : 'user-first'}
                            onValueChange={handleWelcomeTypeChange}
                        >
                            <SelectTrigger className="w-full bg-white">
                                <SelectValue placeholder="Select who speaks first" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="user-first">User speaks first</SelectItem>
                                <SelectItem value="ai-first">AI speaks first</SelectItem>
                            </SelectContent>
                        </Select>

                        {agentData.metadata.greet.status && (
                            <Textarea
                                className="mt-2 min-h-[80px] text-sm resize-none bg-white"
                                placeholder="Enter greeting text..."
                                value={agentData.metadata.greet.text}
                                onChange={(e) => handleGreetingParamsChange('text', e.target.value)}
                            />
                        )}
                    </div>

                </CardContent>
            </Card>
        </div>
    );
};

export default LeftPanel;