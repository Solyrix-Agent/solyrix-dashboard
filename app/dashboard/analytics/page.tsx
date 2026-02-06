"use client";

import "@/styles/loader.css";
import { useEffect, useMemo, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { DateRangePicker } from "@/components/date-range-picker";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as ReTooltip,
  XAxis,
} from "recharts";

// ---- Utils ----
function formatDurationHMS(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  let str = "";
  if (h > 0) str += `${h}h `;
  if (m > 0) str += `${m}m `;
  if (s > 0 || (!h && !m)) str += `${s}s`;
  return str.trim();
}

function getShortDate(date: string) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
  });
}

function getPersisted<T>(key: string, fallback: T, reviver?: (v: any) => T): T {
  if (typeof window === "undefined") return fallback;
  const stored = localStorage.getItem(key);
  if (!stored) return fallback;
  try {
    const parsed = JSON.parse(stored);
    return reviver ? reviver(parsed) : parsed;
  } catch {
    return fallback;
  }
}

// ---- Types ----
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
    keywords?: string[];
    topics?: string[];
    summary?: string;
    timeline?: Array<{
      timestamp: string;
      description: string;
    }>;
  };
  report?: any;
  transcript?: any;
  createdAt: string;
}

// ---- Components ----

function MetricCard({
  title,
  subtitle,
  value,
  loading,
  className = "",
}: {
  title: string;
  subtitle: string;
  value: string | number;
  loading?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative z-10 flex h-full flex-grow flex-col gap-4 ${className}`}
    >
      <div className="relative flex flex-col rounded-xl px-5 py-4 border border-slate-200 bg-white cursor-auto gap-3 h-full shadow-sm">
        <div className="relative gap-1">
          <div className="flex flex-row items-center gap-1">
            <div className="text-sm font-medium leading-normal text-slate-950 cursor-pointer">
              {title}
            </div>
          </div>
          <div className="text-xs font-normal leading-none text-slate-400">
            {subtitle}
          </div>
        </div>
        <div className="flex flex-grow flex-col" style={{ minHeight: "32px" }}>
          <div className="flex h-full max-h-[300px] flex-grow flex-row -mt-1 items-center gap-2">
            {loading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="font-medium text-slate-950 text-[32px]">
                {value}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function AreaChartCard({
  title,
  subtitle,
  data,
  dataKey,
  color = "#6895FF",
  loading,
  className = "",
}: {
  title: string;
  subtitle: string;
  data: any[];
  dataKey: string;
  color?: string;
  loading?: boolean;
  className?: string;
}) {
  return (
    <div className={`relative z-10 flex h-full flex-grow flex-col gap-4 ${className}`}>
      <div className="relative flex flex-col rounded-xl px-5 py-4 border border-slate-200 bg-white cursor-auto gap-3 h-full shadow-sm">
        <div className="relative gap-1">
          <div className="flex flex-row items-center gap-1">
            <div className="text-sm font-medium leading-normal text-slate-950 cursor-pointer">
              {title}
            </div>
          </div>
          <div className="text-xs font-normal leading-none text-slate-400">
            {subtitle}
          </div>
        </div>
        <div className="flex flex-grow flex-col h-[200px] w-full">
          {loading ? (
            <Skeleton className="w-full h-full rounded-md" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id={`color-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  minTickGap={30}
                />
                <ReTooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={dataKey}
                  stroke={color}
                  fillOpacity={1}
                  fill={`url(#color-${dataKey})`}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

function PieChartCard({
  title,
  subtitle,
  data,
  colors,
  loading,
  className = "",
}: {
  title: string;
  subtitle: string;
  data: { name: string; value: number }[];
  colors: string[];
  loading?: boolean;
  className?: string;
}) {
  return (
    <div className={`relative z-10 flex h-full flex-grow flex-col gap-4 ${className}`}>
      <div className="relative flex flex-col rounded-xl px-5 py-4 border border-slate-200 bg-white cursor-auto gap-3 h-full shadow-sm">
        <div className="relative gap-1">
          <div className="flex flex-row items-center gap-1">
            <div className="text-sm font-medium leading-normal text-slate-950 cursor-pointer">
              {title}
            </div>
          </div>
          <div className="text-xs font-normal leading-none text-slate-400">
            {subtitle}
          </div>
        </div>
        <div className="flex flex-grow flex-col h-[240px] w-full items-center justify-center">
          {loading ? (
            <Skeleton className="w-[220px] h-[220px] rounded-full" />
          ) : (
            <div className="relative w-full h-full flex flex-col items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius="40%"
                    outerRadius="60%"
                    paddingAngle={0}
                    dataKey="value"
                    stroke="none"
                  >
                    {data.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={colors[index % colors.length]}
                      />
                    ))}
                  </Pie>
                  <ReTooltip />
                </PieChart>
              </ResponsiveContainer>
              {/* Custom Legend */}
              <div className="flex flex-wrap justify-center gap-3 mt-2">
                {data.map((entry, index) => (
                  <div key={entry.name} className="flex items-center gap-1.5">
                    <div
                      className="w-2.5 h-2.5 rounded-[2px]"
                      style={{
                        backgroundColor: colors[index % colors.length],
                      }}
                    />
                    <span className="text-xs text-slate-500">
                      {entry.name}
                      <span className="font-medium text-slate-900 ml-1">
                        {entry.value}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AnalyticsDashboardPage() {
  const [callLogs, setCallLogs] = useState<CallLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // --- Date Range State ---
  const [dateRange, setDateRange] = useState<[Date, Date]>(() => {
    return getPersisted("analyticsDateRange", [new Date(), new Date()], (arr) => {
      if (Array.isArray(arr) && arr.length === 2) {
        return [new Date(arr[0]), new Date(arr[1])];
      }
      return [new Date(), new Date()];
    });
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
            throw new Error("Access forbidden. Valid token required.");
          }
          if (response.status === 401) {
            throw new Error("Unauthorized.");
          }
          throw new Error(`Failed to fetch: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        setCallLogs(data);
      } catch (err) {
        console.error("Failed to fetch analytics data", err);
        toast({
          title: "Error fetching data",
          description: err instanceof Error ? err.message : "Ensure you are logged in.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchCallLogs();
  }, [toast]);

  // --- Data processing ---
  const allDates = useMemo(
    () =>
      callLogs
        .map((l) => new Date(l.createdAt))
        .filter((d) => !isNaN(d.getTime()))
        .sort((a, b) => a.getTime() - b.getTime()),
    [callLogs]
  );

  const minDate = allDates[0] || new Date();
  const maxDate = allDates[allDates.length - 1] || new Date();

  const hasInitializedRange = useRef(false);

  // Persist date range whenever it changes, but only after initialization
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (hasInitializedRange.current) {
      const start = dateRange[0] ? dateRange[0].toISOString() : null;
      const end = dateRange[1] ? dateRange[1].toISOString() : null;
      if (start && end) {
        localStorage.setItem("analyticsDateRange", JSON.stringify([start, end]));
      }
    }
  }, [dateRange]);

  // Initialize date range on first load if empty
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!hasInitializedRange.current && callLogs.length > 0) {
      const stored = localStorage.getItem("analyticsDateRange");
      if (!stored) {
        const min = new Date(Math.min(...allDates.map(d => d.getTime())));
        const max = new Date(Math.max(...allDates.map(d => d.getTime())));
        if (!isNaN(min.getTime())) {
          setDateRange([min, max]);
        }
      }
      hasInitializedRange.current = true;
    }
  }, [callLogs, allDates]);


  const filteredLogs = useMemo(() => {
    // Filter out "ghost" calls if needed, or keep all. 
    // Assuming we want all valid calls.
    const validLogs = callLogs;

    if (!dateRange[0] || !dateRange[1]) return validLogs;
    const start = new Date(dateRange[0]);
    start.setHours(0, 0, 0, 0);
    const end = new Date(dateRange[1]);
    end.setHours(23, 59, 59, 999);

    return validLogs.filter((log) => {
      const d = new Date(log.createdAt);
      return d >= start && d <= end;
    });
  }, [callLogs, dateRange]);

  // --- Metrics ---
  const totalCallCount = filteredLogs.length;

  const totalDuration = filteredLogs.reduce((acc, l) => {
    // Prefer analytics duration if available, fallback to log duration
    const duration = l.analytics?.duration ?? l.duration;
    return acc + duration;
  }, 0);

  const totalAgentDuration = filteredLogs.reduce((acc, l) => {
    return acc + (l.analytics?.duration_category?.agent ?? 0);
  }, 0);

  const totalHumanDuration = filteredLogs.reduce((acc, l) => {
    return acc + (l.analytics?.duration_category?.human ?? 0);
  }, 0);

  const totalSilenceDuration = filteredLogs.reduce((acc, l) => {
    return acc + (l.analytics?.duration_category?.silence ?? 0);
  }, 0);

  const uniqueUsers = (() => {
    const allNumbers = new Set<string>();

    filteredLogs.forEach((log) => {
      // Normalize phone numbers if possible
      if (log.origin) allNumbers.add(log.origin);
      if (log.destination) allNumbers.add(log.destination);
    });

    return allNumbers.size;
  })();

  const busyCalls = filteredLogs.filter((log) =>
    log.sipStatusCode === 486
  ).length;

  const answeredCalls = filteredLogs.filter((log) =>
    log.sipStatusCode === 0
  ).length;

  const failedCalls = filteredLogs.filter((log) =>
    log.sipStatusCode === 400
  ).length;

  // Chart Data Preparation
  const callsPerDay = useMemo(() => {
    const map: Record<string, number> = {};
    filteredLogs.forEach((l) => {
      const d = getShortDate(l.createdAt);
      map[d] = (map[d] || 0) + 1;
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => new Date(a.name).getTime() - new Date(b.name).getTime());
  }, [filteredLogs]);

  const callCompletionStats = useMemo(() => {
    // Determine success based on duration or specific status
    const successful = filteredLogs.filter(l => l.duration > 0).length;
    const unsuccessful = filteredLogs.length - successful;
    return [
      { name: "Successful", value: successful },
      { name: "Unsuccessful", value: unsuccessful },
    ];
  }, [filteredLogs]);

  const callDirectionStats = useMemo(() => {
    // Naively assume length of origin > length of destination means incoming from user?
    // Or check if origin is one of our system numbers.
    // Without strict direction field, we can only guess or leave as 50/50 placeholder calculation
    // Let's assume most are Outbound for now unless we have a 'direction' field.
    // Or we can check if 'origin' looks like a SIP extension (short) vs PSTN (long).

    // Placeholder logic: 
    const incoming = 0;
    const outgoing = filteredLogs.length;

    return [
      { name: "Incoming", value: incoming },
      { name: "Outgoing", value: outgoing },
    ];
  }, [filteredLogs]);

  const disconnectionReasons = useMemo(() => {
    // Extract disconnect reasons from analytics reports
    const disconnectReasons: Record<string, number> = {};
    
    filteredLogs.forEach((log) => {
      if (log.report && log.report.events) {
        const closeEvent = log.report.events.find((e: any) => e.type === "close");
        if (closeEvent?.reason) {
          const reason = closeEvent.reason.replace(/_/g, " ");
          disconnectReasons[reason] = (disconnectReasons[reason] || 0) + 1;
        }
      }
    });

    // Show placeholder categories when no data
    if (Object.keys(disconnectReasons).length === 0) {
      return [
        { name: "Participant disconnected", value: 0 },
        { name: "User hangup", value: 0 },
        { name: "Agent hangup", value: 0 },
      ];
    }

    return Object.entries(disconnectReasons).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
    }));
  }, [filteredLogs]);

  const userSentiment = useMemo(() => {
    // Aggregate sentiment data from all calls
    const totalSentiment = {
      positive: 0,
      neutral: 0,
      negative: 0,
      frustration: 0,
    };
    
    let callsWithSentiment = 0;
    
    filteredLogs.forEach((log) => {
      if (log.analytics?.sentiment) {
        totalSentiment.positive += log.analytics.sentiment.positive;
        totalSentiment.neutral += log.analytics.sentiment.neutral;
        totalSentiment.negative += log.analytics.sentiment.negative;
        totalSentiment.frustration += log.analytics.sentiment.frustration;
        callsWithSentiment++;
      }
    });

    // Show categories even with no data
    if (callsWithSentiment === 0) {
      return [
        { name: "Positive", value: 0 },
        { name: "Neutral", value: 0 },
        { name: "Negative", value: 0 },
        { name: "Frustration", value: 0 },
      ];
    }

    // Average the sentiment and return only non-zero values
    return [
      { name: "Positive", value: Math.round((totalSentiment.positive / callsWithSentiment) * 100) },
      { name: "Neutral", value: Math.round((totalSentiment.neutral / callsWithSentiment) * 100) },
      { name: "Negative", value: Math.round((totalSentiment.negative / callsWithSentiment) * 100) },
      { name: "Frustration", value: Math.round((totalSentiment.frustration / callsWithSentiment) * 100) },
    ].filter(item => item.value > 0);
  }, [filteredLogs]);

  // New metrics from analytics
  const durationBreakdown = useMemo(() => {
    const totalBreakdown = {
      agent: 0,
      human: 0,
      silence: 0,
    };
    
    let callsWithBreakdown = 0;
    
    filteredLogs.forEach((log) => {
      if (log.analytics?.duration_category) {
        totalBreakdown.agent += log.analytics.duration_category.agent;
        totalBreakdown.human += log.analytics.duration_category.human;
        totalBreakdown.silence += log.analytics.duration_category.silence;
        callsWithBreakdown++;
      }
    });

    if (callsWithBreakdown > 0) {
      return [
        { name: "Agent", value: Math.round(totalBreakdown.agent) },
        { name: "Human", value: Math.round(totalBreakdown.human) },
        { name: "Silence", value: Math.round(totalBreakdown.silence) },
      ];
    }

    // Show categories even with no data
    return [
      { name: "Agent", value: 0 },
      { name: "Human", value: 0 },
      { name: "Silence", value: 0 },
    ];
  }, [filteredLogs]);

  const eventScores = useMemo(() => {
    const totalEvents: Record<string, number> = {};
    let callsWithEvents = 0;
    
    filteredLogs.forEach((log) => {
      if (log.analytics?.events) {
        Object.entries(log.analytics.events).forEach(([key, value]) => {
          totalEvents[key] = (totalEvents[key] || 0) + (value as number);
        });
        callsWithEvents++;
      }
    });

    if (callsWithEvents > 0) {
      return Object.entries(totalEvents)
        .map(([name, value]) => ({
          name: name.charAt(0).toUpperCase() + name.slice(1),
          value: Math.round((value / callsWithEvents) * 100),
        }))
        .filter(item => item.value > 0);
    }

    return [];
  }, [filteredLogs]);

  return (
    <div className="w-full min-h-0">
      <div className="relative z-10 flex flex-1 min-h-0 flex-col pl-4 py-4 pr-4">
        {/* Header */}
        <div className="flex h-full flex-col gap-4">
          <div className="flex flex-col gap-4">
            <div className="flex cursor-pointer flex-row items-center gap-2">
              <div className="text-2xl font-semibold leading-normal text-slate-900">
                Analytics
              </div>
            </div>
            <div className="flex flex-row justify-between items-center flex-wrap gap-2">
              <DateRangePicker
                dateRange={dateRange}
                onDateRangeChange={setDateRange}
                minDate={minDate}
                maxDate={maxDate}
              />
            </div>
          </div>

          {/* Content Grid */}
          <div className="relative flex-grow min-h-0">
            <div className="relative">
              <div className="flex flex-wrap gap-2.5 pb-2.5">
                {/* Row 1 Metrics */}
                <MetricCard
                  title="Call Counts"
                  subtitle="All agents"
                  value={totalCallCount}
                  loading={isLoading}
                  className="flex-1 min-w-[200px]"
                />
                <MetricCard
                  title="Unique Users"
                  subtitle="All agents"
                  value={uniqueUsers}
                  loading={isLoading}
                  className="flex-1 min-w-[200px]"
                />
                <MetricCard
                  title="Total Duration"
                  subtitle="All calls"
                  value={formatDurationHMS(totalDuration)}
                  loading={isLoading}
                  className="flex-1 min-w-[200px]"
                />
                <MetricCard
                  title="Busy Calls"
                  subtitle="All agents"
                  value={busyCalls}
                  loading={isLoading}
                  className="flex-1 min-w-[200px]"
                />
                <MetricCard
                  title="Answered Calls"
                  subtitle="All agents"
                  value={answeredCalls}
                  loading={isLoading}
                  className="flex-1 min-w-[200px]"
                />
                <MetricCard
                  title="Failed Calls"
                  subtitle="All agents"
                  value={failedCalls}
                  loading={isLoading}
                  className="flex-1 min-w-[200px]"
                />

                {/* Row 2 Main Chart */}
                <AreaChartCard
                  title="Call Counts"
                  subtitle="All agents"
                  data={callsPerDay}
                  dataKey="value"
                  color="#6895FF"
                  loading={isLoading}
                  className="flex-[2] min-w-[500px]"
                />
              </div>

              <div className="flex flex-wrap gap-2.5 pb-20">
                {/* Row 3 - Charts */}

                <PieChartCard
                  title="Call Successful"
                  subtitle="All agents"
                  data={callCompletionStats}
                  colors={["#10b981", "#ef4444"]} // Success (green), Unsuccess (red)
                  loading={isLoading}
                  className="flex-1 min-w-[300px]"
                />

                <PieChartCard
                  title="Disconnection Reason"
                  subtitle="All agents"
                  data={disconnectionReasons}
                  colors={["#6895FF", "#50CEFB", "#935AF6", "#10b981"]}
                  loading={isLoading}
                  className="flex-1 min-w-[300px]"
                />

                <PieChartCard
                  title="User Sentiment"
                  subtitle="All agents"
                  data={userSentiment}
                  colors={["#10b981", "#64748b", "#ef4444", "#f97316"]} // Positive (green), Neutral (gray), Negative (red), Frustration (orange)
                  loading={isLoading}
                  className="flex-1 min-w-[300px]"
                />

                <PieChartCard
                  title="Phone I/O"
                  subtitle="All agents"
                  data={callDirectionStats}
                  colors={["#50CEFB", "#935AF6"]}
                  loading={isLoading}
                  className="flex-1 min-w-[300px]"
                />

                <PieChartCard
                  title="Call Duration Breakdown"
                  subtitle="Agent, Human, Silence"
                  data={durationBreakdown}
                  colors={["#10b981", "#8b5cf6", "#64748b"]} // Agent (green), Human (purple), Silence (gray)
                  loading={isLoading}
                  className="flex-1 min-w-[300px]"
                />

                <PieChartCard
                  title="Event Scores"
                  subtitle="Conversation patterns"
                  data={eventScores}
                  colors={["#3b82f6", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#ef4444"]} // Multiple colors for events
                  loading={isLoading}
                  className="flex-1 min-w-[300px]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
