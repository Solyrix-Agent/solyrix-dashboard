"use client";

import { Button } from '@/components/ui/button';
import { useToast } from "@/components/ui/use-toast";
import { ArrowUpRight, CheckCircle, ChevronDown, ChevronLeft, ChevronRight, Clock, CloudUpload, DownloadCloud, FileSpreadsheet, Info, Minus, Plus, Trash2, Users, X } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';

interface CreateBatchCallModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

interface CSVData {
    headers: string[];
    rows: string[][];
    fileName: string;
    totalRows: number;
}

export function CreateBatchCallModal({ isOpen, onClose, onSuccess }: CreateBatchCallModalProps) {
    const [csvData, setCsvData] = useState<CSVData | null>(null);
    const [isDragOver, setIsDragOver] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [batchName, setBatchName] = useState('');
    const [sendNow, setSendNow] = useState(true);
    const [scheduleAt, setScheduleAt] = useState('');
    const [timezone, setTimezone] = useState('UTC');
    const [startTime, setStartTime] = useState('09:00');
    const [endTime, setEndTime] = useState('17:00');
    const [allowedDays, setAllowedDays] = useState<string[]>(["Mon", "Tue", "Wed", "Thu", "Fri"]);
    const [concurrency, setConcurrency] = useState(1);
    const [agentId, setAgentId] = useState('');
    const [trunkId, setTrunkId] = useState('');
    const [agents, setAgents] = useState<Array<{ id: string; name: string }>>([]);
    const [trunks, setTrunks] = useState<Array<{ id: string; name: string; trunkId: string }>>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    const parseCSV = useCallback((text: string, fileName: string) => {
        const lines = text.trim().split('\n');
        if (lines.length === 0) return null;

        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
        const rows = lines.slice(1).map(line => {
            // Handle quoted values with commas
            const values: string[] = [];
            let current = '';
            let inQuotes = false;

            for (let i = 0; i < line.length; i++) {
                const char = line[i];
                if (char === '"') {
                    inQuotes = !inQuotes;
                } else if (char === ',' && !inQuotes) {
                    values.push(current.trim().replace(/^"|"$/g, ''));
                    current = '';
                } else {
                    current += char;
                }
            }
            values.push(current.trim().replace(/^"|"$/g, ''));
            return values;
        }).filter(row => row.some(cell => cell.length > 0));

        return {
            headers,
            rows,
            fileName,
            totalRows: rows.length
        };
    }, []);

    const handleFile = useCallback((file: File) => {
        if (!file.name.endsWith('.csv')) {
            alert('Please upload a CSV file');
            return;
        }

        setIsLoading(true);
        const reader = new FileReader();

        reader.onload = (e) => {
            const text = e.target?.result as string;
            const parsed = parseCSV(text, file.name);
            setCsvData(parsed);
            setIsLoading(false);
        };

        reader.onerror = () => {
            alert('Error reading file');
            setIsLoading(false);
        };

        reader.readAsText(file);
    }, [parseCSV]);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);

        const file = e.dataTransfer.files[0];
        if (file) handleFile(file);
    }, [handleFile]);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);
    }, []);

    const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) handleFile(file);
    }, [handleFile]);

    const handleDropzoneClick = useCallback(() => {
        fileInputRef.current?.click();
    }, []);

    const clearCSV = useCallback(() => {
        setCsvData(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    }, []);

    const downloadTemplate = () => {
        const headers = ['PhoneNumber', 'Name'];
        const sampleRow = ['+1234567890', 'John Doe'];
        const csvContent = [headers.join(','), sampleRow.join(',')].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', 'batch_call_template.csv');
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    useEffect(() => {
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
                        setAgentId(data[0].id);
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

        if (isOpen) {
            fetchAgents();
            fetchTrunks();
        }
    }, [isOpen]);

    const handleSend = async () => {
        if (!csvData) return;
        if (!batchName.trim()) {
            toast({
                variant: "destructive",
                title: "Error",
                description: "Please enter a batch name",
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

            const toNumbers = csvData.rows.map(row => row[0]); // Taking first column for now

            const payload: any = {
                batchName: batchName,
                fromNumber: "+1234567890", // Hardcoded per plan as UI was removed
                toNumbers: toNumbers,
                sendNow: sendNow,
                scheduleAt: sendNow ? null : new Date(scheduleAt).toISOString(),
                timezone: timezone,
                allowedStart: startTime,
                allowedEnd: endTime,
                allowedWeekdays: allowedDays,
                channelCount: concurrency,
                cost: 0,
                agentId: agentId,
            };

            if (trunkId) {
                payload.trunkId = trunkId;
            }

            const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/batch-calls`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Failed to create batch call: ${response.status}`);
            }

            const data = await response.json();

            // If Send Now is checked, trigger the start API
            if (sendNow && data.id) {
                const startResponse = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/batch-calls/${data.id}/start`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                });

                if (!startResponse.ok) {
                    const startError = await startResponse.json();
                    console.error("Failed to start batch call:", startError);
                    toast({
                        variant: "warning", // Or destructive, but the batch WAS created
                        title: "Batch Created but Failed to Start",
                        description: startError.message || "The batch was created but could not be started immediately.",
                    });
                } else {
                    toast({
                        title: "Success",
                        description: "Batch call created and started successfully",
                    });
                }
            } else {
                toast({
                    title: "Success",
                    description: "Batch call created successfully",
                });
            }

            if (onSuccess) onSuccess();
            onClose();
            // Reset state
            setBatchName('');
            setCsvData(null);
            setSendNow(true);
            setScheduleAt('');
            setConcurrency(1);
        } catch (error) {
            console.error("Error creating batch call:", error);
            toast({
                variant: "destructive",
                title: "Error",
                description: error instanceof Error ? error.message : "Failed to create batch call",
            });
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.4)' }}
            onClick={onClose}
        >
            <div
                className="fixed inset-0 bg-white"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex h-full flex-col">
                    {/* Header */}
                    <div className="flex flex-row items-center p-4 border-b border-slate-200 bg-white">
                        <Button
                            onClick={onClose}
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <div className="ml-3 inline-flex flex-col">
                            <div className="text-lg font-semibold leading-normal text-slate-900">Create a batch call</div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="flex w-full flex-grow overflow-hidden">
                        {/* Left Panel - Form */}
                        <div className="w-[560px] flex-shrink-0 flex flex-col gap-6 overflow-y-auto p-6 bg-slate-50 border-r border-slate-200">
                            {/* Select Agent */}
                            <div className="w-full">
                                <label className="text-sm font-medium leading-normal text-slate-900 mb-1.5 block">Select Agent</label>
                                <select
                                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white py-2 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors appearance-none"
                                    value={agentId}
                                    onChange={(e) => setAgentId(e.target.value)}
                                >
                                    <option value="">Select an agent...</option>
                                    {agents.map((agent) => (
                                        <option key={agent.id} value={agent.id}>
                                            {agent.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Select SIP Trunk */}
                            <div className="w-full">
                                <label className="text-sm font-medium leading-normal text-slate-900 mb-1.5 block">SIP Trunk (Optional)</label>
                                <select
                                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white py-2 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors appearance-none"
                                    value={trunkId}
                                    onChange={(e) => setTrunkId(e.target.value)}
                                >
                                    <option value="">Select Trunk</option>
                                    {trunks.map((trunk) => (
                                        <option key={trunk.id} value={trunk.trunkId}>
                                            {trunk.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Batch Call Name */}
                            <div className="w-full">
                                <label className="text-sm font-medium leading-normal text-slate-900 mb-1.5 block">Batch Call Name</label>
                                <input
                                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white py-2 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                                    placeholder="Enter batch name..."
                                    value={batchName}
                                    onChange={(e) => setBatchName(e.target.value)}
                                />
                            </div>

                            {/* Upload Recipients */}
                            <div className="w-full">
                                <label className="text-sm font-medium leading-normal text-slate-900 mb-1.5 block">Upload Recipients</label>
                                <div className="flex items-center justify-between mb-2">
                                    <Button variant="outline" size="sm" onClick={downloadTemplate}>
                                        <DownloadCloud className="w-4 h-4 mr-1.5" />
                                        Download the template
                                    </Button>
                                    {csvData && (
                                        <button
                                            onClick={clearCSV}
                                            title="Remove file"
                                            className="p-1 text-slate-500 hover:text-slate-700 transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>

                                {/* Dropzone */}
                                <div
                                    role="presentation"
                                    tabIndex={0}
                                    onClick={handleDropzoneClick}
                                    onDrop={handleDrop}
                                    onDragOver={handleDragOver}
                                    onDragLeave={handleDragLeave}
                                    className={`flex h-[140px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 transition-all duration-200 ${isDragOver
                                        ? 'border-primary bg-primary/10 scale-[1.02]'
                                        : csvData
                                            ? 'border-green-300 bg-green-50'
                                            : 'border-slate-200 bg-white hover:border-primary/40 hover:bg-primary/5'
                                        }`}
                                >
                                    <input
                                        ref={fileInputRef}
                                        accept="text/csv,.csv"
                                        tabIndex={-1}
                                        type="file"
                                        className="sr-only"
                                        onChange={handleFileInput}
                                    />

                                    {isLoading ? (
                                        <div className="flex flex-col items-center">
                                            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-2" />
                                            <span className="text-sm text-slate-500">Processing...</span>
                                        </div>
                                    ) : csvData ? (
                                        <div className="flex flex-col items-center w-full">
                                            <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mb-2">
                                                <FileSpreadsheet className="w-6 h-6 text-green-600" />
                                            </div>
                                            <div className="text-sm font-medium text-slate-700 text-center truncate max-w-full">
                                                {csvData.fileName}
                                            </div>
                                            <div className="text-xs text-green-600 mt-1">
                                                {csvData.totalRows} recipients loaded
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 transition-colors ${isDragOver ? 'bg-primary/20' : 'bg-slate-100'
                                                }`}>
                                                <CloudUpload className={`w-6 h-6 transition-colors ${isDragOver ? 'text-primary' : 'text-slate-500'
                                                    }`} />
                                            </div>
                                            <div className="text-sm font-medium text-slate-700 text-center">
                                                {isDragOver ? 'Drop your CSV here!' : 'Choose a CSV or drag & drop it here'}
                                            </div>
                                            <div className="text-xs text-slate-400 mt-1">Up to 50 MB</div>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* When to Send */}
                            <div className="w-full">
                                <label className="text-sm font-medium leading-normal text-slate-900 mb-1.5 block">When to send the calls</label>
                                <div className="flex flex-row gap-2 mb-3">
                                    <div
                                        onClick={() => setSendNow(true)}
                                        className={`flex-1 flex h-10 items-center justify-between rounded-lg border px-3 cursor-pointer transition-colors ${sendNow
                                            ? 'border-2 border-primary bg-primary/5'
                                            : 'border-slate-200 bg-white hover:border-slate-300'
                                            }`}
                                    >
                                        <span className={`text-sm font-medium ${sendNow ? 'text-slate-900' : 'text-slate-700'}`}>Send Now</span>
                                        {sendNow && <CheckCircle className="w-5 h-5 text-primary" />}
                                    </div>
                                    <div
                                        onClick={() => setSendNow(false)}
                                        className={`flex-1 flex h-10 items-center justify-between rounded-lg border px-3 cursor-pointer transition-colors ${!sendNow
                                            ? 'border-2 border-primary bg-primary/5'
                                            : 'border-slate-200 bg-white hover:border-slate-300'
                                            }`}
                                    >
                                        <span className={`text-sm font-medium ${!sendNow ? 'text-slate-900' : 'text-slate-700'}`}>Schedule</span>
                                        {!sendNow ? <CheckCircle className="w-5 h-5 text-primary" /> : <Clock className="w-5 h-5 text-slate-400" />}
                                    </div>
                                </div>
                                {!sendNow && (
                                    <div className="grid grid-cols-2 gap-3 mb-2">
                                        <div>
                                            <label className="text-xs font-semibold text-slate-500 mb-1 block uppercase">Start Date & Time</label>
                                            <input
                                                type="datetime-local"
                                                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white py-2 px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                                                value={scheduleAt}
                                                onChange={(e) => setScheduleAt(e.target.value)}
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-500 mb-1 block uppercase">Timezone</label>
                                            <select
                                                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white py-2 px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors appearance-none"
                                                value={timezone}
                                                onChange={(e) => setTimezone(e.target.value)}
                                            >
                                                <option value="UTC">UTC</option>
                                                <option value="America/New_York">Eastern Time (US & Canada)</option>
                                                <option value="America/Los_Angeles">Pacific Time (US & Canada)</option>
                                                <option value="Europe/London">London</option>
                                                <option value="Asia/Kolkata">India Standard Time</option>
                                            </select>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* When Calls Can Run */}
                            <div className="w-full">
                                <label className="text-sm font-medium leading-normal text-slate-900 mb-2 block">Operational Window</label>
                                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-xs font-semibold text-slate-500 mb-1.5 block">START TIME</label>
                                            <div className="relative">
                                                <Clock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                                <input
                                                    type="time"
                                                    value={startTime}
                                                    onChange={(e) => setStartTime(e.target.value)}
                                                    className="pl-9 flex h-10 w-full rounded-lg border border-slate-200 bg-white py-2 px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-500 mb-1.5 block">END TIME</label>
                                            <div className="relative">
                                                <Clock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                                <input
                                                    type="time"
                                                    value={endTime}
                                                    onChange={(e) => setEndTime(e.target.value)}
                                                    className="pl-9 flex h-10 w-full rounded-lg border border-slate-200 bg-white py-2 px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-xs font-semibold text-slate-500 mb-2 block">ACTIVE DAYS</label>
                                        <div className="flex flex-wrap gap-2">
                                            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                                                <button
                                                    key={day}
                                                    onClick={() => {
                                                        if (allowedDays.includes(day)) {
                                                            if (allowedDays.length > 1) setAllowedDays(allowedDays.filter(d => d !== day));
                                                        } else {
                                                            setAllowedDays([...allowedDays, day]);
                                                        }
                                                    }}
                                                    className={`h-9 min-w-[40px] px-2 rounded-lg text-xs font-semibold transition-all ${allowedDays.includes(day)
                                                        ? 'bg-primary text-white shadow-sm ring-2 ring-primary ring-offset-1'
                                                        : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                                                        }`}
                                                >
                                                    {day}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Reserved Concurrency */}
                            <div className="w-full">
                                <label className="text-sm font-medium leading-normal text-slate-900 mb-1 block">Concurrent Calls</label>
                                <p className="text-sm text-slate-500 mb-2">Max number of simultaneous calls to place.</p>
                                <div className="flex flex-row items-center justify-between rounded-lg border border-slate-200 bg-white p-2">
                                    <button
                                        className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-slate-100 transition-colors disabled:opacity-50"
                                        onClick={() => setConcurrency(Math.max(1, concurrency - 1))}
                                        disabled={concurrency <= 1}
                                    >
                                        <Minus className="w-4 h-4 text-slate-500" />
                                    </button>
                                    <span className="text-sm font-semibold text-slate-900 select-none min-w-[20px] text-center">{concurrency}</span>
                                    <button
                                        className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-slate-100 transition-colors"
                                        onClick={() => setConcurrency(concurrency + 1)}
                                    >
                                        <Plus className="w-4 h-4 text-slate-500" />
                                    </button>
                                </div>

                                {/* Info Box */}
                                <div className="mt-3 flex gap-3 rounded-xl bg-primary/5 border border-primary/10 p-3">
                                    <Info className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                                    <div className="flex flex-col">
                                        <span className="text-sm text-slate-700">Estimated duration: <strong>{csvData ? Math.ceil(csvData.totalRows / concurrency) : '-'} min</strong></span>
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex w-full justify-end gap-3 pt-2">
                                <Button
                                    disabled={!csvData || !batchName.trim() || isLoading}
                                    className="min-w-[85px]"
                                    onClick={handleSend}
                                >
                                    {isLoading ? 'Sending...' : 'Send'}
                                </Button>
                            </div>
                        </div>

                        {/* Right Panel - Recipients Preview */}
                        <div className="flex-1 flex flex-col bg-white p-6 overflow-hidden">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-medium text-slate-900">Recipients</h3>
                                    {csvData && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium">
                                            <Users className="w-3 h-3" />
                                            {csvData.totalRows}
                                        </span>
                                    )}
                                </div>
                                {csvData && (
                                    <Button variant="outline" size="sm" onClick={clearCSV}>
                                        <X className="w-3.5 h-3.5 mr-1" />
                                        Clear
                                    </Button>
                                )}
                            </div>

                            {csvData ? (
                                <div className="flex-1 overflow-hidden rounded-xl border border-slate-200 bg-white">
                                    <div className="overflow-auto h-full">
                                        <table className="w-full text-sm">
                                            <thead className="sticky top-0 z-10">
                                                <tr className="bg-slate-50 border-b border-slate-200">
                                                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider w-12">
                                                        #
                                                    </th>
                                                    {csvData.headers.map((header, i) => (
                                                        <th
                                                            key={i}
                                                            className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap"
                                                        >
                                                            {header}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {csvData.rows.map((row, rowIndex) => (
                                                    <tr
                                                        key={rowIndex}
                                                        className="hover:bg-slate-50 transition-colors"
                                                    >
                                                        <td className="px-4 py-3 text-xs text-slate-400 font-medium">
                                                            {rowIndex + 1}
                                                        </td>
                                                        {row.map((cell, cellIndex) => (
                                                            <td
                                                                key={cellIndex}
                                                                className="px-4 py-3 text-slate-700 whitespace-nowrap"
                                                            >
                                                                {cell || <span className="text-slate-300">—</span>}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* Table Footer */}
                                    <div className="sticky bottom-0 bg-slate-50 border-t border-slate-200 px-4 py-2 flex items-center justify-between">
                                        <span className="text-xs text-slate-500">
                                            Showing {csvData.rows.length} of {csvData.totalRows} recipients
                                        </span>
                                        <span className="text-xs text-slate-400">
                                            {csvData.headers.length} columns
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50">
                                    <div className="text-center">
                                        <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                                            <FileSpreadsheet className="w-8 h-8 text-slate-300" />
                                        </div>
                                        <p className="text-sm font-medium text-slate-500 mb-1">No recipients yet</p>
                                        <p className="text-xs text-slate-400">Upload a CSV file to see your recipients here</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
