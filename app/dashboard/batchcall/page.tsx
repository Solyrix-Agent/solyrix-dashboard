"use client";

import React, { useState } from 'react';
import { Calendar, Layers, Plus } from 'lucide-react';
import { CreateBatchCallModal } from '@/components/create-batch-call-modal';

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

    return (
        <div className="relative flex flex-col bg-white py-4 -m-8 w-[calc(100%+4rem)] h-[calc(100%+4rem)]">
            <div className="relative z-10 flex-1 rounded-md p-4">
                {/* Header Section */}
                <div className="absolute left-4 top-4 z-20 flex items-center space-x-2">
                    <Layers className="w-5 h-5 text-icon-sub-600" />
                    <h1 className="text-sm font-medium leading-tight text-text-strong-950">Batch Calls</h1>
                </div>

                {/* Toolbar Section */}
                <div className="flex h-full flex-grow flex-col gap-4 pt-8">
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-row items-start justify-between">
                            <div className="flex gap-2">
                                <button className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-2 gap-2 rounded-lg" type="button">
                                    <Calendar className="w-5 h-5 text-icon-sub-600" />
                                    <span className="text-text-sub-600">Date Range</span>
                                </button>
                            </div>
                            <div className="flex flex-row gap-2">
                                <button
                                    className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-accent hover:bg-accent-foreground text-accent-foreground h-9 px-3 gap-2 rounded-lg"
                                    type="button"
                                    onClick={() => setIsCreateModalOpen(true)}
                                >
                                    <Plus className="w-3.5 h-3.5 text-white" />
                                    <span className="text-sm font-medium leading-normal text-white">Add</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Table Section */}
                    <div className="relative flex-grow">
                        <div className="absolute bottom-0 left-0 right-0 top-0 overflow-x-auto">
                            <table className="caption-bottom text-sm w-full">
                                <thead className="[&_tr]:border-b sticky top-0 z-10 bg-background">
                                    <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600 rounded-tl-[8px]">Batch Name</td>
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Time Created</td>
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Total Calls</td>
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Status</td>
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Est. Cost</td>
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Batch ID</td>
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Success Rate</td>
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Avg Sentiment</td>
                                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Actions</td>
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
                                            <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                                                <div className="flex items-center">
                                                    <div className="relative flex h-full items-center">
                                                        <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: data.sentiment === "Negative" ? 'var(--icon-error-base)' : data.sentiment === "Positive" ? 'var(--icon-success-base)' : 'var(--icon-information-base)' }} />
                                                    </div>
                                                    <div className="ml-2 flex flex-col justify-center">
                                                        <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.sentiment}</div>
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
            <CreateBatchCallModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
            />
        </div >
    );
}
