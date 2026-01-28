"use client";

import React, { useState } from 'react';
import { Calendar, Layers, Plus, Phone } from 'lucide-react';
import { CreateBatchCallModal } from '@/components/create-batch-call-modal';
import { Button } from '@/components/ui/button';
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

const BATCH_DATA = [
    {
        batchName: "Outreach Campaign Jan",
        time: "2026-01-26 13:10:35 IST",
        totalCalls: 120,
        status: "completed",
        cost: "$12.50",
        id: "batch_84797baa37f513794aef3460053",
        successRate: "85%",
        sentiment: "Positive",
    },
    {
        batchName: "Followup Batch A",
        time: "2026-01-26 08:36:43 IST",
        totalCalls: 45,
        status: "processing",
        cost: "$4.10",
        id: "batch_ab260f81c82766c878929825558",
        successRate: "PENDING",
        sentiment: "Neutral",
    },
    {
        batchName: "Cold Leads Q1",
        time: "2026-01-26 07:54:58 IST",
        totalCalls: 300,
        status: "completed",
        cost: "$28.30",
        id: "batch_70f44239dc2585916767c1d6803",
        successRate: "42%",
        sentiment: "Negative",
    },
    {
        batchName: "Survey Batch 2",
        time: "2026-01-24 19:40:01 IST",
        totalCalls: 88,
        status: "completed",
        cost: "$8.90",
        id: "batch_f7e03ba9c38cc1b9b916708287c",
        successRate: "91%",
        sentiment: "Positive",
    }
];

export default function BatchCallPage() {
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isCallModalOpen, setIsCallModalOpen] = useState(false);
    const [phoneNumber, setPhoneNumber] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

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

        setIsLoading(true);
        try {
            const token = localStorage.getItem("authToken");
            if (!token) {
                throw new Error("No authentication token found. Please log in.");
            }

            const roomname = generateRoomName();
            const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/call`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    number: phoneNumber,
                    roomname: roomname,
                }),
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
                        <div className="flex gap-2">
                            <Button>
                                <Calendar className="w-5 h-5 text-icon-sub-600" />
                                <span className="text-text-sub-600">Date Range</span>
                            </Button>
                        </div>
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
                                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600">Completion Percentage</td>
                                </tr>
                            </thead>
                            <tbody className="[&_tr:last-child]:border-0">
                                {BATCH_DATA.map((data, index) => (
                                    <tr key={index} className="border-b transition-colors data-[state=selected]:bg-muted group cursor-pointer hover:bg-white">
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                            <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.batchName}</div>
                                        </td>
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                            <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.time}</div>
                                        </td>
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                            <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.totalCalls}</div>
                                        </td>
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                            <div className="flex items-center">
                                                <div className="relative flex h-full items-center">
                                                    <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: data.status === "processing" ? 'var(--icon-information-base)' : 'var(--icon-success-base)' }} />
                                                </div>
                                                <div className="ml-2 flex flex-col justify-center">
                                                    <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600 capitalize">{data.status}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                            <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.cost}</div>
                                        </td>
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                            <div className="relative z-0 inline-flex shrink grow basis-0 items-center gap-0.5 overflow-hidden">
                                                <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap pr-6 text-text-sub-600">{data.id}</div>
                                            </div>
                                        </td>
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                            <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.successRate}</div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            <CreateBatchCallModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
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
