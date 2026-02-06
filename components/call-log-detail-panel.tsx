"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronLeft, Download, Pause, Play, X } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

// ===== Type Definitions from API =====

interface CallLog {
  id: string;
  origin: string;
  destination: string;
  duration: number;
  roomname: string;
  sipStatus?: string;
  sipStatusCode?: number;
  transcript?: any;
  report?: any;
  analytics?: any;
  metadata: {
    recordingUrl: string;
  };
  createdAt: string;
}

// Analytics API Response
interface AnalyticsData {
  id: number;
  duration: number;
  duration_category: {
    human: number;
    agent: number;
    silence: number;
  };
  events: Record<string, number>;
  sentiment: {
    positive: number;
    negative: number;
    neutral: number;
    frustration: number;
  };
  keywords: string[];
  topics: string[];
  summary: string;
  timeline: Array<{
    timestamp: string;
    description: string;
  }>;
}

// Transcript API Response
interface TranscriptItem {
  id: string;
  type: string;
  role?: "assistant" | "user";
  content?: string[];
  interrupted?: boolean;
  transcript_confidence?: number;
  metrics?: {
    started_speaking_at?: number;
    stopped_speaking_at?: number;
    e2e_latency?: number;
  };
}

interface TranscriptData {
  items: TranscriptItem[];
}

// Report API Response
interface ReportEvent {
  type: string;
  created_at: number;
  reason?: string;
  old_state?: string;
  new_state?: string;
}

interface ReportData {
  job_id: string;
  room_id: string;
  room: string;
  events: ReportEvent[];
  chat_history: {
    items: TranscriptItem[];
  };
}

interface CallLogDetailPanelProps {
  callLog: CallLog;
  onClose: () => void;
}

// Helper to convert unix timestamp to relative time (mm:ss format)
const formatRelativeTime = (timestamp: number, startTime: number): string => {
  const seconds = Math.max(0, timestamp - startTime);
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
};

// Helper to clean content (remove emotion tags like [happy], [sad])
const cleanContent = (content: string): string => {
  return content.replace(/^\[(happy|sad|neutral|angry|excited|confused)\]\s*/i, "");
};

export function CallLogDetailPanel({ callLog, onClose }: CallLogDetailPanelProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);

  // API Data States
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [transcriptData, setTranscriptData] = useState<TranscriptData | null>(null);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement>(null);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString("en-US", { month: "short" });
    const year = date.getFullYear();
    const time = date.toLocaleString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    return `${day} ${month} ${year} ${time}`;
  };

  // Initialize data from callLog directly
  useEffect(() => {
    setLoading(true);
    setError(null);

    try {
      // Use data directly from callLog instead of fetching
      if (callLog.analytics && Object.keys(callLog.analytics).length > 0) {
        setAnalyticsData(callLog.analytics as AnalyticsData);
      }
      
      if (callLog.transcript && Object.keys(callLog.transcript).length > 0) {
        setTranscriptData(callLog.transcript as TranscriptData);
      }
      
      if (callLog.report && Object.keys(callLog.report).length > 0) {
        setReportData(callLog.report as ReportData);
      }

      setAudioDuration(callLog.duration || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [callLog]);

  const togglePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  // Derive close reason from report
  const closeEvent = reportData?.events.find((e) => e.type === "close");
  const disconnectReason = closeEvent?.reason || "Unknown";

  // Get timeline events from analytics
  const timelineEvents = analyticsData?.timeline || [];
  const callStartTime = timelineEvents.length > 0 ? parseFloat(timelineEvents[0].timestamp) : 0;

  // Get messages from transcript
  const messages = (transcriptData?.items || []).filter(
    (item) => item.type === "message" && item.role && item.content
  );

  // Derive status tags from analytics
  const statusTags = analyticsData?.topics?.map((topic) => ({
    label: topic,
    color: "bg-blue-50 text-blue-700 border-blue-200",
  })) || [];

  // Sentiment-based tags
  if (analyticsData?.sentiment) {
    const { positive, negative, frustration } = analyticsData.sentiment;
    if (frustration > 0.5) {
      statusTags.push({ label: "Customer Frustrated", color: "bg-red-50 text-red-700 border-red-200" });
    }
    if (positive > 0.5) {
      statusTags.push({ label: "Positive Outcome", color: "bg-green-50 text-green-700 border-green-200" });
    }
    if (negative > 0.3) {
      statusTags.push({ label: "Negative Sentiment", color: "bg-orange-50 text-orange-700 border-orange-200" });
    }
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-slate-100 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span className="font-medium text-slate-900">
                RoomId - {callLog.roomname ? callLog.roomname.substring(0, 14) : "Unknown"}
              </span>
              <span>-</span>
              <span>{formatDate(callLog.createdAt)}</span>
              <span>-</span>
              <span>{formatDuration(analyticsData?.duration || callLog.duration)} min</span>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="text-sm text-slate-500">Loading call details...</div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-32">
            <div className="text-sm text-red-500">Error: {error}</div>
          </div>
        ) : (
          <>
            {/* Duration Donut Chart */}
            {analyticsData?.duration_category && (
              <div className="px-6 py-4 border-b border-slate-100">
                <h3 className="text-sm font-medium text-slate-900 mb-3">Call Duration Breakdown</h3>
                <div className="flex items-center justify-center">
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={[
                          { name: "Agent", value: analyticsData.duration_category.agent, color: "#10b981" },
                          { name: "Human", value: analyticsData.duration_category.human, color: "#8b5cf6" },
                          { name: "Silence", value: analyticsData.duration_category.silence, color: "#64748b" },
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {[
                          { name: "Agent", value: analyticsData.duration_category.agent, color: "#10b981" },
                          { name: "Human", value: analyticsData.duration_category.human, color: "#8b5cf6" },
                          { name: "Silence", value: analyticsData.duration_category.silence, color: "#64748b" },
                        ].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => `${value.toFixed(1)}s`}
                        contentStyle={{
                          backgroundColor: "white",
                          border: "1px solid #e2e8f0",
                          borderRadius: "8px",
                          padding: "8px 12px",
                        }}
                      />
                      <Legend
                        verticalAlign="middle"
                        align="right"
                        layout="vertical"
                        iconType="circle"
                        formatter={(value, entry: any) => (
                          <span className="text-sm text-slate-700">
                            {value}: {entry.payload.value.toFixed(1)}s
                          </span>
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Metadata Grid */}
            <div className="px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-slate-500">Disconnection Reason:</span>
                <span className="text-slate-900 font-medium capitalize">
                  {disconnectReason.replace(/_/g, " ")}
                </span>
              </div>

              {/* Keywords */}
              {analyticsData?.keywords && analyticsData.keywords.length > 0 && (
                <div className="mt-4">
                  <div className="text-slate-500 text-xs mb-2">Keywords</div>
                  <div className="flex flex-wrap gap-1.5">
                    {analyticsData.keywords.map((keyword, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 text-xs bg-slate-100 text-slate-700 rounded"
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Status Tags */}
            {statusTags.length > 0 && (
              <div className="px-5 py-3 border-b border-slate-100">
                <div className="flex flex-wrap gap-2">
                  {statusTags.map((tag, index) => (
                    <span
                      key={index}
                      className={`px-2.5 py-1 text-xs font-medium rounded-full border ${tag.color}`}
                    >
                      {tag.label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Call Analysis Section */}
            <div className="px-5 py-4 border-b border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-slate-900 flex items-center gap-2">
                  Session Recording
                </h3>
              </div>

              {/* Audio Waveform Visualization */}
              <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-6 border border-slate-200 overflow-hidden">
                {/* Unified waveform */}
                <div className="mb-4 w-full">
                  <div className="h-24 flex items-center justify-center gap-0.5 w-full overflow-hidden">
                    {Array.from({ length: 80 }).map((_, i) => {
                      const progress = currentTime / audioDuration;
                      const isPastPlayhead = i < progress * 80;
                      const randomHeight = Math.random() * 60 + 20;
                      
                      return (
                        <div
                          key={`wave-${i}`}
                          className="flex-1 rounded-full transition-all duration-150"
                          style={{
                            height: `${randomHeight}%`,
                            backgroundColor: isPastPlayhead ? '#10b981' : '#cbd5e1',
                            opacity: isPastPlayhead ? 1 : 0.6,
                            maxWidth: '8px',
                            minWidth: '1px',
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Playback Controls */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={togglePlayPause}
                      disabled={!callLog.metadata.recordingUrl}
                      className="w-10 h-10 flex items-center justify-center rounded-full bg-emerald-500 text-white hover:bg-emerald-600 transition-all shadow-lg hover:shadow-emerald-500/50 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none"
                    >
                      {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                    </button>
                    <div className="flex flex-col">
                      <span className="text-xs text-slate-600 font-medium">
                        {formatDuration(currentTime)} / {formatDuration(audioDuration)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Hidden audio element */}
                {callLog.metadata.recordingUrl && (
                  <audio
                    ref={audioRef}
                    src={callLog.metadata.recordingUrl}
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={() => {
                      if (audioRef.current) {
                        setAudioDuration(audioRef.current.duration);
                      }
                    }}
                    onEnded={() => setIsPlaying(false)}
                  />
                )}
              </div>

              {/* Sentiment Analysis */}
              {analyticsData?.sentiment && (
                <div className="mt-4">
                  <h3 className="text-sm font-medium text-slate-900 mb-3">Sentiment Analysis</h3>
                  <div className="flex items-center justify-center">
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={[
                            { name: "Positive", value: analyticsData.sentiment.positive, color: "#10b981" },
                            { name: "Negative", value: analyticsData.sentiment.negative, color: "#ef4444" },
                            { name: "Neutral", value: analyticsData.sentiment.neutral, color: "#64748b" },
                            { name: "Frustration", value: analyticsData.sentiment.frustration, color: "#f97316" },
                          ].filter(item => item.value > 0)}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          {[
                            { name: "Positive", value: analyticsData.sentiment.positive, color: "#10b981" },
                            { name: "Negative", value: analyticsData.sentiment.negative, color: "#ef4444" },
                            { name: "Neutral", value: analyticsData.sentiment.neutral, color: "#64748b" },
                            { name: "Frustration", value: analyticsData.sentiment.frustration, color: "#f97316" },
                          ].filter(item => item.value > 0).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: number) => `${Math.round(value * 100)}%`}
                          contentStyle={{
                            backgroundColor: "white",
                            border: "1px solid #e2e8f0",
                            borderRadius: "8px",
                            padding: "8px 12px",
                          }}
                        />
                        <Legend
                          verticalAlign="middle"
                          align="right"
                          layout="vertical"
                          iconType="circle"
                          formatter={(value, entry: any) => (
                            <span className="text-sm text-slate-700">
                              {value}: {Math.round(entry.payload.value * 100)}%
                            </span>
                          )}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>

            {/* Events and Transcript Section */}
            <div className="flex flex-1 min-h-[300px]">
              {/* Transcript/Summary Tabs - Full Width */}
              <div className="flex-1 px-6 py-4">
                <Tabs defaultValue="transcripts" className="w-full">
                  <TabsList className="mb-4 bg-slate-100 p-1 rounded-lg">
                    <TabsTrigger
                      value="transcripts"
                      className="text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md px-3 py-1.5"
                    >
                      Session Timeline
                    </TabsTrigger>
                    <TabsTrigger
                      value="summary"
                      className="text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md px-3 py-1.5"
                    >
                      Summary
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="transcripts" className="mt-0">
                    <div className="space-y-3 max-h-[400px] overflow-y-auto">
                      {messages.length === 0 && timelineEvents.length === 0 ? (
                        <div className="text-sm text-slate-400">No session data available</div>
                      ) : (
                        <>
                          {/* Combine timeline events and messages, sorted by timestamp */}
                          {[
                            ...timelineEvents.map((event, index) => ({
                              type: 'event' as const,
                              timestamp: parseFloat(event.timestamp),
                              content: event.description,
                              index
                            })),
                            ...messages.map((item, index) => ({
                              type: 'message' as const,
                              timestamp: item.metrics?.started_speaking_at || 0,
                              role: item.role,
                              content: item.content?.[0] || '',
                              interrupted: item.interrupted,
                              id: item.id,
                              index
                            }))
                          ]
                            .sort((a, b) => a.timestamp - b.timestamp)
                            .map((item, idx) => {
                              if (item.type === 'event') {
                                return (
                                  <div key={`event-${idx}`} className="flex items-start gap-3 py-2 border-l-2 border-slate-300 pl-3">
                                    <span className="text-xs text-slate-400 w-14 shrink-0 mt-0.5">
                                      {formatRelativeTime(item.timestamp, callStartTime)}
                                    </span>
                                    <div className="flex-1">
                                      <p className="text-sm text-slate-700 mt-2">{item.content}</p>
                                    </div>
                                  </div>
                                );
                              } else {
                                return (
                                  <div key={`message-${idx}`} className={`flex items-start gap-3 py-2 border-l-2 pl-3 ${
                                    item.role === 'assistant' ? 'border-emerald-400' : 'border-violet-400'
                                  }`}>
                                    <span className="text-xs text-slate-400 font-mono w-14 shrink-0 mt-0.5">
                                      {formatRelativeTime(item.timestamp, callStartTime)}
                                    </span>
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2 mb-1">
                                        <span
                                          className={`text-xs font-semibold ${
                                            item.role === "assistant" ? "text-emerald-600" : "text-violet-600"
                                          }`}
                                        >
                                          {item.role === "assistant" ? "Agent" : "Customer"}
                                        </span>
                                        {item.interrupted && (
                                          <span className="text-xs text-orange-500">(interrupted)</span>
                                        )}
                                      </div>
                                      <p className="text-sm text-slate-700 leading-relaxed">
                                        {cleanContent(item.content)}
                                      </p>
                                    </div>
                                  </div>
                                );
                              }
                            })}
                        </>
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="summary" className="mt-0">
                    <div className="text-sm text-slate-600">
                      {analyticsData?.summary ? (
                        <p className="leading-relaxed">{analyticsData.summary}</p>
                      ) : (
                        <p className="text-slate-400">No summary available</p>
                      )}

                      {/* Events breakdown */}
                      {analyticsData?.events && Object.keys(analyticsData.events).length > 0 && (
                        <div className="mt-4">
                          <div className="font-medium text-slate-900 mb-3">Event Scores</div>
                          <div className="flex items-center justify-center">
                            <ResponsiveContainer width="100%" height={200}>
                              <PieChart>
                                <Pie
                                  data={Object.entries(analyticsData.events)
                                    .filter(([_, value]) => value > 0)
                                    .map(([key, value]) => ({
                                      name: key.charAt(0).toUpperCase() + key.slice(1),
                                      value: value,
                                    }))}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={60}
                                  outerRadius={80}
                                  paddingAngle={2}
                                  dataKey="value"
                                >
                                  {Object.entries(analyticsData.events)
                                    .filter(([_, value]) => value > 0)
                                    .map((_, index) => {
                                      const colors = ["#3b82f6", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#ef4444"];
                                      return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                                    })}
                                </Pie>
                                <Tooltip
                                  formatter={(value: number) => `${Math.round(value * 100)}%`}
                                  contentStyle={{
                                    backgroundColor: "white",
                                    border: "1px solid #e2e8f0",
                                    borderRadius: "8px",
                                    padding: "8px 12px",
                                  }}
                                />
                                <Legend
                                  verticalAlign="middle"
                                  align="right"
                                  layout="vertical"
                                  iconType="circle"
                                  formatter={(value, entry: any) => (
                                    <span className="text-sm text-slate-700">
                                      {value}: {Math.round(entry.payload.value * 100)}%
                                    </span>
                                  )}
                                />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
