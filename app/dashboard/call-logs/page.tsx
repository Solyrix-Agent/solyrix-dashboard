"use client";

import { CallLogDetailPanel } from "@/components/call-log-detail-panel";
import { Button } from "@/components/ui/button";
import { Calendar, Filter, History, Upload } from "lucide-react";
import React, { useEffect, useState } from "react";

interface CallLog {
  id: string;
  origin: string;
  destination: string;
  duration: number;
  roomname: string;
  sipStatus?: string;
  sipStatusCode?: number;
  metadata: {
    reportUrl: string;
    analyticsUrl: string;
    recordingUrl: string;
    transcriptUrl: string;
  };
  createdAt: string;
}

export default function CallLogsPage() {
  const [callLogs, setCallLogs] = useState<CallLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCallLog, setSelectedCallLog] = useState<CallLog | null>(null);

  useEffect(() => {
    const fetchCallLogs = async () => {
      try {
        const token = localStorage.getItem("authToken");

        if (!token) {
          throw new Error("No authentication token found. Please log in.");
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/getCallLogs`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          if (response.status === 403) {
            throw new Error("Access forbidden. Your token may be invalid or expired. Please log in again.");
          }
          if (response.status === 401) {
            throw new Error("Unauthorized. Please check your credentials.");
          }
          throw new Error(`Failed to fetch call logs: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        setCallLogs(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchCallLogs();
  }, []);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}m ${secs}s`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString('en-US', { month: 'short' });
    const year = date.getFullYear();
    const time = date.toLocaleString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });

    const getOrdinalSuffix = (day: number) => {
      if (day > 3 && day < 21) return 'th';
      switch (day % 10) {
        case 1: return 'st';
        case 2: return 'nd';
        case 3: return 'rd';
        default: return 'th';
      }
    };

    return `${day}${getOrdinalSuffix(day)} ${month} ${year}, ${time}`;
  };

  const handleExport = () => {
    if (callLogs.length === 0) {
      return;
    }

    const headers = [
      'Created At',
      'Session ID',
      'Room Name',
      'Origin',
      'Destination',
      'Duration (seconds)',
      'Duration (formatted)',
      'Recording URL',
      'Transcript URL'
    ];

    const rows = callLogs.map(log => [
      formatDate(log.createdAt),
      log.id,
      log.roomname,
      log.origin,
      log.destination,
      log.duration,
      formatDuration(log.duration),
      log.metadata.recordingUrl || '',
      log.metadata.transcriptUrl || ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `call-logs-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleRowClick = (log: CallLog) => {
    setSelectedCallLog(log);
  };

  const handleClosePanel = () => {
    setSelectedCallLog(null);
  };

  return (
    <div className="flex h-full w-full flex-1 gap-0 overflow-hidden">
      {/* Table Section - contracts when panel is open */}
      <div
        className={`flex flex-col rounded-md bg-white px-5 py-4 border border-slate-200 transition-all duration-300 ease-in-out overflow-hidden ${selectedCallLog ? "w-[55%]" : "w-full"
          }`}
      >
        {/* Header Section */}
        <div className="mb-4 flex items-center space-x-2">
          <History className="w-5 h-5 text-icon-sub-600" />
          <h1 className="text-lg font-medium leading-tight text-text-strong-950">
            Call History
          </h1>
        </div>

        {/* Metrics Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="p-4 rounded-lg border border-slate-200 bg-white">
            <p className="text-sm font-medium text-text-sub-600">Total Calls</p>
            <p className="text-2xl font-semibold text-text-strong-950 mt-1">
              {loading ? "..." : callLogs.length}
            </p>
          </div>
          <div className="p-4 rounded-lg border border-slate-200 bg-white">
            <p className="text-sm font-medium text-text-sub-600">Total Minutes</p>
            <p className="text-2xl font-semibold text-text-strong-950 mt-1">
              {loading
                ? "..."
                : Math.round(callLogs.reduce((acc, log) => acc + log.duration, 0) / 60)}
            </p>
          </div>
          <div className="p-4 rounded-lg border border-slate-200 bg-white">
            <p className="text-sm font-medium text-text-sub-600">Total Duration</p>
            <p className="text-2xl font-semibold text-text-strong-950 mt-1">
              {loading
                ? "..."
                : formatDuration(callLogs.reduce((acc, log) => acc + log.duration, 0))}
            </p>
          </div>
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
                <Button>
                  <Filter className="w-5 h-5 text-icon-sub-600" />
                  <div className="text-sm font-medium leading-normal text-text-sub-600">
                    Filter
                  </div>
                </Button>
              </div>
              <div className="flex flex-row gap-2">
                <Button
                  className="px-0"
                  onClick={handleExport}
                  disabled={loading || callLogs.length === 0}
                >
                  <div className="flex gap-1 border-r border-stroke-soft-200 p-2">
                    <Upload className="w-5 h-5 text-text-strong-950" />
                    <div className="text-sm font-medium leading-normal text-text-strong-950 px-1">
                      Export
                    </div>
                  </div>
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
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600 rounded-tl-[8px]">
                      Created At
                    </td>
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600">
                      Session ID
                    </td>
                    {!selectedCallLog && (
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600">
                        Room Name
                      </td>
                    )}
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600">
                      Destination
                    </td>
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600">
                      SIP Status Code
                    </td>
                    {!selectedCallLog && (
                      <>
                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600">
                          Recording
                        </td>
                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-slate-50 text-sm font-normal leading-tight text-text-sub-600">
                          Transcript
                        </td>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {loading ? (
                    <tr>
                      <td colSpan={10} className="p-4 text-center text-text-sub-600">
                        Loading...
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan={10} className="p-4 text-center text-red-600">
                        Error: {error}
                      </td>
                    </tr>
                  ) : callLogs.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-4 text-center text-text-sub-600">
                        No call logs found
                      </td>
                    </tr>
                  ) : (
                    callLogs.map((log) => (
                      <tr
                        key={log.id}
                        onClick={() => handleRowClick(log)}
                        className={`border-b transition-colors data-[state=selected]:bg-muted group cursor-pointer ${selectedCallLog?.id === log.id
                          ? "bg-blue-50 hover:bg-blue-100"
                          : "hover:bg-gray-50"
                          }`}
                      >
                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                          <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">
                            {formatDate(log.createdAt)}
                          </div>
                        </td>
                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                          <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">
                            {log.id}
                          </div>
                        </td>
                        {!selectedCallLog && (
                          <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                            <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">
                              {log.roomname}
                            </div>
                          </td>
                        )}
                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                          <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">
                            {log.destination.replace(/^\+/, '')}
                          </div>
                        </td>
                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                          <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">
                            {log.sipStatusCode || '200'}
                          </div>
                        </td>
                        {!selectedCallLog && (
                          <>
                            <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                              {log.metadata.recordingUrl ? (
                                <a
                                  href={log.metadata.recordingUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm font-normal text-blue-600 hover:underline"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  View
                                </a>
                              ) : (
                                <span className="text-sm text-text-sub-600">-</span>
                              )}
                            </td>
                            <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                              {log.metadata.transcriptUrl ? (
                                <a
                                  href={log.metadata.transcriptUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm font-normal text-blue-600 hover:underline"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  View
                                </a>
                              ) : (
                                <span className="text-sm text-text-sub-600">-</span>
                              )}
                            </td>
                          </>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Detail Panel - slides in from right */}
      <div
        className={`transition-all duration-300 ease-in-out overflow-hidden ${selectedCallLog ? "w-[45%] opacity-100" : "w-0 opacity-0"
          }`}
      >
        {selectedCallLog && (
          <CallLogDetailPanel
            callLog={selectedCallLog}
            onClose={handleClosePanel}
          />
        )}
      </div>
    </div>
  );
}
