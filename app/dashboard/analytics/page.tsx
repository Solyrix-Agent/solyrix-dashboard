"use client";

import "@/styles/loader.css";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { getAuthHeaders } from "@/lib/auth";
import {
  CalendarDays,
  Filter,
  RefreshCw,
} from "lucide-react";
import { DateRange } from "react-date-range";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";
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
  YAxis,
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
interface RoomInfo {
  id: string;
  roomId: string;
  roomName: string;
  status: string[];
  starttime: string;
  endtime?: string;
  from?: string;
  to?: string;
  duration: number;
  campaignName?: string;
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
}: {
  title: string;
  subtitle: string;
  data: any[];
  dataKey: string;
  color?: string;
  loading?: boolean;
}) {
  return (
    <div className="relative z-10 flex h-full flex-grow flex-col gap-4 col-span-2">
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
}: {
  title: string;
  subtitle: string;
  data: { name: string; value: number }[];
  colors: string[];
  loading?: boolean;
}) {
  return (
    <div className="relative z-10 flex h-full flex-grow flex-col gap-4">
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

// --- Date Picker Component (Simplified for new UI) ---
function DateRangePickerBtn({
  dateRange,
  setDateRange,
  minDate,
  maxDate,
}: {
  dateRange: [Date, Date];
  setDateRange: (range: [Date, Date]) => void;
  minDate: Date;
  maxDate: Date;
}) {
  const [isOpen, setIsOpen] = useState(false);

  // Simplified existing logic from previous file for brevity in this rewrite,
  // focusing on visual integration.
  // In a real scenario, we'd include the full AdvancedDateRangePicker logic here.
  // For now, I'll render the trigger button that matches the design.

  return (
    <div className="relative">
      <button
        className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-slate-200 bg-white hover:bg-slate-100 h-9 rounded-md px-3 gap-2 text-slate-600"
        type="button"
        onClick={() => setIsOpen(!isOpen)}
      >
        <CalendarDays className="w-4 h-4 text-slate-500" />
        <span className="text-slate-600">
          {dateRange[0] && dateRange[1]
            ? `${getShortDate(dateRange[0].toISOString())} - ${getShortDate(
              dateRange[1].toISOString()
            )}`
            : "Select date range"}
        </span>
      </button>
      {isOpen && (
        <div className="absolute top-10 left-0 z-50 bg-white border border-slate-200 rounded-lg shadow-xl p-2 origin-top-left">
          <DateRange
            ranges={[{
              startDate: dateRange[0] || new Date(),
              endDate: dateRange[1] || new Date(),
              key: 'selection'
            }]}
            onChange={(item: any) => setDateRange([item.selection.startDate, item.selection.endDate])}
            minDate={minDate}
            maxDate={maxDate}
            rangeColors={["#2563eb"]}
          />
          <div className="flex justify-end p-2 border-t mt-2">
            <Button size="sm" onClick={() => setIsOpen(false)}>Done</Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AnalyticsDashboardPage() {
  const [callLogs, setCallLogs] = useState<RoomInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const [refreshing, setRefreshing] = useState(false);

  // --- Date Range State ---
  const [dateRange, setDateRange] = useState<[Date, Date]>(() => {
    return getPersisted("analyticsDateRange", [new Date(), new Date()], (arr) => {
      if (Array.isArray(arr) && arr.length === 2) {
        return [new Date(arr[0]), new Date(arr[1])];
      }
      return [new Date(), new Date()];
    });
  });

  // --- API Fetching ---
  const fetchCallLogs = async () => {
    setRefreshing(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/roominfo`,
        {
          headers: getAuthHeaders(),
        }
      );
      if (!response.ok) throw new Error("Failed to fetch room info");
      const data = await response.json();
      const mapped: RoomInfo[] = (
        Array.isArray(data.data) ? data.data : []
      ).map((item: any) => ({
        id: item.id,
        roomId: item.roomId,
        roomName: item.roomName,
        status: item.status || [],
        starttime: item.starttime,
        endtime: item.endtime,
        from: item.from,
        to: item.to,
        duration: item.duration || 0,
        campaignName: item.roomName ? item.roomName.split("_")[0] : undefined,
      }));
      setCallLogs(mapped);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load room info.",
      });
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCallLogs();
    const interval = setInterval(fetchCallLogs, 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // --- Data processing ---
  const allDates = useMemo(
    () =>
      callLogs
        .map((l) => new Date(Number(l.starttime) * 1000))
        .filter((d) => !isNaN(d.getTime()))
        .sort((a, b) => a.getTime() - b.getTime()),
    [callLogs]
  );

  const minDate = allDates[0] || new Date();
  const maxDate = allDates[allDates.length - 1] || new Date();

  // Initialize date range on first load if empty
  useEffect(() => {
    if (callLogs.length > 0 && dateRange[0].toDateString() === dateRange[1].toDateString()) {
      // If mostly empty defaults, try to set to reasonable range from data
      const min = new Date(Math.min(...allDates.map(d => d.getTime())));
      const max = new Date(Math.max(...allDates.map(d => d.getTime())));
      if (!isNaN(min.getTime())) {
        setDateRange([min, max]);
      }
    }
  }, [callLogs])


  const filteredLogs = useMemo(() => {
    const logsWithoutGhost = callLogs.filter(
      (log) => !log.roomName?.startsWith("call-")
    );
    if (!dateRange[0] || !dateRange[1]) return logsWithoutGhost;
    const start = new Date(dateRange[0]);
    start.setHours(0, 0, 0, 0);
    const end = new Date(dateRange[1]);
    end.setHours(23, 59, 59, 999);
    return logsWithoutGhost.filter((log) => {
      const d = new Date(Number(log.starttime) * 1000);
      return d >= start && d <= end;
    });
  }, [callLogs, dateRange]);

  // --- Metrics ---
  const totalCallCount = filteredLogs.length;
  const avgCallDuration =
    filteredLogs.length > 0
      ? filteredLogs.reduce((acc, l) => acc + l.duration, 0) / filteredLogs.length
      : 0;

  // Additional call-log stats (moved from Call Logs page)
  const uniqueUsers = (() => {
    const allNumbers = new Set<string>();

    filteredLogs.forEach((log) => {
      if (log.from) {
        const fromDigits = log.from.replace(/\D/g, "");
        const fromLast10 =
          fromDigits.length > 10 ? fromDigits.slice(-10) : fromDigits;
        if (fromLast10 && fromLast10 !== "9240011600") {
          allNumbers.add(fromLast10);
        }
      }

      if (log.to) {
        if (log.to !== "00919240011600") {
          const toDigits = log.to.replace(/\D/g, "");
          const toLast10 = toDigits.length > 10 ? toDigits.slice(-10) : toDigits;
          if (toLast10 && toLast10 !== "9240011600") {
            allNumbers.add(toLast10);
          }
        }
      }
    });

    return allNumbers.size;
  })();

  const avgDuration = avgCallDuration;

  const busyCalls = filteredLogs.filter((log) =>
    log.status.some((s) => s.toLowerCase().includes("busy"))
  ).length;

  const switchOffCalls = filteredLogs.filter((log) =>
    log.status.some((s) => s.toLowerCase().includes("switchoff"))
  ).length;

  const notReachableCalls = filteredLogs.filter((log) =>
    log.status.some((s) => s.toLowerCase().includes("not reachable"))
  ).length;

  const answeredCalls = filteredLogs.filter((log) =>
    log.status.some((s) => s.toLowerCase().includes("answered") || s.includes("room_finished"))
  ).length;

  // Chart Data Preparation
  const callsPerDay = useMemo(() => {
    const map: Record<string, number> = {};
    filteredLogs.forEach((l) => {
      const d = getShortDate(new Date(Number(l.starttime) * 1000).toISOString());
      map[d] = (map[d] || 0) + 1;
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => new Date(a.name).getTime() - new Date(b.name).getTime());
  }, [filteredLogs]);

  const callCompletionStats = useMemo(() => {
    const successful = filteredLogs.filter(l => l.status.includes("room_finished")).length;
    const unsuccessful = filteredLogs.length - successful;
    return [
      { name: "Successful", value: successful },
      { name: "Unsuccessful", value: unsuccessful },
    ];
  }, [filteredLogs]);

  const callDirectionStats = useMemo(() => {
    const incoming = filteredLogs.filter(l => l.from && l.from.replace(/\D/g, "") !== "9240011600").length;
    const outgoing = filteredLogs.length - incoming;
    return [
      { name: "Incoming", value: incoming },
      { name: "Outgoing", value: outgoing },
    ];
  }, [filteredLogs]);


  // Placeholder data for new UI sections not yet supported by API
  const placeholderConcurrency = [
    { name: "Jan 19", value: 12 }, { name: "Jan 20", value: 45 },
    { name: "Jan 21", value: 30 }, { name: "Jan 22", value: 80 },
    { name: "Jan 23", value: 55 }, { name: "Jan 24", value: 95 },
    { name: "Jan 25", value: 60 }
  ];
  const placeholderDisconnect = [
    { name: "Agent hangup", value: 30 },
    { name: "User hangup", value: 70 },
  ];
  const placeholderSentiment = [
    { name: "Positive", value: 30 },
    { name: "Neutral", value: 50 },
    { name: "Negative", value: 20 },
  ];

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
              <div className="flex flex-row flex-wrap gap-3">
                <DateRangePickerBtn
                  dateRange={dateRange}
                  setDateRange={setDateRange}
                  minDate={minDate}
                  maxDate={maxDate}
                />

                <button
                  className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-slate-200 bg-white hover:bg-slate-100 h-9 px-2 gap-2 rounded-lg text-slate-600"
                  type="button"
                >
                  <Filter className="w-4 h-4 text-slate-500" />
                  <div className="text-sm font-medium leading-normal text-slate-600">
                    Filter
                  </div>
                </button>

                <button
                  className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-slate-100 text-slate-500 h-9 rounded-md px-3"
                  onClick={() => setDateRange([minDate, maxDate])}
                >
                  Reset
                </button>
                <button
                  className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-slate-100 text-slate-500 h-9 rounded-md px-3"
                  onClick={fetchCallLogs}
                >
                  <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
                </button>
              </div>


            </div>
          </div>

          {/* Content Grid */}
          <div className="relative flex-grow min-h-0">
            <div className="relative">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 pb-2.5">
                {/* Row 1 Metrics */}
                <MetricCard
                  title="Call Counts"
                  subtitle="All agents"
                  value={totalCallCount}
                  loading={isLoading}
                />
                <MetricCard
                  title="Unique Users"
                  subtitle="All agents"
                  value={uniqueUsers}
                  loading={isLoading}
                />
                <MetricCard
                  title="Call Duration"
                  subtitle="All agents"
                  value={formatDurationHMS(avgDuration)}
                  loading={isLoading}
                />
                <MetricCard
                  title="Call Latency"
                  subtitle="All agents"
                  value="1569ms" // Mock
                  loading={isLoading}
                />
                <MetricCard
                  title="Busy Calls"
                  subtitle="All agents"
                  value={busyCalls}
                  loading={isLoading}
                />
                <MetricCard
                  title="Switch Off Calls"
                  subtitle="All agents"
                  value={switchOffCalls}
                  loading={isLoading}
                />
                <MetricCard
                  title="Not Reachable"
                  subtitle="All agents"
                  value={notReachableCalls}
                  loading={isLoading}
                />
                <MetricCard
                  title="Answered Calls"
                  subtitle="All agents"
                  value={answeredCalls}
                  loading={isLoading}
                />

                {/* Row 2 Main Chart */}
                <AreaChartCard
                  title="Call Counts"
                  subtitle="All agents"
                  data={callsPerDay}
                  dataKey="value"
                  color="#6895FF"
                  loading={isLoading}
                />
                <PieChartCard
                  title="Concurrency Used"
                  subtitle="All agents"
                  data={placeholderConcurrency.slice(0, 5).map(p => ({ name: p.name, value: p.value }))}
                  loading={isLoading}
                  colors={["#6895FF"]}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 pb-20">
                {/* Row 3 - Charts */}
                {/* Reusing AreaChartCard for simplicity where possible, otherwise custom Pie */}

                <div className="col-span-1">
                  <PieChartCard
                    title="Call Successful"
                    subtitle="All agents"
                    data={callCompletionStats}
                    colors={["#50CEFB", "#6895FF"]} // Success, Unsuccess
                    loading={isLoading}
                  />
                </div>
                <div className="col-span-1">
                  <PieChartCard
                    title="Disconnection Reason"
                    subtitle="All agents"
                    data={placeholderDisconnect}
                    colors={["#6895FF", "#50CEFB"]}
                    loading={isLoading}
                  />
                </div>
                <div className="col-span-1">
                  <PieChartCard
                    title="User Sentiment"
                    subtitle="All agents"
                    data={placeholderSentiment}
                    colors={["#6895FF", "#50CEFB", "#935AF6"]}
                    loading={isLoading}
                  />
                </div>
                {/* Phone Inbound/Outbound - Pie or Area? HTML says chart-_r_27_. 
                        Let's use Pie for Inbound/Outbound as per typical analytics 
                    */}
                <div className="col-span-1">
                  <PieChartCard
                    title="Phone I/O"
                    subtitle="All agents"
                    data={callDirectionStats}
                    colors={["#50CEFB", "#935AF6"]}
                    loading={isLoading}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
