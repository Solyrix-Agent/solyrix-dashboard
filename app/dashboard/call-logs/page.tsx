"use client";

import { CallLogDetailPanel } from "@/components/call-log-detail-panel";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/date-range-picker";
import { History, Upload } from "lucide-react";
import React, { useEffect, useState, useMemo } from "react";

interface CallLog {
  id: string;
  origin: string;
  destination: string;
  duration: number;
  roomname: string;
  sipStatus?: string;
  sipStatusCode?: number;
  transcript: any;
  report: any;
  analytics?: {
    duration?: number;
    duration_category?: {
      human: number;
      agent: number;
      silence: number;
    };
    events?: Record<string, number>;
    sentiment?: {
      positive: number;
      negative: number;
      neutral: number;
      frustration: number;
    };
  };
  metadata: {
    recordingUrl: string;
  };
  createdAt: string;
}

export default function CallLogsPage() {
  const [callLogs, setCallLogs] = useState<CallLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCallLog, setSelectedCallLog] = useState<CallLog | null>(null);
  const [dateRange, setDateRange] = useState<[Date, Date]>(() => {
    if (typeof window === 'undefined') {
      return [new Date(), new Date()];
    }
    const stored = localStorage.getItem("callLogsDateRange");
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

  // Calculate min and max dates from call logs
  const { minDate, maxDate } = useMemo(() => {
    if (callLogs.length === 0) {
      return { minDate: new Date(), maxDate: new Date() };
    }
    const dates = callLogs.map(log => new Date(log.createdAt));
    return {
      minDate: new Date(Math.min(...dates.map(d => d.getTime()))),
      maxDate: new Date(Math.max(...dates.map(d => d.getTime())))
    };
  }, [callLogs]);

  // Initialize date range once data is loaded
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = localStorage.getItem("callLogsDateRange");
    if (!stored && callLogs.length > 0) {
      setDateRange([minDate, maxDate]);
    }
  }, [callLogs, minDate, maxDate]);

  // Persist date range changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (dateRange[0] && dateRange[1]) {
      localStorage.setItem("callLogsDateRange", JSON.stringify([
        dateRange[0].toISOString(),
        dateRange[1].toISOString()
      ]));
    }
  }, [dateRange]);

  // Filter logs by date range
  const filteredLogs = useMemo(() => {
    if (!dateRange[0] || !dateRange[1]) return callLogs;
    
    const start = new Date(dateRange[0]);
    start.setHours(0, 0, 0, 0);
    const end = new Date(dateRange[1]);
    end.setHours(23, 59, 59, 999);

    return callLogs.filter(log => {
      const logDate = new Date(log.createdAt);
      return logDate >= start && logDate <= end;
    });
  }, [callLogs, dateRange]);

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
    if (filteredLogs.length === 0) {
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
      'SIP Status',
      'SIP Status Code',
      'Recording URL',
      'Has Transcript',
      'Has Report',
      'Has Analytics'
    ];

    const rows = filteredLogs.map(log => [
      formatDate(log.createdAt),
      log.id,
      log.roomname,
      log.origin,
      log.destination,
      log.duration,
      formatDuration(log.duration),
      log.sipStatus || '',
      log.sipStatusCode || '',
      log.metadata.recordingUrl || '',
      Object.keys(log.transcript || {}).length > 0 ? 'Yes' : 'No',
      Object.keys(log.report || {}).length > 0 ? 'Yes' : 'No',
      Object.keys(log.analytics || {}).length > 0 ? 'Yes' : 'No'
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
    <div className="flex h-full w-full flex-1 gap-4 overflow-hidden">
      {/* Table Section - contracts when panel is open */}
      <div
        className={`flex flex-col rounded-lg bg-white px-6 py-5 border border-slate-200 shadow-sm transition-all duration-300 ease-in-out overflow-hidden ${selectedCallLog ? "w-[55%]" : "w-full"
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2 gap-4 mb-5">
          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 shadow-sm">
            <p className="text-sm font-medium text-slate-600">Total Calls</p>
            <p className="text-2xl font-semibold text-slate-900 mt-1">
              {loading ? "..." : filteredLogs.length}
            </p>
          </div>
          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 shadow-sm">
            <p className="text-sm font-medium text-slate-600">Total Duration</p>
            <p className="text-2xl font-semibold text-slate-900 mt-1">
              {loading
                ? "..."
                : formatDuration(filteredLogs.reduce((acc, log) => acc + (log.analytics?.duration ?? log.duration), 0))}
            </p>
          </div>
        </div>

        {/* Toolbar Section */}
        <div className="flex h-full flex-grow flex-col gap-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-row items-center justify-between">
              <DateRangePicker
                dateRange={dateRange}
                onDateRangeChange={setDateRange}
                minDate={minDate}
                maxDate={maxDate}
              />
              <div className="flex flex-row gap-2">
                <Button
                  className="px-0"
                  onClick={handleExport}
                  disabled={loading || filteredLogs.length === 0}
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
                      SIP Status
                    </td>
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
                  ) : filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-4 text-center text-text-sub-600">
                        No call logs found for selected date range
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((log) => (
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
                            {log.sipStatus || (log.sipStatusCode ? `${log.sipStatusCode}` : '-')}
                          </div>
                        </td>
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
          <div className="h-full rounded-lg bg-white border border-slate-200 shadow-sm overflow-hidden">
            <CallLogDetailPanel
              callLog={selectedCallLog}
              onClose={handleClosePanel}
            />
          </div>
        )}
      </div>
    </div>
  );
}
