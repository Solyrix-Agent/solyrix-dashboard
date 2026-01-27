import React from 'react';
import { History, Calendar, Filter, Columns, Settings, Star, Upload, Eye, Copy } from 'lucide-react';

const CALL_DATA = [
  {
    time: "2026-01-26 13:10:35 IST",
    duration: "1:35",
    type: "web_call",
    cost: "$0.120",
    id: "call_84797baa37f513794aef3460053",
    endReason: "user hangup",
    from: "9240011600",
    to: "9330218705",
    direction: "inbound",
    status: "ended",
    sentiment: "Negative",
    outcome: "Unsuccessful",
    latency: "1331ms"
  },
  {
    time: "2026-01-26 08:36:43 IST",
    duration: "1:32",
    type: "web_call",
    cost: "$0.176",
    id: "call_ab260f81c82766c878929825558",
    endReason: "agent hangup",
    status: "ended",
    sentiment: "Positive",
    outcome: "Successful",
    latency: "1772ms"
  },
  {
    time: "2026-01-26 07:54:58 IST",
    duration: "0:12",
    type: "web_call",
    cost: "$0.023",
    id: "call_70f44239dc2585916767c1d6803",
    endReason: "user hangup",
    status: "ended",
    sentiment: "Neutral",
    outcome: "Unsuccessful",
    latency: "1826ms"
  },
  {
    time: "2026-01-24 22:45:08 IST",
    duration: "0:48",
    type: "web_call",
    cost: "$0.092",
    id: "call_3667e663bf059cd813659a6c51f",
    endReason: "user hangup",
    status: "ended",
    sentiment: "Neutral",
    outcome: "Unsuccessful",
    latency: "2290ms"
  },
  {
    time: "2026-01-24 20:21:07 IST",
    duration: "0:19",
    type: "web_call",
    cost: "$0.036",
    id: "call_126056c6a2e7fd200ecaff78f42",
    endReason: "user hangup",
    status: "ended",
    sentiment: "Neutral",
    outcome: "Unsuccessful",
    latency: "1637ms"
  },
  {
    time: "2026-01-24 19:40:01 IST",
    duration: "1:42",
    type: "web_call",
    cost: "$0.196",
    id: "call_f7e03ba9c38cc1b9b916708287c",
    endReason: "agent hangup",
    status: "ended",
    sentiment: "Positive",
    outcome: "Successful",
    latency: "1281ms"
  },
  {
    time: "2026-01-24 19:39:12 IST",
    duration: "0:30",
    type: "web_call",
    cost: "$0.058",
    id: "call_912c15ed61c544f8f66448cdf58",
    endReason: "user hangup",
    status: "ended",
    sentiment: "Neutral",
    outcome: "Unsuccessful",
    latency: "1243ms"
  },
  {
    time: "2025-08-30 08:02:35 IST",
    duration: "1:00",
    type: "web_call",
    cost: "$0.115",
    id: "call_80bb5ea816ddc1b820f0e4067ce",
    endReason: "user hangup",
    status: "ended",
    sentiment: "Negative",
    outcome: "Unsuccessful",
    latency: "2019ms"
  },
  {
    time: "2025-08-30 08:02:11 IST",
    duration: "0:18",
    type: "web_call",
    cost: "$0.035",
    id: "call_a0028508fa9f8d94c31d64281d6",
    endReason: "agent hangup",
    status: "ended",
    sentiment: "Positive",
    outcome: "Successful",
    latency: "1243ms"
  },
  {
    time: "2025-08-30 07:58:27 IST",
    duration: "2:15",
    type: "web_call",
    cost: "$0.259",
    id: "call_6161b3db8e78379b2f7dc963d51",
    endReason: "agent hangup",
    status: "ended",
    sentiment: "Negative",
    outcome: "Unsuccessful",
    latency: "2982ms"
  }
];

export default function CallLogsPage() {
  return (
    <div className="relative flex flex-col bg-white py-4 -m-8 w-[calc(100%+4rem)] h-[calc(100%+4rem)]">
      <div className="relative z-10 flex-1 rounded-md p-4">
        {/* Header Section */}
        <div className="absolute left-4 top-4 z-20 flex items-center space-x-2">
          <History className="w-5 h-5 text-icon-sub-600" />
          <h1 className="text-sm font-medium leading-tight text-text-strong-950">Call History</h1>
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
                <button className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-2 gap-2 rounded-lg" type="button">
                  <Filter className="w-5 h-5 text-icon-sub-600" />
                  <div className="text-sm font-medium leading-normal text-text-sub-600">Filter</div>
                </button>
              </div>
              <div className="flex flex-row gap-2">
                <button className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-lg px-0" type="button">
                  <div className="flex gap-1 border-r border-stroke-soft-200 p-2">
                    <Upload className="w-5 h-5 text-text-strong-950" />
                    <div className="text-sm font-medium leading-normal text-text-strong-950 px-1">Export</div>
                  </div>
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
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600 rounded-tl-[8px]">Time</td>
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Duration</td>
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Channel Type</td>
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Cost</td>
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Session ID</td>
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">End Reason</td>
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Session Status</td>
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">User Sentiment</td>
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Direction</td>
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">From</td>
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">To</td>

                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">Session Outcome</td>
                    <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 whitespace-nowrap bg-white text-sm font-normal leading-tight text-text-sub-600">End to End Latency</td>
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {CALL_DATA.map((data, index) => (
                    <tr key={index} className="border-b transition-colors data-[state=selected]:bg-muted group cursor-pointer hover:bg-white">
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                        <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.time}</div>
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                        <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.duration}</div>
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                        <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.type}</div>
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                        <div className="flex items-center">
                          <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.cost}</div>
                        </div>
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                        <div className="relative z-0 inline-flex shrink grow basis-0 items-center gap-0.5 overflow-hidden">
                          <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap pr-6 text-text-sub-600">{data.id}</div> 
                        </div>
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                        <div className="flex items-center">
                          <div className="relative flex h-full items-center">
                            <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: data.endReason === "agent hangup" ? 'var(--icon-success-base)' : 'var(--icon-sub-400)' }} />
                          </div>
                          <div className="ml-2 flex flex-col justify-center">
                            <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.endReason}</div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                        <div className="flex items-center">
                          <div className="relative flex h-full items-center">
                            <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--icon-sub-400)' }} />
                          </div>
                          <div className="ml-2 flex flex-col justify-center">
                            <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.status}</div>
                          </div>
                        </div>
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
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                        <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.direction}</div>
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                        <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.from}</div>
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                        <div className="text-sm font-normal leading-tight line-clamp-1 overflow-hidden whitespace-nowrap text-text-sub-600">{data.to}</div>
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                        <div className="flex items-center">
                          <div className="relative flex h-full items-center">
                            <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: data.outcome === "Successful" ? 'var(--icon-success-base)' : 'var(--icon-error-base)' }} />
                          </div>
                          <div className="ml-2 flex flex-col justify-center">
                            <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.outcome}</div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-32 py-4 pl-3 pr-5">
                        <div className="text-sm font-normal leading-tight line-clamp-1 whitespace-nowrap text-text-sub-600">{data.latency}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
