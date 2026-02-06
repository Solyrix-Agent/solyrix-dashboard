"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Layers, Plus, Phone } from 'lucide-react';
import { CreateBatchCallModal } from '@/components/create-batch-call-modal';
import { Button } from '@/components/ui/button';
import { DateRangePicker } from '@/components/date-range-picker';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';

interface BatchCall {
    id: string;
    batchName: string;
    callCount: number;
    fromNumber: string;
    toNumbers: string[];
    status: string;
    cost: number;
    channelCount: number;
    completionPercentage: number;
    initiatedBy: string;
    sendNow: boolean;
    scheduleType: string | null;
    scheduleAt: string | null;
    cron: string | null;
    timezone: string;
    allowedStart: string;
    allowedEnd: string;
    allowedWeekdays: string[];
    nextRunAt: string | null;
    startedAt: string | null;
    completedAt: string | null;
    createdAt: string;
}

export default function BatchCallPage() {
    const [batchCalls, setBatchCalls] = useState<BatchCall[]>([]);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isCallModalOpen, setIsCallModalOpen] = useState(false);
    const [phoneNumber, setPhoneNumber] = useState('');
    const [agentId, setAgentId] = useState('');
    const [trunkId, setTrunkId] = useState('');
    const [agents, setAgents] = useState<Array<{ id: string; name: string }>>([]);
    const [trunks, setTrunks] = useState<Array<{ id: string; name: string; trunkId: string }>>([]);
    const [isLoading, setIsLoading] = useState(false); // Used for action buttons (create/call)
    const [isFetching, setIsFetching] = useState(true); // Used for initial data load
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();
    const [dateRange, setDateRange] = useState<[Date, Date]>(() => {
        if (typeof window === 'undefined') {
            return [new Date(), new Date()];
        }
        const stored = localStorage.getItem("batchCallDateRange");
        if (stored) {
            try {
                const parsed = JSON.parse(stored);
                return [new Date(parsed[0]), new Date(parsed[1])];
            } catch {
                return [new Date(), new Date()];
            }
        }
        return [new Date(), new Date()];
    });

    const fetchBatchCalls = async () => {
        try {
            const token = localStorage.getItem("authToken");
            if (!token) {
                throw new Error("No authentication token found. Please log in.");
            }

            const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/batch-calls`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch batch calls: ${response.status}`);
            }

            const data = await response.json();
            setBatchCalls(data);
        } catch (err) {
            console.error("Error fetching batch calls:", err);
            setError(err instanceof Error ? err.message : "An error occurred");
            // Optional: set empty list or keep previous state
        } finally {
            setIsFetching(false);
        }
    };

    const fetchAgents = async () => {
        try {
            const token = localStorage.getItem("authToken");
            if (!token) return;

            const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/agents`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAgents(data);
                if (data.length > 0) {
                    setAgentId(data[0].id); // Set first agent as default
                }
            }
        } catch (err) {
            console.error("Error fetching agents:", err);
        }
    };

    const fetchTrunks = async () => {
        try {
            const token = localStorage.getItem("authToken");
            if (!token) return;

            const [inboundRes, outboundRes] = await Promise.all([
                fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/sip/inbound`, {
                    headers: { 'Authorization': `Bearer ${token}` },
                }),
                fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/sip/outbound`, {
                    headers: { 'Authorization': `Bearer ${token}` },
                })
            ]);

            const trunksData: Array<{ id: string; name: string; trunkId: string }> = [];
            
            if (inboundRes.ok) {
                const inbound = await inboundRes.json();
                trunksData.push(...inbound.map((t: any) => ({ 
                    id: t.id, 
                    name: `${t.name} (Inbound)`,
                    trunkId: t.trunkId 
                })));
            }
            
            if (outboundRes.ok) {
                const outbound = await outboundRes.json();
                trunksData.push(...outbound.map((t: any) => ({ 
                    id: t.id, 
                    name: `${t.name || t.metadata?.name || 'Unnamed'} (Outbound)`,
                    trunkId: t.trunkId || t.metadata?.sipTrunkId
                })));
            }

            setTrunks(trunksData);
        } catch (err) {
            console.error("Error fetching trunks:", err);
        }
    };

    useEffect(() => {
        fetchBatchCalls();
        fetchAgents();
        fetchTrunks();
    }, []);

    // Calculate min and max dates from batch calls
    const { minDate, maxDate } = useMemo(() => {
        if (batchCalls.length === 0) {
            return { minDate: new Date(), maxDate: new Date() };
        }
        const dates = batchCalls.map(batch => new Date(batch.createdAt));
        return {
            minDate: new Date(Math.min(...dates.map(d => d.getTime()))),
            maxDate: new Date(Math.max(...dates.map(d => d.getTime())))
        };
    }, [batchCalls]);

    // Initialize date range once data is loaded
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const stored = localStorage.getItem("batchCallDateRange");
        if (!stored && batchCalls.length > 0) {
            setDateRange([minDate, maxDate]);
        }
    }, [batchCalls, minDate, maxDate]);

    // Persist date range changes
    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (dateRange[0] && dateRange[1]) {
            localStorage.setItem("batchCallDateRange", JSON.stringify([
                dateRange[0].toISOString(),
                dateRange[1].toISOString()
            ]));
        }
    }, [dateRange]);

    // Filter batch calls by date range
    const filteredBatchCalls = useMemo(() => {
        if (!dateRange[0] || !dateRange[1]) return batchCalls;
        
        const start = new Date(dateRange[0]);
        start.setHours(0, 0, 0, 0);
        const end = new Date(dateRange[1]);
        end.setHours(23, 59, 59, 999);

        return batchCalls.filter(batch => {
            const batchDate = new Date(batch.createdAt);
            return batchDate >= start && batchDate <= end;
        });
    }, [batchCalls, dateRange]);

    const formatDate = (dateString: string) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    };

    const generateRoomName = () => {
        return `room-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    };

    const handleMakeCall = async () => {
        if (!phoneNumber.trim()) {
            toast({
                variant: "destructive",
                title: "Error",
                description: "Please enter a phone number",
            });
            return;
        }

        if (!agentId) {
            toast({
                variant: "destructive",
                title: "Error",
                description: "Please select an agent",
            });
            return;
        }

        setIsLoading(true);
        try {
            const token = localStorage.getItem("authToken");
            if (!token) {
                throw new Error("No authentication token found. Please log in.");
            }

            const roomname = generateRoomName();
            const payload: any = {
                number: phoneNumber,
                roomname: roomname,
                agentId: agentId,
            };
            
            if (trunkId) {
                payload.trunkId = trunkId;
            }
            
            const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/call`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to make call');
            }

            toast({
                title: "Call Initiated",
                description: `Call to ${phoneNumber} has been initiated successfully.`,
            });

            setIsCallModalOpen(false);
            setPhoneNumber('');
        } catch (error) {
            console.error('Call error:', error);
            toast({
                variant: "destructive",
                title: "Call Failed",
                description: error instanceof Error ? error.message : "Failed to initiate call",
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full w-full flex-1 rounded-md bg-white px-5 py-4 shadow-sm border border-slate-200">
            {/* Header Section */}
            <div className="mb-4 flex items-center space-x-2">
                <Layers className="w-5 h-5 text-icon-sub-600" />
                <h1 className="text-lg font-medium leading-tight text-text-strong-950">Batch Calls</h1>
            </div>

            {/* Toolbar Section */}
            <div className="flex h-full flex-grow flex-col gap-4">
                <div className="flex flex-col gap-4">
                    <div className="flex flex-row items-start justify-between">
                        <DateRangePicker
                            dateRange={dateRange}
                            onDateRangeChange={setDateRange}
                            minDate={minDate}
                            maxDate={maxDate}
                        />
                        <div className="flex flex-row gap-2">
                            <Button
                                onClick={() => setIsCallModalOpen(true)}
                            >
                                <Phone className="w-3.5 h-3.5 text-text-sub-600" />
                                <span className="text-sm font-medium leading-normal text-text-sub-600">Test Call</span>
                            </Button>
                            <Button
                                onClick={() => setIsCreateModalOpen(true)}
                            >
                                <Plus className="w-3.5 h-3.5 text-text-sub-600" />
                                <span className="text-sm font-medium leading-normal text-text-sub-600">Add</span>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Table Section */}
                <div className="relative flex-grow">
                    <div className="absolute bottom-0 left-0 right-0 top-0 overflow-x-auto">
                        <table className="caption-bottom text-sm w-full">
                            <thead className="[&_tr]:border-b sticky top-0 z-10 bg-background">
                                <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600 rounded-tl-[8px]">Batch Name</td>
                                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600">Time Created</td>
                                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600">Total Calls</td>
                                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600">Status</td>
                                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600">Est. Cost</td>
                                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600">Batch ID</td>
                                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600">Completion %</td>
                                </tr>
                            </thead>
                            <tbody className="[&_tr:last-child]:border-0">
                                {isFetching ? (
                                    <tr>
                                        <td colSpan={7} className="p-4 text-center text-text-sub-600">Loading...</td>
                                    </tr>
                                ) : error ? (
                                    <tr>
                                        <td colSpan={7} className="p-4 text-center text-red-600">Error: {error}</td>
                                    </tr>
                                ) : filteredBatchCalls.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="p-4 text-center text-text-sub-600">No batch calls found for selected date range</td>
                                    </tr>
                                ) : (
                                    filteredBatchCalls.map((batch) => (
                                        <tr key={batch.id} className="border-b transition-colors data-[state=selected]:bg-muted group cursor-pointer hover:bg-white">
                                            <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                                <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{batch.batchName}</div>
                                            </td>
                                            <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                                <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{formatDate(batch.createdAt)}</div>
                                            </td>
                                            <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                                <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{batch.callCount}</div>
                                            </td>
                                            <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                                <div className="flex items-center">
                                                    <div className="relative flex h-full items-center">
                                                        <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: batch.status === "processing" ? 'var(--icon-information-base)' : batch.status === "completed" ? 'var(--icon-success-base)' : 'var(--icon-neutral-base)' }} />
                                                    </div>
                                                    <div className="ml-2 flex flex-col justify-center">
                                                        <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600 capitalize">{batch.status}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                                <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">${batch.cost}</div>
                                            </td>
                                            <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                                <div className="relative z-0 inline-flex shrink grow basis-0 items-center gap-0.5 overflow-hidden">
                                                    <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap pr-6 text-text-sub-600">{batch.id}</div>
                                                </div>
                                            </td>
                                            <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                                <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{batch.completionPercentage}%</div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            <CreateBatchCallModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSuccess={fetchBatchCalls}
            />

            <Dialog open={isCallModalOpen} onOpenChange={setIsCallModalOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Make a Call</DialogTitle>
                        <DialogDescription>
                            Enter the phone number to initiate a call. Room name will be auto-generated.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="agent">Agent</Label>
                            <select
                                id="agent"
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                value={agentId}
                                onChange={(e) => setAgentId(e.target.value)}
                                disabled={isLoading}
                            >
                                <option value="">Select an agent...</option>
                                {agents.map((agent) => (
                                    <option key={agent.id} value={agent.id}>
                                        {agent.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="trunk">SIP Trunk (Optional)</Label>
                            <select
                                id="trunk"
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                value={trunkId}
                                onChange={(e) => setTrunkId(e.target.value)}
                                disabled={isLoading}
                            >
                                <option value="">Select Trunk</option>
                                {trunks.map((trunk) => (
                                    <option key={trunk.id} value={trunk.trunkId}>
                                        {trunk.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="phoneNumber">Phone Number</Label>
                            <Input
                                id="phoneNumber"
                                placeholder="+1234567890"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value)}
                                disabled={isLoading}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setIsCallModalOpen(false)}
                            disabled={isLoading}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleMakeCall}
                            disabled={isLoading}
                        >
                            {isLoading ? 'Calling...' : 'Make Call'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div >
    );
}
