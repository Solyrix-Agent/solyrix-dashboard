"use client";

import React from 'react';
import { ChevronLeft, Info, ChevronDown, DownloadCloud, CloudUpload, CheckCircle, Clock, ChevronRight, Minus, Plus, ArrowUpRight } from 'lucide-react';

interface CreateBatchCallModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function CreateBatchCallModal({ isOpen, onClose }: CreateBatchCallModalProps) {
    if (!isOpen) return null;

    return (
        <div
            className="ReactModal__Overlay ReactModal__Overlay--after-open"
            style={{
                position: 'fixed',
                inset: '0px',
                backgroundColor: 'rgb(0, 0, 0)',
                zIndex: 1000
            }}
        >
            <div
                className="ReactModal__Content ReactModal__Content--after-open bg-white"
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                style={{
                    position: 'fixed',
                    inset: '0px',
                    padding: '0px',
                    border: 'none',
                    borderRadius: '0px',
                    background: 'var(--02-tokens-bg-weak-50)'
                }}
            >
                <div className="z-10 flex h-full flex-col">
                    <div className="flex flex-row items-center p-3">
                        <button
                            onClick={onClose}
                            className="items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground inline-flex h-8 w-8 rounded-lg"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <div className="ml-3 inline-flex flex-col">
                            <div className="text-lg font-medium leading-normal text-text-strong-950">Create a batch call</div>
                            <div className="flex flex-row items-center">
                                <Info className="w-4 h-4 text-icon-sub-600" />
                                <div className="text-xs font-normal leading-none text-text-sub-600 px-1">Batch call cost $0.005 per dial</div>
                            </div>
                        </div>
                    </div>
                    <div className="flex w-full flex-grow overflow-hidden">
                        <div className="inline-flex w-[560px] flex-shrink-0 flex-col gap-6 overflow-y-auto p-5">
                            <div className="w-full">
                                <div className="text-sm font-medium leading-normal text-text-strong-950">Batch Call Name</div>
                                <input
                                    className="flex h-10 w-full rounded-md border border-input bg-background py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 px-3"
                                    placeholder="Enter"
                                    defaultValue=""
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium">From number</label>
                                <button type="button" role="combobox" aria-controls="radix-_r_15_" aria-expanded="false" aria-autocomplete="none" dir="ltr" data-state="closed" className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none data-[state=open]:ring-2 data-[state=open]:ring-ring data-[state=open]:ring-offset-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1 hover:shadow-[0px_0px_0px_3px_theme(colors.bg-weak-50)] [&[data-state=open]>svg]:rotate-180 text-left">
                                    <span style={{ pointerEvents: 'none' }}></span>
                                    <ChevronDown className="ml-2 h-4 w-4 opacity-50 transition-transform duration-200" aria-hidden="true" />
                                </button>
                            </div>
                            <div className="w-full">
                                <div className="text-sm font-medium leading-normal text-text-strong-950">Upload Recipients</div>
                                <button className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground rounded-md mt-1 h-8 px-1.5">
                                    <DownloadCloud className="w-4 h-4 text-icon-sub-600" />
                                    <div className="text-sm font-medium leading-normal text-text-sub-600">Download the template</div>
                                </button>
                                <div role="presentation" tabIndex={0} className="mt-1 flex h-[142px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#c9cfd8] p-8">
                                    <input accept="text/csv,.csv" multiple tabIndex={-1} type="file" style={{ border: '0px', clip: 'rect(0px, 0px, 0px, 0px)', clipPath: 'inset(50%)', height: '1px', margin: '0px -1px -1px 0px', overflow: 'hidden', padding: '0px', position: 'absolute', width: '1px', whiteSpace: 'nowrap' }} />
                                    <CloudUpload className="w-10 h-10 text-icon-strong-950" />
                                    <div className="text-sm font-medium leading-normal text-text-strong-950 mt-3 text-center">Choose a csv or drag & drop it here.</div>
                                    <div className="text-xs font-normal leading-none text-center text-text-sub-600">Up to 50 MB</div>
                                </div>
                            </div>
                            <div className="w-full">
                                <div className="text-sm font-medium leading-normal text-text-strong-950">When to send the calls</div>
                                <div className="mt-1 flex flex-row gap-2">
                                    <div className="inline-flex h-10 w-full items-center justify-between gap-3.5 rounded-lg border border-primary-base px-3 cursor-pointer">
                                        <div className="text-sm font-medium leading-normal text-text-strong-950">Send Now</div>
                                        <CheckCircle className="w-5 h-5 text-primary" />
                                    </div>
                                    <div className="inline-flex h-10 w-full items-center justify-between gap-3.5 rounded-lg border border-stroke-soft-200  px-3 cursor-pointer">
                                        <div className="text-sm font-medium leading-normal text-text-strong-950">Schedule</div>
                                        <Clock className="w-5 h-5 text-muted-foreground" />
                                    </div>
                                </div>
                            </div>
                            <div className="flex w-full flex-row items-center justify-between">
                                <div className="text-sm font-medium leading-normal text-text-strong-950">When Calls Can Run</div>
                                <div className="flex items-center gap-1 rounded-sm bg-neutral-50 p-0.5 transition-colors cursor-pointer hover:bg-neutral-100">
                                    <Info className="w-4 h-4 text-icon-sub-600" />
                                    <div className="text-xs font-normal leading-none text-text-sub-600">00:00-23:59, Mon-Sun</div>
                                    <ChevronRight className="w-4 h-4 text-icon-sub-600" />
                                </div>
                            </div>
                            <div className="w-full">
                                <div className="text-sm font-medium leading-normal text-text-strong-950">Reserved Concurrency for Other Calls</div>
                                <div className="text-sm font-normal leading-tight mt-1 text-neutral-600">Number of concurrency reserved for all other calls, such as inbound calls.</div>
                                <div className="mt-1 flex flex-row items-center justify-between rounded-lg border border-stroke-soft-200 p-2">
                                    <div className="cursor-pointer">
                                        <Minus className="w-5 h-5 text-icon-sub-600" />
                                    </div>
                                    <div className="text-sm font-normal leading-tight text-text-strong-950 select-none">5</div>
                                    <div className="cursor-pointer">
                                        <Plus className="w-5 h-5 text-icon-sub-600" />
                                    </div>
                                </div>
                                <div className="mt-2 flex w-full gap-2.5 rounded-lg bg-state-information-lighter p-2">
                                    <Info className="w-5 h-5 text-primary" />
                                    <div className="flex flex-col">
                                        <div className="text-sm font-normal leading-tight select-none text-text-strong-950">Concurrency allocated to batch calling: 15</div>
                                        <a href="/billing" target="_blank" className="mt-2 flex flex-row gap-1">
                                            <div className="text-sm font-medium leading-normal inline-flex select-none text-text-strong-950">Purchase more concurrency</div>
                                            <ArrowUpRight className="w-4 h-4 text-icon-strong-950" />
                                        </a>
                                    </div>
                                </div>
                                <div className="mt-6 flex flex-row gap-1">
                                    <div className="text-sm font-normal leading-tight text-text-soft-400">You’ve read and agree with the</div>
                                    <a href="https://www.retellai.com/legal/terms-of-service" target="_blank" rel="noopener noreferrer">
                                        <div className="text-sm font-normal leading-tight text-text-sub-600">Terms of service.</div>
                                    </a>
                                </div>
                            </div>
                            <div className="flex w-full justify-end gap-3">
                                <button className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-2">Save as draft</button>
                                <button className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-2 w-[85px]" disabled>Send</button>
                            </div>
                        </div>
                        <div className="bg inline-flex min-w-[519px] flex-shrink-0 flex-grow flex-col items-start justify-start gap-4 bg-white p-5" style={{ height: 'calc(-56px + 100vh)', width: 'calc(-800px + 100vw)', overflow: 'scroll' }}>
                            <div className="text-sm font-medium leading-normal text-text-strong-950">Recipients</div>
                            <div className="flex h-full w-full flex-grow items-center justify-center">
                                <div className="text-sm font-normal leading-tight text-text-sub-600">Please upload recipients first</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
