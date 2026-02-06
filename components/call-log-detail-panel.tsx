"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronLeft, Download, ExternalLink, Pause, Play, X } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";

// ===== Type Definitions from API =====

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
    return `${day} ${month} ${year} • ${time}`;
  };

  // Fetch data from metadata URLs
  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem("authToken");

      try {
        const fetchPromises = [];

        // Fetch Analytics
        if (callLog.metadata.analyticsUrl) {
          fetchPromises.push(
            fetch(callLog.metadata.analyticsUrl, {
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            })
              .then((res) => (res.ok ? res.json() : null))
              .then((data) => setAnalyticsData(data))
              .catch(() => null)
          );
        }

        // Fetch Transcript
        if (callLog.metadata.transcriptUrl) {
          fetchPromises.push(
            fetch(callLog.metadata.transcriptUrl, {
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            })
              .then((res) => (res.ok ? res.json() : null))
              .then((data) => setTranscriptData(data))
              .catch(() => null)
          );
        }

        // Fetch Report
        if (callLog.metadata.reportUrl) {
          fetchPromises.push(
            fetch(callLog.metadata.reportUrl, {
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            })
              .then((res) => (res.ok ? res.json() : null))
              .then((data) => setReportData(data))
              .catch(() => null)
          );
        }

        await Promise.all(fetchPromises);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch data");
      } finally {
        setLoading(false);
        setAudioDuration(callLog.duration || 0);
      }
    };

    fetchAllData();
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
    <div className="flex flex-col h-full bg-white border-l border-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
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
                Agent • {callLog.roomname || "Unknown"}
              </span>
              <span>•</span>
              <span>{formatDate(callLog.createdAt)}</span>
              <span>•</span>
              <span>{formatDuration(analyticsData?.duration || callLog.duration)} min</span>
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Call ID: {callLog.id}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {callLog.metadata.recordingUrl && (
            <a
              href={callLog.metadata.recordingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-md hover:bg-slate-100 transition-colors"
              title="Download Recording"
            >
              <Download className="w-4 h-4 text-slate-500" />
            </a>
          )}
          <button onClick={onClose} className="p-2 rounded-md hover:bg-slate-100 transition-colors">
            <X className="w-4 h-4 text-slate-500" />
          </button>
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
            {/* Metadata Grid */}
            <div className="px-5 py-4 border-b border-slate-100">
              <div className="grid grid-cols-3 gap-x-6 gap-y-3 text-sm">
                <div>
                  <div className="text-slate-500 text-xs mb-1">Disconnection Reason</div>
                  <div className="text-slate-900 font-medium capitalize">
                    {disconnectReason.replace(/_/g, " ")}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 text-xs mb-1">Agent Duration</div>
                  <div className="text-slate-900 font-medium">
                    {analyticsData?.duration_category
                      ? `${analyticsData.duration_category.agent.toFixed(1)}s`
                      : "-"}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 text-xs mb-1">Human Duration</div>
                  <div className="text-slate-900 font-medium">
                    {analyticsData?.duration_category
                      ? `${analyticsData.duration_category.human.toFixed(1)}s`
                      : "-"}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 text-xs mb-1">Silence</div>
                  <div className="text-slate-900 font-medium">
                    {analyticsData?.duration_category
                      ? `${analyticsData.duration_category.silence.toFixed(1)}s`
                      : "-"}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 text-xs mb-1">Report URL</div>
                  {callLog.metadata.reportUrl ? (
                    <a
                      href={callLog.metadata.reportUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Link
                    </a>
                  ) : (
                    <span className="text-slate-400">-</span>
                  )}
                </div>
                <div>
                  <div className="text-slate-500 text-xs mb-1">SIP Status</div>
                  <div className="text-slate-900 font-medium">{callLog.sipStatusCode || "200"}</div>
                </div>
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
                  <span className="text-base">⊕</span> Call Analysis
                </h3>
              </div>

              {/* Audio Waveform Visualization */}
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                {/* Dual-track waveform */}
                <div className="mb-3">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <span>AI Bot ({analyticsData?.duration_category?.agent.toFixed(0) || 0}s)</span>
                  </div>
                  <div className="h-6 bg-white rounded border border-slate-200 flex items-center px-2">
                    <div className="flex-1 flex items-center gap-0.5 h-4">
                      {Array.from({ length: 60 }).map((_, i) => (
                        <div
                          key={`ai-${i}`}
                          className="flex-1 bg-emerald-400 rounded-sm"
                          style={{
                            height: `${Math.random() * 100}%`,
                            opacity: i < (currentTime / audioDuration) * 60 ? 1 : 0.3,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <span>Customer ({analyticsData?.duration_category?.human.toFixed(0) || 0}s)</span>
                  </div>
                  <div className="h-6 bg-white rounded border border-slate-200 flex items-center px-2">
                    <div className="flex-1 flex items-center gap-0.5 h-4">
                      {Array.from({ length: 60 }).map((_, i) => (
                        <div
                          key={`customer-${i}`}
                          className="flex-1 bg-violet-400 rounded-sm"
                          style={{
                            height: `${Math.random() * 100}%`,
                            opacity: i < (currentTime / audioDuration) * 60 ? 1 : 0.3,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Playback Controls */}
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={togglePlayPause}
                      disabled={!callLog.metadata.recordingUrl}
                      className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-900 text-white hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                    </button>
                    <span className="text-sm text-slate-600">
                      {formatDuration(currentTime)} / {formatDuration(audioDuration)}
                    </span>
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
                <div className="mt-4 grid grid-cols-4 gap-2">
                  {Object.entries(analyticsData.sentiment).map(([key, value]) => (
                    <div key={key} className="text-center p-2 bg-slate-50 rounded border border-slate-200">
                      <div className="text-lg font-semibold text-slate-900">
                        {Math.round(value * 100)}%
                      </div>
                      <div className="text-xs text-slate-500 capitalize">{key}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Events and Transcript Section */}
            <div className="flex flex-1 min-h-[300px]">
              {/* Events Column */}
              <div className="w-44 border-r border-slate-100 px-4 py-4">
                <h4 className="text-sm font-medium text-slate-900 mb-3">
                  Events • {timelineEvents.length}
                </h4>
                <div className="space-y-2">
                  {timelineEvents.length === 0 ? (
                    <div className="text-xs text-slate-400">No events</div>
                  ) : (
                    timelineEvents.map((event, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <span className="text-xs text-slate-400 font-mono w-11 shrink-0">
                          {formatRelativeTime(parseFloat(event.timestamp), callStartTime)}
                        </span>
                        <span className="text-xs text-slate-700 line-clamp-2">{event.description}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Transcript/Summary/Details Tabs */}
              <div className="flex-1 px-4 py-4">
                <Tabs defaultValue="transcripts" className="w-full">
                  <TabsList className="mb-4 bg-slate-100 p-1 rounded-lg">
                    <TabsTrigger
                      value="transcripts"
                      className="text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md px-3 py-1.5"
                    >
                      Transcripts
                    </TabsTrigger>
                    <TabsTrigger
                      value="summary"
                      className="text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md px-3 py-1.5"
                    >
                      Summary
                    </TabsTrigger>
                    <TabsTrigger
                      value="details"
                      className="text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md px-3 py-1.5"
                    >
                      Details
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="transcripts" className="mt-0">
                    <div className="space-y-4 max-h-[400px] overflow-y-auto">
                      {messages.length === 0 ? (
                        <div className="text-sm text-slate-400">No transcript available</div>
                      ) : (
                        messages.map((item) => (
                          <div key={item.id} className="text-sm">
                            <div className="flex items-center gap-2 mb-1">
                              <span
                                className={`font-medium ${item.role === "assistant" ? "text-emerald-600" : "text-violet-600"
                                  }`}
                              >
                                {item.role === "assistant" ? "Agent" : "Customer"}
                              </span>
                              {item.interrupted && (
                                <span className="text-xs text-orange-500">(interrupted)</span>
                              )}
                            </div>
                            <p className="text-slate-700 leading-relaxed">
                              {cleanContent(item.content?.[0] || "")}
                            </p>
                          </div>
                        ))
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
                          <div className="font-medium text-slate-900 mb-2">Event Scores</div>
                          <div className="grid grid-cols-2 gap-2">
                            {Object.entries(analyticsData.events).map(([key, value]) => (
                              <div
                                key={key}
                                className="flex justify-between p-2 bg-slate-50 rounded border border-slate-200"
                              >
                                <span className="capitalize text-slate-600">{key}</span>
                                <span className="font-medium text-slate-900">
                                  {Math.round(value * 100)}%
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="details" className="mt-0">
                    <div className="text-sm space-y-3">
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500">Call ID</span>
                        <span className="text-slate-900 font-mono text-xs">{callLog.id}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500">Room Name</span>
                        <span className="text-slate-900">{callLog.roomname}</span>
                      </div>
                      {reportData?.job_id && (
                        <div className="flex justify-between py-2 border-b border-slate-100">
                          <span className="text-slate-500">Job ID</span>
                          <span className="text-slate-900 font-mono text-xs">{reportData.job_id}</span>
                        </div>
                      )}
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500">Origin</span>
                        <span className="text-slate-900">{callLog.origin}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500">Destination</span>
                        <span className="text-slate-900">{callLog.destination}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500">Duration</span>
                        <span className="text-slate-900">
                          {formatDuration(analyticsData?.duration || callLog.duration)}
                        </span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500">SIP Status Code</span>
                        <span className="text-slate-900">{callLog.sipStatusCode || "200"}</span>
                      </div>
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
