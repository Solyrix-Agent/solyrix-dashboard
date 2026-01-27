// components/AgentBuilder/LeftPanel.tsx
'use client';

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

const LeftPanel: React.FC = () => {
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
                                    <Select defaultValue="cimo">
                                        <SelectTrigger className="w-full bg-white">
                                            <div className="flex items-center gap-2">
                                                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-muted">
                                                    <img className="h-5 w-5 rounded-full" alt="Cimo" src="https://retell-utils-public.s3.us-west-2.amazonaws.com/cimo.png" />
                                                </div>
                                                <span className="truncate">Cimo</span>
                                            </div>
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="cimo">Cimo</SelectItem>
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
                            <Select defaultValue="en">
                                <SelectTrigger className="w-full bg-white">
                                    <SelectValue placeholder="Select Language" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="en">English</SelectItem>
                                    <SelectItem value="es">Spanish</SelectItem>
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
                            />
                        </div>
                    </div>

                    {/* Welcome Message */}
                    <div className="flex flex-col gap-2">
                        <Label className="text-sm font-medium">Welcome Message</Label>
                        <Select defaultValue="user-first">
                            <SelectTrigger className="w-full bg-white">
                                <SelectValue placeholder="Select who speaks first" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="user-first">User speaks first</SelectItem>
                                <SelectItem value="ai-first">AI speaks first</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* AI Start Settings */}
                    <div className="flex flex-col gap-2 rounded-lg border p-3 bg-white">
                        <div className="flex flex-row items-center justify-between">
                            <div className="flex flex-row items-center gap-2">
                                <Label className="text-sm font-medium cursor-pointer" htmlFor="silence-switch">AI starts speaking after silence</Label>
                            </div>
                            <Switch id="silence-switch" />
                        </div>
                    </div>

                </CardContent>
            </Card>
        </div>
    );
};

export default LeftPanel;