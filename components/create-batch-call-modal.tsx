"use client";

import { Button } from '@/components/ui/button';
import { ArrowUpRight, CheckCircle, ChevronDown, ChevronLeft, ChevronRight, Clock, CloudUpload, DownloadCloud, FileSpreadsheet, Info, Minus, Plus, Trash2, Users, X } from 'lucide-react';
import React, { useCallback, useRef, useState } from 'react';

interface CreateBatchCallModalProps {
    isOpen: boolean;
    onClose: () => void;
}

interface CSVData {
    headers: string[];
    rows: string[][];
    fileName: string;
    totalRows: number;
}

export function CreateBatchCallModal({ isOpen, onClose }: CreateBatchCallModalProps) {
    const [csvData, setCsvData] = useState<CSVData | null>(null);
    const [isDragOver, setIsDragOver] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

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
                            <div className="flex flex-row items-center gap-1">
                                <Info className="w-3.5 h-3.5 text-slate-400" />
                                <div className="text-xs font-normal leading-none text-slate-500">Batch call cost $0.005 per dial</div>
                            </div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="flex w-full flex-grow overflow-hidden">
                        {/* Left Panel - Form */}
                        <div className="w-[560px] flex-shrink-0 flex flex-col gap-6 overflow-y-auto p-6 bg-slate-50 border-r border-slate-200">
                            {/* Batch Call Name */}
                            <div className="w-full">
                                <label className="text-sm font-medium leading-normal text-slate-900 mb-1.5 block">Batch Call Name</label>
                                <input
                                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white py-2 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                                    placeholder="Enter batch name..."
                                />
                            </div>

                            {/* From Number */}
                            <div className="w-full">
                                <label className="text-sm font-medium leading-normal text-slate-900 mb-1.5 block">From number</label>
                                <button
                                    type="button"
                                    className="flex h-10 w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                                >
                                    <span>Select a number...</span>
                                    <ChevronDown className="h-4 w-4 text-slate-400" />
                                </button>
                            </div>

                            {/* Upload Recipients */}
                            <div className="w-full">
                                <label className="text-sm font-medium leading-normal text-slate-900 mb-1.5 block">Upload Recipients</label>
                                <div className="flex items-center justify-between mb-2">
                                    <Button variant="outline" size="sm">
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
                                <div className="flex flex-row gap-2">
                                    <div className="flex-1 flex h-10 items-center justify-between rounded-lg border-2 border-primary bg-primary/5 px-3 cursor-pointer transition-colors">
                                        <span className="text-sm font-medium text-slate-900">Send Now</span>
                                        <CheckCircle className="w-5 h-5 text-primary" />
                                    </div>
                                    <div className="flex-1 flex h-10 items-center justify-between rounded-lg border border-slate-200 bg-white px-3 cursor-pointer hover:border-slate-300 transition-colors">
                                        <span className="text-sm font-medium text-slate-700">Schedule</span>
                                        <Clock className="w-5 h-5 text-slate-400" />
                                    </div>
                                </div>
                            </div>

                            {/* When Calls Can Run */}
                            <div className="flex w-full flex-row items-center justify-between">
                                <span className="text-sm font-medium text-slate-900">When Calls Can Run</span>
                                <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-2 py-1 cursor-pointer hover:bg-slate-200 transition-colors">
                                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                                    <span className="text-xs font-medium text-slate-600">00:00-23:59, Mon-Sun</span>
                                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                                </div>
                            </div>

                            {/* Reserved Concurrency */}
                            <div className="w-full">
                                <label className="text-sm font-medium leading-normal text-slate-900 mb-1 block">Reserved Concurrency for Other Calls</label>
                                <p className="text-sm text-slate-500 mb-2">Number of concurrency reserved for all other calls, such as inbound calls.</p>
                                <div className="flex flex-row items-center justify-between rounded-lg border border-slate-200 bg-white p-2">
                                    <button className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-slate-100 transition-colors">
                                        <Minus className="w-4 h-4 text-slate-500" />
                                    </button>
                                    <span className="text-sm font-semibold text-slate-900 select-none">5</span>
                                    <button className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-slate-100 transition-colors">
                                        <Plus className="w-4 h-4 text-slate-500" />
                                    </button>
                                </div>

                                {/* Info Box */}
                                <div className="mt-3 flex gap-3 rounded-xl bg-primary/5 border border-primary/10 p-3">
                                    <Info className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                                    <div className="flex flex-col">
                                        <span className="text-sm text-slate-700">Concurrency allocated to batch calling: <strong>15</strong></span>
                                        <a href="/billing" target="_blank" className="mt-1.5 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                                            Purchase more concurrency
                                            <ArrowUpRight className="w-3.5 h-3.5" />
                                        </a>
                                    </div>
                                </div>

                                {/* Terms */}
                                <div className="mt-6 flex flex-row gap-1 text-sm">
                                    <span className="text-slate-400">You've read and agree with the</span>
                                    <a href="https://www.retellai.com/legal/terms-of-service" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                        Terms of service.
                                    </a>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex w-full justify-end gap-3 pt-2">
                                <Button variant="outline">
                                    Save as draft
                                </Button>
                                <Button disabled={!csvData} className="min-w-[85px]">
                                    Send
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
