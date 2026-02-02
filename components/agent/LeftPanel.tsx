import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { AutocompleteTextarea } from '@/components/ui/autocomplete-textarea';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

import { AgentData, AgentConfig } from './api';
import { Input } from '@/components/ui/input';

interface LeftPanelProps {
    agentData: AgentData;
    setAgentData: React.Dispatch<React.SetStateAction<AgentData>>;
    agentConfig: AgentConfig | null;
}

const LeftPanel: React.FC<LeftPanelProps> = ({ agentData, setAgentData, agentConfig }) => {

    const allSuggestions = React.useMemo(() => {
        if (!agentConfig) return [];
        return [
            ...(agentConfig.tone || []),
            ...(agentConfig.emotions || []),
            ...(agentConfig.effects || [])
        ];
    }, [agentConfig]);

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
                    <div className="flex w-full flex-col gap-4">
                        {/* Agent Name */}
                        <div>
                            <Label className="text-xs text-muted-foreground mb-1.5 block">Name</Label>
                            <Input
                                value={agentData.name}
                                onChange={(e) => setAgentData(prev => ({ ...prev, name: e.target.value }))}
                                placeholder="Agent Name"
                                className="bg-white"
                            />
                        </div>

                        <div className="flex w-full flex-row gap-4">
                            {/* Voice Settings */}
                            <div className="flex-1">
                                <Label className="text-xs text-muted-foreground mb-1.5 block">Voice</Label>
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
                                        {(!agentConfig || agentConfig.voice.length === 0) && (
                                            <SelectItem value="placeholder" disabled>...</SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Language Selector */}
                            <div className="flex-1">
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

                            {/* Ambience Selector */}
                            <div className="flex-1">
                                <Label className="text-xs text-muted-foreground mb-1.5 block">Ambience</Label>
                                <Select
                                    value={agentData.metadata.ambience?.id}
                                    onValueChange={(value) => setAgentData(prev => ({
                                        ...prev,
                                        metadata: {
                                            ...prev.metadata,
                                            ambience: { ...prev.metadata.ambience, id: value }
                                        }
                                    }))}
                                >
                                    <SelectTrigger className="w-full bg-white">
                                        <SelectValue placeholder="Select Ambience">
                                            {agentData.metadata.ambience?.id || "--"}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {agentConfig?.ambience.id.map((a) => (
                                            <SelectItem key={a} value={a}>
                                                {a}
                                            </SelectItem>
                                        ))}
                                        {(!agentConfig || !agentConfig.ambience?.id || agentConfig.ambience.id.length === 0) && (
                                            <SelectItem value="placeholder" disabled>...</SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>

                    {/* Main Prompt Textarea */}
                    <div className="flex flex-col gap-2 flex-1">
                        <Label className="text-sm font-medium">System Prompt</Label>
                        <AutocompleteTextarea
                            className="min-h-[100px] text-sm resize-none bg-white"
                            placeholder="System instructions (e.g. You are a helpful assistant)"
                            value={agentData.metadata.global.system_instruction}
                            suggestions={allSuggestions}
                            onChange={(e) => setAgentData(prev => ({
                                ...prev,
                                metadata: {
                                    ...prev.metadata,
                                    global: { ...prev.metadata.global, system_instruction: e.target.value }
                                }
                            }))}
                        />
                        <Label className="text-sm font-medium mt-2">Instructions</Label>
                        <AutocompleteTextarea
                            className="min-h-[80px] text-sm resize-none bg-white"
                            placeholder="Specific user context or tasks..."
                            value={agentData.metadata.global.instructions || ''}
                            suggestions={allSuggestions}
                            onChange={(e) => setAgentData(prev => ({
                                ...prev,
                                metadata: {
                                    ...prev.metadata,
                                    global: { ...prev.metadata.global, instructions: e.target.value }
                                }
                            }))}
                        />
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
                            <div className="flex flex-col gap-2 mt-2">
                                <AutocompleteTextarea
                                    className="min-h-[80px] text-sm resize-none bg-white"
                                    placeholder="Enter greeting text..."
                                    value={agentData.metadata.greet.text}
                                    suggestions={allSuggestions}
                                    onChange={(e) => handleGreetingParamsChange('text', e.target.value)}
                                />
                                <div className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        id="allow_interruptions"
                                        className="h-4 w-4 rounded border-gray-300"
                                        checked={agentData.metadata.greet.allow_interruptions ?? false}
                                        onChange={(e) => handleGreetingParamsChange('allow_interruptions', e.target.checked)}
                                    />
                                    <Label htmlFor="allow_interruptions" className="text-sm font-normal text-muted-foreground">Allow Interruptions</Label>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Idle User Settings */}
                    <div className="flex flex-col gap-2 border-t pt-4">
                        <Label className="text-sm font-medium">Idle User Settings</Label>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label className="text-xs text-muted-foreground mb-1.5 block">Nudge Count</Label>
                                <input
                                    type="number"
                                    className="flex h-10 w-full rounded-md border border-input bg-white px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    placeholder="1"
                                    value={agentData.metadata.idleuser?.nudge || 0}
                                    onChange={(e) => setAgentData(prev => ({
                                        ...prev,
                                        metadata: {
                                            ...prev.metadata,
                                            idleuser: {
                                                ...prev.metadata.idleuser!,
                                                nudge: parseInt(e.target.value) || 0
                                            }
                                        }
                                    }))}
                                />
                            </div>
                            <div>
                                <Label className="text-xs text-muted-foreground mb-1.5 block">Interval (sec)</Label>
                                <input
                                    type="number"
                                    className="flex h-10 w-full rounded-md border border-input bg-white px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    placeholder="10"
                                    value={agentData.metadata.idleuser?.nudge_interval || 0}
                                    onChange={(e) => setAgentData(prev => ({
                                        ...prev,
                                        metadata: {
                                            ...prev.metadata,
                                            idleuser: {
                                                ...prev.metadata.idleuser!,
                                                nudge_interval: parseInt(e.target.value) || 0
                                            }
                                        }
                                    }))}
                                />
                            </div>
                        </div>
                        <div className="mt-1">
                            <Label className="text-xs text-muted-foreground mb-1.5 block">Nudge Text</Label>
                            <AutocompleteTextarea
                                className="min-h-[40px] text-sm resize-none bg-white"
                                placeholder="Are you still there?"
                                value={agentData.metadata.idleuser?.nudge_text || ''}
                                suggestions={allSuggestions}
                                onChange={(e) => setAgentData(prev => ({
                                    ...prev,
                                    metadata: {
                                        ...prev.metadata,
                                        idleuser: {
                                            ...prev.metadata.idleuser!,
                                            nudge_text: e.target.value
                                        }
                                    }
                                }))}
                            />
                        </div>
                    </div>

                </CardContent>
            </Card>
        </div>
    );
};

export default LeftPanel;