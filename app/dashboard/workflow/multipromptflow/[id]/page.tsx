"use client";

/**
 * Flow Builder — /[id] (matches /new)
 * -----------------------------------------------------------------------------
 * - Loads workflow by id using new API: GET /workflows/{id} with metadata structure.
 * - Greeting node is synthetic (metadata-driven): used only to pick start node.
 * - Saves back to PUT /workflows/:id with new metadata structure + layout persisted.
 * - UI is kept in sync with /new page (agent settings bar, global voice, etc.).
 * - Fixes React warnings: uses `nodeDragHandle`, and MiniMap for node colors.
 * - Supports LAYOUT parameter for exact workflow reconstruction.
 */

import { useParams, useRouter } from "next/navigation";
import * as React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactFlow, {
  Background,
  BackgroundVariant,
  Connection,
  ConnectionLineType,
  Controls,
  Edge,
  Handle,
  MiniMap,
  Node,
  NodeTypes,
  OnConnect,
  Position,
  ReactFlowInstance,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useUpdateNodeInternals,
} from "reactflow";
import "reactflow/dist/style.css";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

import { useToast } from "@/hooks/use-toast";
import { getAuthHeaders } from "@/lib/auth";
import { cn } from "@/lib/utils";

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Download,
  Loader2,
  MoreHorizontal,
  Plus,
  Save,
  Settings2,
  X,
} from "lucide-react";

/* ============================================================================
   CONFIG / CONSTANTS
============================================================================ */
const LS_DRAFT_KEY = "bb:retell:edit:draft";
const LS_SELECTED_TOOL_KEY = "bb:retell:edit:selected-tool";

const pastel = {
  greeting: "bg-emerald-100 border-emerald-300",
  prompt: "bg-amber-100 border-amber-300",
  closing: "bg-rose-100 border-rose-300",
};

const HANDLE_BASE: React.CSSProperties = {
  width: 16,
  height: 16,
  borderWidth: 2,
  borderColor: "white",
  borderStyle: "solid",
  borderRadius: 9999,
  boxShadow: "0 0 0 1px rgba(0,0,0,0.08), 0 1px 1px rgba(0,0,0,0.08)",
  pointerEvents: "auto",
  zIndex: 3,
};

const genId = () =>
  typeof crypto?.randomUUID === "function"
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

/* ============================================================================
   CONFIGURATION DATA ARRAYS
============================================================================ */

// Realtime Models (Google Gemini Realtime)
const REALTIME_MODEL_OPTIONS = [
  {
    value: "gemini-2.0-flash-live-001",
    label: "Gemini 2.0 Flash Live",
  },
  {
    value: "gemini-live-2.5-flash-preview",
    label: "Gemini 2.5 Flash Live",
  },
  // Add more realtime models as they become available
];

// Realtime Voices (Google Realtime)
const REALTIME_VOICE_OPTIONS = [
  { value: "Zephyr", label: "Zephyr" },
  { value: "Puck", label: "Puck" },
  { value: "Charon", label: "Charon" },
  { value: "Kore", label: "Kore" },
  { value: "Fenrir", label: "Fenrir" },
  { value: "Leda", label: "Leda" },
  { value: "Orus", label: "Orus" },
  { value: "Aoede", label: "Aoede" },
  { value: "Callirrhoe", label: "Callirrhoe" },
  { value: "Autonoe", label: "Autonoe" },
  { value: "Enceladus", label: "Enceladus" },
  { value: "Iapetus", label: "Iapetus" },
  { value: "Umbriel", label: "Umbriel" },
  { value: "Algieba", label: "Algieba" },
  { value: "Despina", label: "Despina" },
  { value: "Erinome", label: "Erinome" },
  { value: "Algenib", label: "Algenib" },
  { value: "Rasalgethi", label: "Rasalgethi" },
  { value: "Laomedeia", label: "Laomedeia" },
  { value: "Achernar", label: "Achernar" },
  { value: "Alnilam", label: "Alnilam" },
  { value: "Schedar", label: "Schedar" },
  { value: "Gacrux", label: "Gacrux" },
  { value: "Pulcherrima", label: "Pulcherrima" },
  { value: "Achird", label: "Achird" },
  { value: "Zubenelgenubi", label: "Zubenelgenubi" },
  { value: "Vindemiatrix", label: "Vindemiatrix" },
  { value: "Sadachbia", label: "Sadachbia" },
  { value: "Sadaltager", label: "Sadaltager" },
  { value: "Sulafat", label: "Sulafat" },
];

// Realtime Languages (Google Realtime)
const REALTIME_LANGUAGE_OPTIONS = [
  { value: "en-US", label: "English (US)" },
  { value: "en-IN", label: "English (India)" },
  { value: "hi-IN", label: "Hindi (India)" },
  { value: "bn-IN", label: "Bengali (India)" },
  { value: "ta-IN", label: "Tamil (India)" },
  { value: "te-IN", label: "Telugu (India)" },
  { value: "mr-IN", label: "Marathi (India)" },
  { value: "gu-IN", label: "Gujarati (India)" },
  // Add more realtime languages as they become available
];

// Normal TTS Voices (existing system)
const INDIAN_LANGUAGE_VOICES = [
  { value: "alloy", label: "Alloy" },
  { value: "ash", label: "Ash" },
  { value: "ballad", label: "Ballad" },
  { value: "coral", label: "Coral" },
  { value: "sage", label: "Sage" },
  { value: "echo", label: "Echo" },
  { value: "fable", label: "Fable" },
  { value: "onyx", label: "Onyx" },
  { value: "nova", label: "Nova" },
  { value: "shimmer", label: "Shimmer" },
  // // --- Bengali (India) ---
  // {
  //   label: "Bengali (India) - Female - Standard",
  //   value: "bn-IN-Standard-A",
  //   lang: "Bengali (India)",
  //   code: "bn-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Bengali (India) - Male - Standard",
  //   value: "bn-IN-Standard-B",
  //   lang: "Bengali (India)",
  //   code: "bn-IN",
  //   gender: "Male",
  //   type: "Standard",
  // },
  // {
  //   label: "Bengali (India) - Female - Standard",
  //   value: "bn-IN-Standard-C",
  //   lang: "Bengali (India)",
  //   code: "bn-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Bengali (India) - Male - Standard",
  //   value: "bn-IN-Standard-D",
  //   lang: "Bengali (India)",
  //   code: "bn-IN",
  //   gender: "Male",
  //   type: "Standard",
  // },
  // {
  //   label: "Bengali (India) - Female - Premium Wavenet",
  //   value: "bn-IN-Wavenet-A",
  //   lang: "Bengali (India)",
  //   code: "bn-IN",
  //   gender: "Female",
  //   type: "Premium",
  // },
  // {
  //   label: "Bengali (India) - Male - Premium Wavenet",
  //   value: "bn-IN-Wavenet-B",
  //   lang: "Bengali (India)",
  //   code: "bn-IN",
  //   gender: "Male",
  //   type: "Premium",
  // },
  // {
  //   label: "Bengali (India) - Female - Premium Wavenet",
  //   value: "bn-IN-Wavenet-C",
  //   lang: "Bengali (India)",
  //   code: "bn-IN",
  //   gender: "Female",
  //   type: "Premium",
  // },
  // {
  //   label: "Bengali (India) - Male - Premium Wavenet",
  //   value: "bn-IN-Wavenet-D",
  //   lang: "Bengali (India)",
  //   code: "bn-IN",
  //   gender: "Male",
  //   type: "Premium",
  // },

  // --- English (India) ---
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp-HD-D",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp-HD-F",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp-HD-O",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp3-HD-Achernar",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Achird",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Algenib",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Algieba",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Alnilam",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp3-HD-Aoede",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp3-HD-Autonoe",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp3-HD-Callirrhoe",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Charon",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp3-HD-Despina",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Enceladus",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp3-HD-Erinome",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Fenrir",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp3-HD-Gacrux",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Iapetus",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp3-HD-Kore",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp3-HD-Laomedeia",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp3-HD-Leda",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Orus",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Puck",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp3-HD-Pulcherrima",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Rasalgethi",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Sadachbia",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Sadaltager",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Schedar",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp3-HD-Sulafat",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Umbriel",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp3-HD-Vindemiatrix",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Chirp3-HD-Zephyr",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Chirp3-HD-Zubenelgenubi",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Neural2-A",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Neural2-B",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Neural2-C",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Neural2-D",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Standard",
    value: "en-IN-Standard-A",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Standard",
  },
  {
    label: "English (India) - Male - Standard",
    value: "en-IN-Standard-B",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Standard",
  },
  {
    label: "English (India) - Male - Standard",
    value: "en-IN-Standard-C",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Standard",
  },
  {
    label: "English (India) - Female - Standard",
    value: "en-IN-Standard-D",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Standard",
  },
  {
    label: "English (India) - Female - Standard",
    value: "en-IN-Standard-E",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Standard",
  },
  {
    label: "English (India) - Male - Standard",
    value: "en-IN-Standard-F",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Standard",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Wavenet-A",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Wavenet-B",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Wavenet-C",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Wavenet-D",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Female - Premium",
    value: "en-IN-Wavenet-E",
    lang: "English (India)",
    code: "en-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "English (India) - Male - Premium",
    value: "en-IN-Wavenet-F",
    lang: "English (India)",
    code: "en-IN",
    gender: "Male",
    type: "Premium",
  },
  // --- Hindi (India) ---
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Chirp3-HD-Achernar",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Achird",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Algenib",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Algieba",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Alnilam",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Chirp3-HD-Aoede",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Chirp3-HD-Autonoe",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Chirp3-HD-Callirrhoe",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Charon",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Chirp3-HD-Despina",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Enceladus",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Chirp3-HD-Erinome",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Fenrir",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Chirp3-HD-Gacrux",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Iapetus",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Chirp3-HD-Kore",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Chirp3-HD-Laomedeia",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Chirp3-HD-Leda",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Orus",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Puck",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Chirp3-HD-Pulcherrima",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Rasalgethi",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Sadachbia",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Sadaltager",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Schedar",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Chirp3-HD-Sulafat",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Umbriel",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Chirp3-HD-Vindemiatrix",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Chirp3-HD-Zephyr",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Chirp3-HD-Zubenelgenubi",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Neural2-A",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Neural2-B",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Neural2-C",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Neural2-D",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Standard",
    value: "hi-IN-Standard-A",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Standard",
  },
  {
    label: "Hindi (India) - Male - Standard",
    value: "hi-IN-Standard-B",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Standard",
  },
  {
    label: "Hindi (India) - Male - Standard",
    value: "hi-IN-Standard-C",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Standard",
  },
  {
    label: "Hindi (India) - Female - Standard",
    value: "hi-IN-Standard-D",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Standard",
  },
  {
    label: "Hindi (India) - Female - Standard",
    value: "hi-IN-Standard-E",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Standard",
  },
  {
    label: "Hindi (India) - Male - Standard",
    value: "hi-IN-Standard-F",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Standard",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Wavenet-A",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Wavenet-B",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Wavenet-C",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Wavenet-D",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Female - Premium",
    value: "hi-IN-Wavenet-E",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Female",
    type: "Premium",
  },
  {
    label: "Hindi (India) - Male - Premium",
    value: "hi-IN-Wavenet-F",
    lang: "Hindi (India)",
    code: "hi-IN",
    gender: "Male",
    type: "Premium",
  },
  // --- Gujarati (India) ---
  // {
  //   label: "Gujarati (India) - Female - Standard",
  //   value: "gu-IN-Standard-A",
  //   lang: "Gujarati (India)",
  //   code: "gu-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Gujarati (India) - Male - Standard",
  //   value: "gu-IN-Standard-B",
  //   lang: "Gujarati (India)",
  //   code: "gu-IN",
  //   gender: "Male",
  //   type: "Standard",
  // },
  // {
  //   label: "Gujarati (India) - Female - Standard",
  //   value: "gu-IN-Standard-C",
  //   lang: "Gujarati (India)",
  //   code: "gu-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Gujarati (India) - Male - Standard",
  //   value: "gu-IN-Standard-D",
  //   lang: "Gujarati (India)",
  //   code: "gu-IN",
  //   gender: "Male",
  //   type: "Standard",
  // },
  // {
  //   label: "Gujarati (India) - Female - Premium Wavenet",
  //   value: "gu-IN-Wavenet-A",
  //   lang: "Gujarati (India)",
  //   code: "gu-IN",
  //   gender: "Female",
  //   type: "Premium",
  // },
  // {
  //   label: "Gujarati (India) - Male - Premium Wavenet",
  //   value: "gu-IN-Wavenet-B",
  //   lang: "Gujarati (India)",
  //   code: "gu-IN",
  //   gender: "Male",
  //   type: "Premium",
  // },
  // {
  //   label: "Gujarati (India) - Female - Premium Wavenet",
  //   value: "gu-IN-Wavenet-C",
  //   lang: "Gujarati (India)",
  //   code: "gu-IN",
  //   gender: "Female",
  //   type: "Premium",
  // },
  // {
  //   label: "Gujarati (India) - Male - Premium Wavenet",
  //   value: "gu-IN-Wavenet-D",
  //   lang: "Gujarati (India)",
  //   code: "gu-IN",
  //   gender: "Male",
  //   type: "Premium",
  // },

  // // --- Kannada (India) ---
  // {
  //   label: "Kannada (India) - Female - Standard",
  //   value: "kn-IN-Standard-A",
  //   lang: "Kannada (India)",
  //   code: "kn-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Kannada (India) - Male - Standard",
  //   value: "kn-IN-Standard-B",
  //   lang: "Kannada (India)",
  //   code: "kn-IN",
  //   gender: "Male",
  //   type: "Standard",
  // },
  // {
  //   label: "Kannada (India) - Female - Standard",
  //   value: "kn-IN-Standard-C",
  //   lang: "Kannada (India)",
  //   code: "kn-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Kannada (India) - Male - Standard",
  //   value: "kn-IN-Standard-D",
  //   lang: "Kannada (India)",
  //   code: "kn-IN",
  //   gender: "Male",
  //   type: "Standard",
  // },
  // {
  //   label: "Kannada (India) - Female - Premium Wavenet",
  //   value: "kn-IN-Wavenet-A",
  //   lang: "Kannada (India)",
  //   code: "kn-IN",
  //   gender: "Female",
  //   type: "Premium",
  // },
  // {
  //   label: "Kannada (India) - Male - Premium Wavenet",
  //   value: "kn-IN-Wavenet-B",
  //   lang: "Kannada (India)",
  //   code: "kn-IN",
  //   gender: "Male",
  //   type: "Premium",
  // },
  // {
  //   label: "Kannada (India) - Female - Premium Wavenet",
  //   value: "kn-IN-Wavenet-C",
  //   lang: "Kannada (India)",
  //   code: "kn-IN",
  //   gender: "Female",
  //   type: "Premium",
  // },
  // {
  //   label: "Kannada (India) - Male - Premium Wavenet",
  //   value: "kn-IN-Wavenet-D",
  //   lang: "Kannada (India)",
  //   code: "kn-IN",
  //   gender: "Male",
  //   type: "Premium",
  // },

  // // --- Malayalam (India) ---
  // {
  //   label: "Malayalam (India) - Female - Standard",
  //   value: "ml-IN-Standard-A",
  //   lang: "Malayalam (India)",
  //   code: "ml-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Malayalam (India) - Male - Standard",
  //   value: "ml-IN-Standard-B",
  //   lang: "Malayalam (India)",
  //   code: "ml-IN",
  //   gender: "Male",
  //   type: "Standard",
  // },
  // {
  //   label: "Malayalam (India) - Female - Standard",
  //   value: "ml-IN-Standard-C",
  //   lang: "Malayalam (India)",
  //   code: "ml-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Malayalam (India) - Male - Standard",
  //   value: "ml-IN-Standard-D",
  //   lang: "Malayalam (India)",
  //   code: "ml-IN",
  //   gender: "Male",
  //   type: "Standard",
  // },
  // {
  //   label: "Malayalam (India) - Female - Premium Wavenet",
  //   value: "ml-IN-Wavenet-A",
  //   lang: "Malayalam (India)",
  //   code: "ml-IN",
  //   gender: "Female",
  //   type: "Premium",
  // },
  // {
  //   label: "Malayalam (India) - Male - Premium Wavenet",
  //   value: "ml-IN-Wavenet-B",
  //   lang: "Malayalam (India)",
  //   code: "ml-IN",
  //   gender: "Male",
  //   type: "Premium",
  // },
  // {
  //   label: "Malayalam (India) - Female - Premium Wavenet",
  //   value: "ml-IN-Wavenet-C",
  //   lang: "Malayalam (India)",
  //   code: "ml-IN",
  //   gender: "Female",
  //   type: "Premium",
  // },
  // {
  //   label: "Malayalam (India) - Male - Premium Wavenet",
  //   value: "ml-IN-Wavenet-D",
  //   lang: "Malayalam (India)",
  //   code: "ml-IN",
  //   gender: "Male",
  //   type: "Premium",
  // },

  // // --- Marathi (India) ---
  // {
  //   label: "Marathi (India) - Female - Standard",
  //   value: "mr-IN-Standard-A",
  //   lang: "Marathi (India)",
  //   code: "mr-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Marathi (India) - Male - Standard",
  //   value: "mr-IN-Standard-B",
  //   lang: "Marathi (India)",
  //   code: "mr-IN",
  //   gender: "Male",
  //   type: "Standard",
  // },
  // {
  //   label: "Marathi (India) - Female - Standard",
  //   value: "mr-IN-Standard-C",
  //   lang: "Marathi (India)",
  //   code: "mr-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Marathi (India) - Female - Premium Wavenet",
  //   value: "mr-IN-Wavenet-A",
  //   lang: "Marathi (India)",
  //   code: "mr-IN",
  //   gender: "Female",
  //   type: "Premium",
  // },
  // {
  //   label: "Marathi (India) - Male - Premium Wavenet",
  //   value: "mr-IN-Wavenet-B",
  //   lang: "Marathi (India)",
  //   code: "mr-IN",
  //   gender: "Male",
  //   type: "Premium",
  // },
  // {
  //   label: "Marathi (India) - Female - Premium Wavenet",
  //   value: "mr-IN-Wavenet-C",
  //   lang: "Marathi (India)",
  //   code: "mr-IN",
  //   gender: "Female",
  //   type: "Premium",
  // },

  // // --- Tamil (India) ---
  // {
  //   label: "Tamil (India) - Female - Standard",
  //   value: "ta-IN-Standard-A",
  //   lang: "Tamil (India)",
  //   code: "ta-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Tamil (India) - Male - Standard",
  //   value: "ta-IN-Standard-B",
  //   lang: "Tamil (India)",
  //   code: "ta-IN",
  //   gender: "Male",
  //   type: "Standard",
  // },
  // {
  //   label: "Tamil (India) - Female - Standard",
  //   value: "ta-IN-Standard-C",
  //   lang: "Tamil (India)",
  //   code: "ta-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Tamil (India) - Male - Standard",
  //   value: "ta-IN-Standard-D",
  //   lang: "Tamil (India)",
  //   code: "ta-IN",
  //   gender: "Male",
  //   type: "Standard",
  // },
  // {
  //   label: "Tamil (India) - Female - Premium Wavenet",
  //   value: "ta-IN-Wavenet-A",
  //   lang: "Tamil (India)",
  //   code: "ta-IN",
  //   gender: "Female",
  //   type: "Premium",
  // },
  // {
  //   label: "Tamil (India) - Male - Premium Wavenet",
  //   value: "ta-IN-Wavenet-B",
  //   lang: "Tamil (India)",
  //   code: "ta-IN",
  //   gender: "Male",
  //   type: "Premium",
  // },
  // {
  //   label: "Tamil (India) - Female - Premium Wavenet",
  //   value: "ta-IN-Wavenet-C",
  //   lang: "Tamil (India)",
  //   code: "ta-IN",
  //   gender: "Female",
  //   type: "Premium",
  // },
  // {
  //   label: "Tamil (India) - Male - Premium Wavenet",
  //   value: "ta-IN-Wavenet-D",
  //   lang: "Tamil (India)",
  //   code: "ta-IN",
  //   gender: "Male",
  //   type: "Premium",
  // },

  // // --- Telugu (India) ---
  // {
  //   label: "Telugu (India) - Female - Standard",
  //   value: "te-IN-Standard-A",
  //   lang: "Telugu (India)",
  //   code: "te-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Telugu (India) - Male - Standard",
  //   value: "te-IN-Standard-B",
  //   lang: "Telugu (India)",
  //   code: "te-IN",
  //   gender: "Male",
  //   type: "Standard",
  // },
  // {
  //   label: "Telugu (India) - Female - Standard",
  //   value: "te-IN-Standard-C",
  //   lang: "Telugu (India)",
  //   code: "te-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Telugu (India) - Male - Standard",
  //   value: "te-IN-Standard-D",
  //   lang: "Telugu (India)",
  //   code: "te-IN",
  //   gender: "Male",
  //   type: "Standard",
  // },

  // // --- Urdu (India) ---
  // {
  //   label: "Urdu (India) - Female - Standard",
  //   value: "ur-IN-Standard-A",
  //   lang: "Urdu (India)",
  //   code: "ur-IN",
  //   gender: "Female",
  //   type: "Standard",
  // },
  // {
  //   label: "Urdu (India) - Male - Standard",
  //   value: "ur-IN-Standard-B",
  //   lang: "Urdu (India)",
  //   code: "ur-IN",
  //   gender: "Male",
  //   type: "Standard",
  // },
  // {
  //   label: "Urdu (India) - Female - Premium Wavenet",
  //   value: "ur-IN-Wavenet-A",
  //   lang: "Urdu (India)",
  //   code: "ur-IN",
  //   gender: "Female",
  //   type: "Premium",
  // },
  // {
  //   label: "Urdu (India) - Male - Premium Wavenet",
  //   value: "ur-IN-Wavenet-B",
  //   lang: "Urdu (India)",
  //   code: "ur-IN",
  //   gender: "Male",
  //   type: "Premium",
  // },
  // ----
  // You can expand this list to add all "Premium" voices if you want (just follow the same structure)
];

//Normal LLM Models (Groq models)
const MODEL_OPTIONS = [
  {
    value: "moonshotai/kimi-k2-instruct",
    label: "Kimi K2 Instruct",
    inputPrice: "$1.00",
    outputPrice: "$3.00",
  },
  {
    value: "qwen-qwq-32b",
    label: "Qwen-QWQ-32B",
    inputPrice: "$0.29",
    outputPrice: "$0.39",
  },
  {
    value: "qwen/qwen3-32b",
    label: "Qwen3-32B",
    inputPrice: "$0.29",
    outputPrice: "$0.59",
  },
  {
    value: "deepseek-r1-distill-llama-70b",
    label: "DeepSeek R1 Distill Llama 70B",
    inputPrice: "$0.75",
    outputPrice: "$0.99",
  },
  {
    value: "gemma2-9b-it",
    label: "Gemma2-9B-IT",
    inputPrice: "$0.2",
    outputPrice: "$0.2",
  },
  {
    value: "compound-beta",
    label: "Compound Beta",
    inputPrice: "--",
    outputPrice: "--",
  },
  {
    value: "distil-whisper-large-v3-en",
    label: "Distil Whisper Large v3 EN",
    inputPrice: "--",
    outputPrice: "--",
  },
  {
    value: "llama-3.1-8b-instant",
    label: "Llama 3.1-8B Instant",
    inputPrice: "$0.05",
    outputPrice: "$0.08",
  },
  {
    value: "llama-3.3-70b-versatile",
    label: "Llama 3.3-70B Versatile",
    inputPrice: "$0.59",
    outputPrice: "$0.79",
  },
  {
    value: "llama-guard-3-8b",
    label: "Llama Guard 3-8B",
    inputPrice: "$0.2",
    outputPrice: "$0.2",
  },
  {
    value: "llama3-70b-8192",
    label: "Llama3-70B-8192",
    inputPrice: "$0.59",
    outputPrice: "$0.79",
  },
  {
    value: "llama3-8b-8192",
    label: "Llama3-8B-8192",
    inputPrice: "$0.05",
    outputPrice: "$0.08",
  },
  {
    value: "meta-llama/llama-4-maverick-17b-128e-instruct",
    label: "Llama 4 Maverick 17B 128E Instruct",
    inputPrice: "$0.2",
    outputPrice: "$0.6",
  },
  {
    value: "meta-llama/llama-4-scout-17b-16e-instruct",
    label: "Llama 4 Scout 17B 16E Instruct",
    inputPrice: "$0.11",
    outputPrice: "$0.34",
  },
  {
    value: "meta-llama/llama-guard-4-12b",
    label: "Llama Guard 4-12B",
    inputPrice: "$0.2",
    outputPrice: "$0.2",
  },
  {
    value: "meta-llama/llama-prompt-guard-2-22m",
    label: "Llama Prompt Guard 2-22M",
    inputPrice: "--",
    outputPrice: "--",
  },
  {
    value: "meta-llama/llama-prompt-guard-2-86m",
    label: "Llama Prompt Guard 2-86M",
    inputPrice: "--",
    outputPrice: "--",
  },
  {
    value: "mistral-saba-24b",
    label: "Mistral Saba 24B",
    inputPrice: "$0.79",
    outputPrice: "$0.79",
  },
  {
    value: "whisper-large-v3",
    label: "Whisper Large v3",
    inputPrice: "--",
    outputPrice: "--",
  },
  {
    value: "whisper-large-v3-turbo",
    label: "Whisper Large v3 Turbo",
    inputPrice: "--",
    outputPrice: "--",
  },
  {
    value: "playai-tts-1",
    label: "PlayAI TTS-1",
    inputPrice: "--",
    outputPrice: "--",
  },
  {
    value: "playai-tts-arabic",
    label: "PlayAI TTS Arabic",
    inputPrice: "--",
    outputPrice: "--",
  },
  {
    value: "gemini-2.0-flash",
    label: "Gemini 2.0 Flash",
    inputPrice: "--",
    outputPrice: "--",
  },
  {
    value: "gemini-2.0-flash-lite",
    label: "Gemini 2.0 Flash Lite",
    inputPrice: "--",
    outputPrice: "--",
  },
];

const DYNAMIC_VARIABLES = [
  "username",
  "email",
  "phone",
  "additionalEmails",
  "additionalPhones",
  "address",
  "assignedTo",
  "businessId",
  "businessName",
  "city",
  "companyName",
  "country",
  "customFields",
  "dateAdded",
  "dateOfBirth",
  "dateUpdated",
  "dnd",
  "firstNameLowerCase",
  "followers",
  "id",
  "lastNameLowerCase",
  "locationId",
  "opportunities",
  "phoneLabel",
  "postalCode",
  "searchAfter",
  "source",
  "state",
  "tags",
  "type",
  "validEmail",
  "website",
  "uuid",
];

/* ============================================================================
   TYPES
============================================================================ */
type BaseNodeData = {
  displayName: string;
  prompt: string;
  voice: string;

  onChange: (id: string, patch: Partial<BaseNodeData>) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;

  setPromptRef: (id: string, el: HTMLTextAreaElement | null) => void;
  insertVar: (id: string, variable: string) => void;
};

type GreetingNodeData = BaseNodeData & {};
type ClosingNodeData = BaseNodeData & {};
type TransitionItem = { id: string; label: string };

type PromptNodeData = BaseNodeData & {
  transitions: TransitionItem[];
  addTransition: (id: string) => void;
  removeTransition: (id: string, tid: string) => void;
  renameTransition: (id: string, tid: string, name: string) => void;
};

type FlowData = GreetingNodeData | PromptNodeData | ClosingNodeData;
type FlowNode = Node<FlowData>;

function isGreeting(n: FlowNode): n is Node<GreetingNodeData> {
  return n.type === "greeting";
}
function isPrompt(n: FlowNode): n is Node<PromptNodeData> {
  return n.type === "prompt";
}
function isClosing(n: FlowNode): n is Node<ClosingNodeData> {
  return n.type === "closing";
}

/* ============================================================================
   HELPERS
============================================================================ */
function toApiId(s: string) {
  const base = (s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_");
  return base.replace(/^_+|_+$/g, "").replace(/__+/g, "_") || "state";
}
function uniqueify(existing: Set<string>, base: string) {
  let id = base;
  let i = 2;
  while (existing.has(id)) id = `${base}_${i++}`;
  return id;
}
function download(filename: string, json: string) {
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
function useDebouncedCallback<T extends (...args: any[]) => any>(
  fn: T,
  ms: number
) {
  const ref = useRef<number | null>(null);
  return useCallback(
    (...args: Parameters<T>) => {
      if (ref.current) window.clearTimeout(ref.current);
      ref.current = window.setTimeout(() => fn(...args), ms);
    },
    [fn, ms]
  );
}

/* ============================================================================
   SMALL UI PARTS
============================================================================ */
function NodeMenu({
  onDuplicate,
  onDelete,
}: {
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="absolute right-2 top-2 z-[5]">
      <button
        type="button"
        className="rounded-md p-1 hover:bg-black/5"
        onClick={() => setOpen((v) => !v)}
        title="More"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-36 rounded-md border bg-white shadow">
          <button
            type="button"
            className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
            onClick={() => {
              setOpen(false);
              onDuplicate();
            }}
          >
            Duplicate
          </button>
          <button
            type="button"
            className="w-full px-3 py-2 text-left text-sm text-rose-600 hover:bg-slate-50"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

function HeaderBar({ label }: { label: string }) {
  return (
    <div className="rf-drag-handle mb-2 h-5 w-full px-2 text-[11px] font-semibold leading-5 text-slate-700">
      {label}
    </div>
  );
}

function VariablesButton({ onPick }: { onPick: (v: string) => void }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-7 gap-1">
          Dynamic Variables <ChevronDown className="h-3.5 w-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-2">
        <div className="grid max-h-64 grid-cols-2 gap-1 overflow-auto">
          {DYNAMIC_VARIABLES.map((v) => (
            <button
              type="button"
              key={v}
              className="truncate rounded border px-2 py-1 text-left text-xs hover:bg-slate-50"
              onClick={() => onPick(v)}
              title={v}
            >
              {`{{${v}}}`}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/* ============================================================================
   NODE RENDERERS
============================================================================ */
function GreetingNode({ id, data }: { id: string; data: GreetingNodeData }) {
  const updateNodeInternals = useUpdateNodeInternals();
  return (
    <div
      className={cn(
        "relative w-[440px] rounded-xl border p-3",
        pastel.greeting
      )}
    >
      <HeaderBar label="Greeting (Synthetic)" />
      <NodeMenu
        onDuplicate={() => data.onDuplicate?.(id)}
        onDelete={() => data.onDelete?.(id)}
      />

      <div className="relative">
        <Input
          className="h-9 pr-10 bg-white"
          placeholder="Enter Node Name"
          value={data.displayName}
          onChange={(e) => data.onChange?.(id, { displayName: e.target.value })}
          onPointerDown={(e) => e.stopPropagation()}
        />
        <Handle
          type="source"
          id="out"
          position={Position.Right}
          className="!bg-amber-500"
          style={{
            ...HANDLE_BASE,
            position: "absolute",
            top: "50%",
            right: -18,
            transform: "translateY(-50%)",
          }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs opacity-70">Greeting (from env)</span>
      </div>
      <Textarea
        ref={(el) => data.setPromptRef?.(id, el)}
        className="mt-1 min-h-[120px] bg-white resize-y"
        placeholder="Env SYSTEM_MESSAGE will be used"
        value={data.prompt}
        onChange={(e) => data.onChange?.(id, { prompt: e.target.value })}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseUp={() => updateNodeInternals(id)}
      />

      <div className="mt-3 flex w-full items-center justify-between gap-2">
        <span className="text-sm font-medium whitespace-nowrap">
          Choose Voice
        </span>
        <div className="ml-auto min-w-0">
          <Select
            value={data.voice}
            onValueChange={(v) => data.onChange?.(id, { voice: v })}
          >
            <SelectTrigger
              className="h-8 min-w-0 w-auto bg-white"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <SelectValue className="truncate" placeholder="Select voice" />
            </SelectTrigger>
            <SelectContent className="max-h-64">
              {INDIAN_LANGUAGE_VOICES.map((v) => (
                <SelectItem key={v.value} value={v.value}>
                  {v.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}

function PromptNode({ id, data }: { id: string; data: PromptNodeData }) {
  const updateNodeInternals = useUpdateNodeInternals();
  return (
    <div
      className={cn("relative w-[560px] rounded-xl border p-3", pastel.prompt)}
    >
      <HeaderBar label="Prompt" />
      <NodeMenu
        onDuplicate={() => data.onDuplicate?.(id)}
        onDelete={() => data.onDelete?.(id)}
      />

      <div className="relative">
        <Input
          className="h-9 pr-10 bg-white"
          placeholder="Enter Node Name"
          value={data.displayName}
          onChange={(e) => data.onChange?.(id, { displayName: e.target.value })}
          onPointerDown={(e) => e.stopPropagation()}
        />
        <Handle
          type="target"
          id="in"
          position={Position.Left}
          className="!bg-emerald-500"
          style={{
            ...HANDLE_BASE,
            position: "absolute",
            top: "50%",
            left: -18,
            transform: "translateY(-50%)",
          }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs opacity-70">Prompt</span>
        <VariablesButton onPick={(v) => data.insertVar?.(id, v)} />
      </div>
      <Textarea
        ref={(el) => data.setPromptRef?.(id, el)}
        className="mt-1 min-h-[130px] bg-white resize-y"
        placeholder="Enter your prompt here"
        value={data.prompt}
        onChange={(e) => data.onChange?.(id, { prompt: e.target.value })}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseUp={() => updateNodeInternals(id)}
      />

      <div className="mt-3 flex w-full items-center justify-between gap-2">
        <span className="text-sm font-medium whitespace-nowrap">
          Choose Voice
        </span>
        <div className="ml-auto min-w-0">
          <Select
            value={data.voice}
            onValueChange={(v) => data.onChange?.(id, { voice: v })}
          >
            <SelectTrigger
              className="h-8 min-w-0 w-auto shrink bg-white"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <SelectValue className="truncate" placeholder="Select voice" />
            </SelectTrigger>
            <SelectContent className="max-h-64">
              {INDIAN_LANGUAGE_VOICES.map((v) => (
                <SelectItem key={v.value} value={v.value}>
                  {v.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-3 rounded-md border bg-white/60 p-2">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium text-slate-800">Transition</span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => data.addTransition?.(id)}
            className="h-7"
          >
            <Plus className="mr-1 h-4 w-4" /> Add
          </Button>
        </div>

        <div className="space-y-2">
          {data.transitions.map((t) => (
            <div key={t.id} className="relative flex items-center">
              <button
                type="button"
                title="Remove transition"
                onClick={() => data.removeTransition?.(id, t.id)}
                className="mr-2 rounded-full border bg-white p-1 text-xs hover:bg-slate-50"
              >
                <X className="h-3.5 w-3.5" />
              </button>

              <div className="relative w-full">
                <Input
                  className="bg-white"
                  placeholder="Transition name (e.g., user_agrees)"
                  value={t.label}
                  onChange={(e) =>
                    data.renameTransition?.(id, t.id, e.target.value)
                  }
                />
                <Handle
                  type="source"
                  id={`t-${t.id}`}
                  position={Position.Right}
                  className="!bg-amber-500"
                  style={{
                    ...HANDLE_BASE,
                    position: "absolute",
                    top: "50%",
                    right: -18,
                    transform: "translateY(-50%)",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ClosingNode({ id, data }: { id: string; data: ClosingNodeData }) {
  const updateNodeInternals = useUpdateNodeInternals();
  return (
    <div
      className={cn("relative w-[560px] rounded-xl border p-3", pastel.closing)}
    >
      <HeaderBar label="Closing" />
      <NodeMenu
        onDuplicate={() => data.onDuplicate?.(id)}
        onDelete={() => data.onDelete?.(id)}
      />

      <div className="relative">
        <Input
          className="h-9 pr-10 bg-white"
          placeholder="Enter Node Name"
          value={data.displayName}
          onChange={(e) => data.onChange?.(id, { displayName: e.target.value })}
          onPointerDown={(e) => e.stopPropagation()}
        />
        <Handle
          type="target"
          id="in"
          position={Position.Left}
          className="!bg-emerald-500"
          style={{
            ...HANDLE_BASE,
            position: "absolute",
            top: "50%",
            left: -18,
            transform: "translateY(-50%)",
          }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs opacity-70">Prompt</span>
        <VariablesButton onPick={(v) => data.insertVar?.(id, v)} />
      </div>
      <Textarea
        ref={(el) => data.setPromptRef?.(id, el)}
        className="mt-1 min-h-[130px] bg-white resize-y"
        placeholder="Enter your closing prompt here"
        value={data.prompt}
        onChange={(e) => data.onChange?.(id, { prompt: e.target.value })}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseUp={() => updateNodeInternals(id)}
      />

      <div className="mt-3 flex w-full items-center justify-between gap-2">
        <span className="text-sm font-medium whitespace-nowrap">
          Choose Voice
        </span>
        <div className="ml-auto min-w-0">
          <Select
            value={data.voice}
            onValueChange={(v) => data.onChange?.(id, { voice: v })}
          >
            <SelectTrigger
              className="h-8 min-w-0 w-auto shrink bg-white"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <SelectValue className="truncate" placeholder="Select voice" />
            </SelectTrigger>
            <SelectContent className="max-h-64">
              {INDIAN_LANGUAGE_VOICES.map((v) => (
                <SelectItem key={v.value} value={v.value}>
                  {v.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   PAGE
============================================================================ */
export default function FlowByIdPage() {
  return (
    <ReactFlowProvider>
      <Builder />
    </ReactFlowProvider>
  );
}

function Builder() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const workflowId = params?.id as string;

  const { toast } = useToast();
  const reactFlowWrapper = useRef<HTMLDivElement | null>(null);
  const [rf, setRf] = useState<ReactFlowInstance | null>(null);

  const [nodes, setNodes, onNodesChange] = useNodesState<FlowData>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge[]>([]);

  // Settings
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [workflowName, setWorkflowName] = useState("untitled_workflow");
  const [selectedTool, setSelectedTool] = useState<
    "greeting" | "prompt" | "closing" | null
  >(null);

  // Agent settings (aligned with /new page)
  const [systemPrompt, setSystemPrompt] = useState("");
  const [model, setModel] = useState<string>(
    MODEL_OPTIONS[0]?.value ?? "meta-llama/llama-4-maverick-17b-128e-instruct"
  );
  const [temperature, setTemperature] = useState<number>(0.4);
  const [maxTokens, setMaxTokens] = useState<number>(500);

  // Global Voice controls
  const [useGlobalVoice, setUseGlobalVoice] = useState<boolean>(false);
  const [globalVoice, setGlobalVoice] = useState<string>(
    INDIAN_LANGUAGE_VOICES[0]?.value ?? "alloy"
  );

  // Greeting prompt text from env (display only here)
  const [greetingText, setGreetingText] = useState("");

  // NEW: Configuration API State
  const [realtimeEnabled, setRealtimeEnabled] = useState<boolean>(false);

  // Realtime Configuration
  const [realtimeModel, setRealtimeModel] = useState<string>(
    REALTIME_MODEL_OPTIONS[0]?.value ?? "gemini-2.0-flash-live-001"
  );
  const [realtimeVoice, setRealtimeVoice] = useState<string>(
    REALTIME_VOICE_OPTIONS[0]?.value ?? "Puck"
  );
  const [realtimeTemperature, setRealtimeTemperature] = useState<number>(0.8);
  const [realtimeLanguage, setRealtimeLanguage] = useState<string>(
    REALTIME_LANGUAGE_OPTIONS[0]?.value ?? "en-IN"
  );

  // Normal Configuration (existing TTS/LLM)
  const [ttsGender, setTtsGender] = useState<string>("female");
  const [ttsLang, setTtsLang] = useState<string>("hi-IN");
  const [ttsVoice, setTtsVoice] = useState<string>("hi-IN-Chirp3-HD-Achernar");
  const [llmModel, setLlmModel] = useState<string>("gemini-2.0-flash-exp");
  const [llmTemperature, setLlmTemperature] = useState<number>(0.7);

  // Assistant Configuration
  const [assistantGreeting, setAssistantGreeting] = useState<string>(
    " You are Nisha, Introduce yourself to the {{username}} based on their information."
  );

  // Loading state for configuration operations
  const [configLoading, setConfigLoading] = useState<boolean>(false);

  const promptRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  /* ---------------------------- Helper functions for settings drawer ---------------------------- */

  // Create a localConfig object from individual state variables
  const localConfig = useMemo(
    () => ({
      REALTIME: realtimeEnabled,
      GOOGLE_REALTIME_MODEL: realtimeModel,
      GOOGLE_REALTIME_VOICE: realtimeVoice,
      GOOGLE_REALTIME_TEMPERATURE: realtimeTemperature.toString(),
      GOOGLE_REALTIME_LANGUAGE: realtimeLanguage,
      GOOGLE_LLM_MODEL: llmModel,
      GOOGLE_LLM_TEMPERATURE: llmTemperature.toString(),
      GOOGLE_TTS_VOICE: ttsVoice,
      GOOGLE_TTS_GENDER: ttsGender,
      GOOGLE_TTS_LANG: ttsLang,
    }),
    [
      realtimeEnabled,
      realtimeModel,
      realtimeVoice,
      realtimeTemperature,
      realtimeLanguage,
      llmModel,
      llmTemperature,
      ttsVoice,
      ttsGender,
      ttsLang,
    ]
  );

  // Update function that maps to individual state setters
  const updateLocalConfig = useCallback(
    (updates: Partial<typeof localConfig>) => {
      if (updates.REALTIME !== undefined) {
        setRealtimeEnabled(updates.REALTIME);
      }
      if (updates.GOOGLE_REALTIME_MODEL !== undefined) {
        setRealtimeModel(updates.GOOGLE_REALTIME_MODEL);
      }
      if (updates.GOOGLE_REALTIME_VOICE !== undefined) {
        setRealtimeVoice(updates.GOOGLE_REALTIME_VOICE);
      }
      if (updates.GOOGLE_REALTIME_TEMPERATURE !== undefined) {
        setRealtimeTemperature(parseFloat(updates.GOOGLE_REALTIME_TEMPERATURE));
      }
      if (updates.GOOGLE_REALTIME_LANGUAGE !== undefined) {
        setRealtimeLanguage(updates.GOOGLE_REALTIME_LANGUAGE);
      }
      if (updates.GOOGLE_LLM_MODEL !== undefined) {
        setLlmModel(updates.GOOGLE_LLM_MODEL);
      }
      if (updates.GOOGLE_LLM_TEMPERATURE !== undefined) {
        setLlmTemperature(parseFloat(updates.GOOGLE_LLM_TEMPERATURE));
      }
      if (updates.GOOGLE_TTS_VOICE !== undefined) {
        setTtsVoice(updates.GOOGLE_TTS_VOICE);
      }
      if (updates.GOOGLE_TTS_GENDER !== undefined) {
        setTtsGender(updates.GOOGLE_TTS_GENDER);
      }
      if (updates.GOOGLE_TTS_LANG !== undefined) {
        setTtsLang(updates.GOOGLE_TTS_LANG);
      }
    },
    []
  );

  // Auto-populate voice details based on selected voice
  const updateVoiceDetails = useCallback((voiceValue: string) => {
    const selectedVoice = INDIAN_LANGUAGE_VOICES.find(
      (v) => v.value === voiceValue
    );
    if (selectedVoice) {
      setTtsVoice(voiceValue);
      setTtsGender(selectedVoice.gender?.toLowerCase() || "female");
      setTtsLang(selectedVoice.code || "hi-IN");
    } else {
      // Fallback for basic voices like "alloy"
      setTtsVoice(voiceValue);
    }
  }, []);

  // Get greeting text for display
  const getGreetingText = useCallback(() => {
    return (
      assistantGreeting || greetingText || "Hello! How can I help you today?"
    );
  }, [assistantGreeting, greetingText]);

  /* ---------------------------- Load workflow & env ---------------------------- */
  useEffect(() => {
    if (!workflowId) return;
    (async () => {
      try {
        setLoading(true);
        const headers = {
          ...(getAuthHeaders?.() ?? {}),
          "Content-Type": "application/json",
          Accept: "*/*",
        };

        // Load workflow from new API endpoint
        const wfRes = await fetch(
          `${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/workflows/${workflowId}`,
          { headers }
        );
        if (!wfRes.ok) throw new Error(`Load failed (${wfRes.status})`);
        const wf = await wfRes.json();

        // Extract workflow data from new structure
        const metadata = wf?.metadata ?? {};

        // Use NAME from metadata for consistency with save operation
        const name = metadata.NAME ?? wf?.name ?? "untitled_workflow";
        setWorkflowName(name);

        // Load configuration values from metadata
        setRealtimeEnabled(metadata.REALTIME ?? false);
        setRealtimeModel(
          metadata.GOOGLE_REALTIME_MODEL ?? "gemini-2.0-flash-live-001"
        );
        setRealtimeVoice(metadata.GOOGLE_REALTIME_VOICE ?? "Puck");
        setRealtimeTemperature(
          parseFloat(metadata.GOOGLE_REALTIME_TEMPERATURE ?? "0.8")
        );
        setRealtimeLanguage(metadata.GOOGLE_REALTIME_LANGUAGE ?? "en-IN");

        setTtsGender(metadata.GOOGLE_TTS_GENDER ?? "female");
        setTtsLang(metadata.GOOGLE_TTS_LANG ?? "hi-IN");
        setTtsVoice(metadata.GOOGLE_TTS_VOICE ?? "hi-IN-Chirp3-HD-Achernar");
        setLlmModel(metadata.GOOGLE_LLM_MODEL ?? "gemini-2.0-flash-exp");
        setLlmTemperature(parseFloat(metadata.GOOGLE_LLM_TEMPERATURE ?? "0.7"));

        setAssistantGreeting(
          metadata.ASSISTANT_GREETING ??
            " You are Nisha, Introduce yourself to the {{username}} based on their information."
        );

        // Update legacy state for backward compatibility
        setSystemPrompt(metadata.ASSISTANT_GREETING ?? "");
        setGreetingText(metadata.ASSISTANT_GREETING ?? "");

        // Decode workflow instructions
        let workflowData = null;
        if (metadata.ASSISTANT_INSTRUCTIONS) {
          try {
            const instructions = metadata.ASSISTANT_INSTRUCTIONS;

            // Check if it's a JWT-style token (has 3 parts separated by dots)
            if (
              instructions.includes(".") &&
              instructions.split(".").length === 3
            ) {
              // JWT-style encoding: split and decode the payload (middle part)
              const parts = instructions.split(".");
              const payloadBase64 = parts[1];
              const decodedPayload = atob(payloadBase64);
              workflowData = JSON.parse(decodedPayload);
              console.log(
                "✅ Successfully decoded JWT-style workflow instructions"
              );
            } else {
              // Try regular base64 decode first
              try {
                const decodedInstructions = atob(instructions);
                workflowData = JSON.parse(decodedInstructions);
                console.log(
                  "✅ Successfully decoded base64 workflow instructions"
                );
              } catch {
                // If base64 fails, try direct JSON parse
                try {
                  workflowData = JSON.parse(instructions);
                  console.log(
                    "✅ Successfully parsed JSON workflow instructions"
                  );
                } catch {
                  console.warn(
                    "❌ Failed to decode workflow instructions, treating as null"
                  );
                  workflowData = null;
                }
              }
            }
          } catch (error) {
            console.error("❌ Failed to process workflow instructions:", error);
            workflowData = null;
          }
        }

        // Decode layout data
        let layoutData = null;
        if (metadata.LAYOUT) {
          try {
            const layout = metadata.LAYOUT;

            // Check if it's a JWT-style token (has 3 parts separated by dots)
            if (layout.includes(".") && layout.split(".").length === 3) {
              // JWT-style encoding: split and decode the payload (middle part)
              const parts = layout.split(".");
              const payloadBase64 = parts[1];
              const decodedPayload = atob(payloadBase64);
              layoutData = JSON.parse(decodedPayload);
              console.log("✅ Successfully decoded JWT-style layout data");
            } else {
              // Try regular base64 decode first
              try {
                const decodedLayout = atob(layout);
                layoutData = JSON.parse(decodedLayout);
                console.log("✅ Successfully decoded base64 layout data");
              } catch {
                // If base64 fails, try direct JSON parse
                try {
                  layoutData = JSON.parse(layout);
                  console.log("✅ Successfully parsed JSON layout data");
                } catch {
                  console.warn(
                    "❌ Failed to decode layout data, treating as null"
                  );
                  layoutData = null;
                }
              }
            }
          } catch (error) {
            console.error("❌ Failed to process layout data:", error);
            layoutData = null;
          }
        }

        // Build graph from layout data first (preferred), then workflow data, then fallback
        if (layoutData?.nodes?.length && layoutData?.edges) {
          // Use saved layout to reconstruct the exact visual representation
          const layoutNodes: FlowNode[] = layoutData.nodes.map((n: any) => ({
            ...n,
            data: {
              ...n.data,
            },
          }));
          const layoutEdges: Edge[] = layoutData.edges;

          // Reinject handler functions
          setNodes(
            layoutNodes.map((n) => ({
              ...n,
              data: {
                ...n.data,
                onChange: onChangeNodeData,
                onDelete: removeNode,
                onDuplicate: duplicateNode,
                setPromptRef,
                insertVar,
                addTransition,
                removeTransition,
                renameTransition,
              },
            }))
          );
          setEdges(layoutEdges);
          setTimeout(() => rf?.fitView?.({ padding: 0.2, minZoom: 0.25 }), 0);
          return;
        }

        // Try to build from new workflow format (nodes array)
        if (
          workflowData?.nodes &&
          Array.isArray(workflowData.nodes) &&
          workflowData?.start_node
        ) {
          const built = buildGraphFromNodes(
            workflowData.nodes,
            workflowData.start_node
          );
          setNodes(built.nodes);
          setEdges(built.edges);
          setTimeout(() => rf?.fitView?.({ padding: 0.2, minZoom: 0.25 }), 0);
          return;
        }

        // Fallback: try legacy states format if available
        if (workflowData?.states) {
          const states = workflowData.states ?? {};
          const initialState = workflowData.initialState ?? null;
          const built = buildGraphFromStates(states, initialState);
          setNodes(built.nodes);
          setEdges(built.edges);
          setTimeout(() => rf?.fitView?.({ padding: 0.2, minZoom: 0.25 }), 0);
          return;
        }

        // If no workflow data available, start with empty canvas
        setNodes([]);
        setEdges([]);
        setTimeout(() => rf?.fitView?.({ padding: 0.2, minZoom: 0.25 }), 0);
      } catch (e: any) {
        toast({
          title: "Failed to load workflow",
          description: e?.message ?? String(e),
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workflowId, rf]);

  /* ---------------------------- Autosave draft locally ---------------------------- */
  const debouncedAutosave = useDebouncedCallback(() => {
    const draft = JSON.stringify({
      nodes,
      edges,
      settings: {
        workflowName,
        systemPrompt,
        model,
        temperature,
        maxTokens,
        useGlobalVoice,
        globalVoice,
      },
    });
    localStorage.setItem(LS_DRAFT_KEY, draft);
  }, 400);

  useEffect(() => {
    debouncedAutosave();
  }, [
    nodes,
    edges,
    workflowName,
    systemPrompt,
    model,
    temperature,
    maxTokens,
    useGlobalVoice,
    globalVoice,
    // Note: debouncedAutosave is intentionally omitted to prevent infinite loops
  ]);

  /* ---------------------------- Node data helpers ---------------------------- */
  const setPromptRef = useCallback(
    (id: string, el: HTMLTextAreaElement | null) => {
      promptRefs.current[id] = el;
    },
    []
  );

  const insertVar = useCallback(
    (nodeId: string, variable: string) => {
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id !== nodeId) return n;
          const ref = promptRefs.current[nodeId];
          if (!ref) return n;
          const token = `{{${variable}}}`;
          const start = ref.selectionStart ?? 0;
          const end = ref.selectionEnd ?? 0;
          const current = (n.data as any).prompt || "";
          const next = current.slice(0, start) + token + current.slice(end);
          return { ...n, data: { ...n.data, prompt: next } };
        })
      );
    },
    [setNodes]
  );

  const onChangeNodeData = useCallback(
    (id: string, patch: Partial<BaseNodeData>) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === id ? { ...n, data: { ...n.data, ...patch } } : n
        )
      );
    },
    [setNodes]
  );

  const removeNode = useCallback(
    (id: string) => {
      // prevent deleting synthetic greeting
      setNodes((currentNodes) => {
        const isSyntheticGreeting = currentNodes.find(
          (n) => n.id === id && n.type === "greeting"
        );
        if (isSyntheticGreeting) return currentNodes;
        return currentNodes.filter((n) => n.id !== id);
      });
      setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
    },
    [setEdges, setNodes]
  );

  const duplicateNode = useCallback(
    (id: string) => {
      let created: FlowNode | null = null;
      setNodes((nds) => {
        const original = nds.find((n) => n.id === id);
        if (!original || isGreeting(original)) return nds; // don't duplicate synthetic greeting

        // TypeScript assertion: we know original exists and is not a greeting node
        const originalNode = original as FlowNode;
        const newId = `${originalNode.type}_${Date.now()}`;
        const widthOffset = isGreeting(originalNode) ? 440 : 560;
        const dup: FlowNode = {
          ...originalNode,
          id: newId,
          position: {
            x: originalNode.position.x + widthOffset + 40,
            y: originalNode.position.y,
          },
          selected: false,
          dragging: false,
          data: {
            ...(originalNode.data as any),
            displayName: `${
              (originalNode.data as any).displayName ?? originalNode.id
            } Copy`,
          },
        } as FlowNode;
        created = dup;
        return nds.concat(dup);
      });
      if (created && rf) {
        const createdNode = created as FlowNode;
        const w = isGreeting(createdNode) ? 440 : 560;
        const centerX = createdNode.position.x + w / 2;
        const centerY = createdNode.position.y + 150;
        rf.setCenter(centerX, centerY, {
          duration: 600,
          zoom: rf.getZoom() || 1,
        });
      }
    },
    [setNodes, rf]
  );

  // Transition handlers
  const addTransition = useCallback(
    (id: string) => {
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id !== id || !isPrompt(n)) return n;
          return {
            ...n,
            data: {
              ...n.data,
              transitions: [...n.data.transitions, { id: genId(), label: "" }],
            },
          };
        })
      );
    },
    [setNodes]
  );

  const removeTransition = useCallback(
    (id: string, tid: string) => {
      setEdges((eds) =>
        eds.filter((e) => !(e.source === id && e.sourceHandle === `t-${tid}`))
      );
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id !== id || !isPrompt(n)) return n;
          return {
            ...n,
            data: {
              ...n.data,
              transitions: n.data.transitions.filter((t) => t.id !== tid),
            },
          };
        })
      );
    },
    [setEdges, setNodes]
  );

  const renameTransition = useCallback(
    (id: string, tid: string, name: string) => {
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id !== id || !isPrompt(n)) return n;
          return {
            ...n,
            data: {
              ...n.data,
              transitions: n.data.transitions.map((t) =>
                t.id === tid ? { ...t, label: name } : t
              ),
            },
          };
        })
      );
    },
    [setNodes]
  );

  // Note: Handler injection is now done during node creation/modification instead of in a separate useEffect
  // to prevent infinite loops. Each place where nodes are created should include the handlers.

  /* ---------------------------- DnD palette ---------------------------- */
  const onDragStart = useCallback(
    (evt: React.DragEvent, type: "greeting" | "prompt" | "closing") => {
      evt.dataTransfer.setData("application/reactflow", type);
      evt.dataTransfer.effectAllowed = "move";
      setSelectedTool(type);
      localStorage.setItem(LS_SELECTED_TOOL_KEY, type);
    },
    []
  );

  const onDrop = useCallback(
    (evt: React.DragEvent) => {
      evt.preventDefault();
      const type = evt.dataTransfer.getData("application/reactflow") as
        | "greeting"
        | "prompt"
        | "closing";
      if (!type || !rf) return;

      // Check for greeting node using state function instead of closure
      if (type === "greeting") {
        setNodes((currentNodes) => {
          if (currentNodes.some((n) => isGreeting(n))) {
            toast({
              title: "Greeting node is managed by env and already present.",
              variant: "destructive",
            });
            return currentNodes; // Return unchanged if greeting exists
          }

          // Create greeting node if none exists
          const bounds = reactFlowWrapper.current?.getBoundingClientRect();
          const position = rf.project({
            x: evt.clientX - (bounds?.left ?? 0),
            y: evt.clientY - (bounds?.top ?? 0),
          });

          const common: BaseNodeData = {
            displayName: "greeting node",
            prompt: "",
            voice: INDIAN_LANGUAGE_VOICES[0]?.value ?? "alloy",
            onChange: onChangeNodeData,
            onDelete: removeNode,
            onDuplicate: duplicateNode,
            setPromptRef,
            insertVar,
          };

          const id = `${type}_${Date.now()}`;
          const node: FlowNode = {
            id,
            type: "greeting",
            position,
            data: { ...common, prompt: greetingText } as GreetingNodeData,
          };
          return currentNodes.concat(node);
        });
        return;
      }

      const bounds = reactFlowWrapper.current?.getBoundingClientRect();
      const position = rf.project({
        x: evt.clientX - (bounds?.left ?? 0),
        y: evt.clientY - (bounds?.top ?? 0),
      });

      const displayName = type === "prompt" ? "prompt" : "closing";
      const common: BaseNodeData = {
        displayName,
        prompt: "",
        voice: INDIAN_LANGUAGE_VOICES[0]?.value ?? "alloy",
        onChange: onChangeNodeData,
        onDelete: removeNode,
        onDuplicate: duplicateNode,
        setPromptRef,
        insertVar,
      };

      const id = `${type}_${Date.now()}`;

      if (type === "prompt") {
        const node: FlowNode = {
          id,
          type: "prompt",
          position,
          data: {
            ...common,
            transitions: [{ id: genId(), label: "" }],
            addTransition,
            removeTransition,
            renameTransition,
          } as PromptNodeData,
        };
        setNodes((nds) => nds.concat(node));
      } else {
        const node: FlowNode = {
          id,
          type: "closing",
          position,
          data: { ...common } as ClosingNodeData,
        };
        setNodes((nds) => nds.concat(node));
      }
    },
    [
      rf,
      // Removed `nodes` to prevent dependency loop
      greetingText,
      setNodes,
      onChangeNodeData,
      removeNode,
      duplicateNode,
      setPromptRef,
      insertVar,
      addTransition,
      removeTransition,
      renameTransition,
      toast,
    ]
  );

  const onDragOver = useCallback((evt: React.DragEvent) => {
    evt.preventDefault();
    evt.dataTransfer.dropEffect = "move";
  }, []);

  // Refs to store current state for validation functions to avoid dependency issues
  const nodesRef = useRef<FlowNode[]>([]);
  const edgesRef = useRef<Edge[]>([]);

  // Update refs when nodes/edges change
  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    edgesRef.current = edges;
  }, [edges]);

  /* ---------------------------- Connections & rules ---------------------------- */
  const isValidConnection = useCallback(
    (c: Connection) => {
      const currentNodes = nodesRef.current;
      const currentEdges = edgesRef.current;

      const s = currentNodes.find((n) => n.id === c.source);
      const t = currentNodes.find((n) => n.id === c.target);
      if (!s || !t || !c.source || !c.target) return false;

      if (isClosing(s)) return false;

      if (isGreeting(s)) {
        if (!isPrompt(t)) return false;
        const already = currentEdges.some((e) => e.source === c.source);
        return !already;
      }

      if (isPrompt(s)) {
        if (!c.sourceHandle?.startsWith("t-")) return false;
        if (!(isPrompt(t) || isClosing(t))) return false;
        const exists = currentEdges.some(
          (e) => e.source === c.source && e.sourceHandle === c.sourceHandle
        );
        return !exists;
      }
      return false;
    },
    [] // No dependencies - uses refs for current values
  );

  const onConnect: OnConnect = useCallback(
    (params) => {
      if (!isValidConnection(params)) return;
      setEdges((eds) => addEdge(params, eds));
    },
    [isValidConnection, setEdges]
  );

  const nodeTypes: NodeTypes = useMemo(
    () => ({
      greeting: (p) => <GreetingNode {...(p as any)} />,
      prompt: (p) => <PromptNode {...(p as any)} />,
      closing: (p) => <ClosingNode {...(p as any)} />,
    }),
    []
  );

  const defaultEdgeOptions = useMemo(
    () => ({
      type: "smoothstep" as const,
      style: { strokeWidth: 3.5 },
      animated: true,
    }),
    []
  );

  /* ---------------------------- Build graph from legacy states ---------------------------- */
  function buildGraphFromStates(
    states: Record<
      string,
      {
        prompt?: string;
        transitions?: Record<string, string>;
        isEndState?: boolean;
        voice?: string;
      }
    >,
    initialState: string | null
  ) {
    const nodesOut: FlowNode[] = [];
    const edgesOut: Edge[] = [];

    // Synthetic greeting (env)
    const greetingId = `greeting_${Date.now()}`;
    nodesOut.push({
      id: greetingId,
      type: "greeting",
      position: { x: 80, y: 40 },
      data: {
        displayName: "greeting node",
        prompt: greetingText,
        voice: globalVoice,
        onChange: onChangeNodeData,
        onDelete: removeNode,
        onDuplicate: duplicateNode,
        setPromptRef,
        insertVar,
      },
    } as FlowNode);

    // Create nodes for each state
    const idMap = new Map<string, string>(); // stateKey -> uiNodeId
    let x = 360;
    let y = 40;
    const colW = 640;
    const rowH = 320;
    let i = 0;

    Object.entries(states).forEach(([key, val]) => {
      const uiId = `${val?.isEndState ? "closing" : "prompt"}_${key}`;
      idMap.set(key, uiId);

      const baseData = {
        displayName: key.replace(/_/g, " "),
        prompt: val?.prompt ?? "",
        voice: val?.voice ?? "",
        onChange: onChangeNodeData,
        onDelete: removeNode,
        onDuplicate: duplicateNode,
        setPromptRef,
        insertVar,
      } as BaseNodeData;

      const node: FlowNode = val?.isEndState
        ? {
            id: uiId,
            type: "closing",
            position: {
              x: x + (i % 2) * colW,
              y: y + Math.floor(i / 2) * rowH,
            },
            data: baseData as ClosingNodeData,
          }
        : {
            id: uiId,
            type: "prompt",
            position: {
              x: x + (i % 2) * colW,
              y: y + Math.floor(i / 2) * rowH,
            },
            data: { ...(baseData as any), transitions: [] } as PromptNodeData,
          };
      nodesOut.push(node);
      i++;
    });

    // Build transitions for prompts
    Object.entries(states).forEach(([key, val]) => {
      if (val?.isEndState) return;
      const sourceId = idMap.get(key)!;
      const trans = val?.transitions ?? {};
      const promptNode = nodesOut.find(
        (n) => n.id === sourceId
      ) as Node<PromptNodeData>;
      if (!promptNode) return;

      // Create handle rows matching transition keys
      const items: TransitionItem[] = Object.keys(trans).map((k) => ({
        id: genId(),
        label: k,
      }));
      (promptNode.data as any).transitions = items;

      // Wire edges
      items.forEach((item) => {
        const targetKey = trans[item.label];
        const targetId = idMap.get(targetKey);
        if (!targetId) return;
        edgesOut.push({
          id: `e_${sourceId}_${item.id}_${targetId}`,
          source: sourceId,
          target: targetId,
          sourceHandle: `t-${item.id}`,
        });
      });
    });

    // Wire greeting to initial state
    if (initialState && idMap.get(initialState)) {
      edgesOut.push({
        id: `e_${greetingId}_out_${idMap.get(initialState)}`,
        source: greetingId,
        target: idMap.get(initialState)!,
        sourceHandle: "out",
      });
    }

    return { nodes: nodesOut, edges: edgesOut };
  }

  /* ---------------------------- Build graph from new format nodes ---------------------------- */
  function buildGraphFromNodes(
    nodes: Array<{
      id: string;
      instruction: { type: string; text: string };
      edges: Array<{
        destination_node_id: string;
        transition_condition: { type: string; prompt: string };
      }>;
      voice?: string;
    }>,
    startNode: string
  ) {
    const nodesOut: FlowNode[] = [];
    const edgesOut: Edge[] = [];

    // Synthetic greeting (env)
    const greetingId = `greeting_${Date.now()}`;
    nodesOut.push({
      id: greetingId,
      type: "greeting",
      position: { x: 80, y: 40 },
      data: {
        displayName: "greeting node",
        prompt: greetingText,
        voice: globalVoice,
        onChange: onChangeNodeData,
        onDelete: removeNode,
        onDuplicate: duplicateNode,
        setPromptRef,
        insertVar,
      },
    } as FlowNode);

    // Create nodes
    const idMap = new Map<string, string>(); // api id -> ui id
    let x = 360;
    let y = 40;
    const colW = 640;
    const rowH = 320;
    let i = 0;

    nodes.forEach((nodeData) => {
      const uiId = `${nodeData.edges.length === 0 ? "closing" : "prompt"}_${
        nodeData.id
      }`;
      idMap.set(nodeData.id, uiId);

      const baseData = {
        displayName: nodeData.id.replace(/_/g, " "),
        prompt: nodeData.instruction.text || "",
        voice: nodeData.voice || "",
        onChange: onChangeNodeData,
        onDelete: removeNode,
        onDuplicate: duplicateNode,
        setPromptRef,
        insertVar,
      } as BaseNodeData;

      const node: FlowNode =
        nodeData.edges.length === 0
          ? {
              id: uiId,
              type: "closing",
              position: {
                x: x + (i % 2) * colW,
                y: y + Math.floor(i / 2) * rowH,
              },
              data: baseData as ClosingNodeData,
            }
          : {
              id: uiId,
              type: "prompt",
              position: {
                x: x + (i % 2) * colW,
                y: y + Math.floor(i / 2) * rowH,
              },
              data: { ...(baseData as any), transitions: [] } as PromptNodeData,
            };
      nodesOut.push(node);
      i++;
    });

    // Build transitions for prompts
    nodes.forEach((nodeData) => {
      if (nodeData.edges.length === 0) return; // closing node
      const sourceId = idMap.get(nodeData.id)!;
      const promptNode = nodesOut.find(
        (n) => n.id === sourceId
      ) as Node<PromptNodeData>;
      if (!promptNode) return;

      // Create handle rows matching transition conditions
      const items: TransitionItem[] = nodeData.edges.map((edge) => ({
        id: genId(),
        label: edge.transition_condition.prompt,
      }));
      (promptNode.data as any).transitions = items;

      // Wire edges
      items.forEach((item, idx) => {
        const edge = nodeData.edges[idx];
        const targetId = idMap.get(edge.destination_node_id);
        if (!targetId) return;
        edgesOut.push({
          id: `e_${sourceId}_${item.id}_${targetId}`,
          source: sourceId,
          target: targetId,
          sourceHandle: `t-${item.id}`,
        });
      });
    });

    // Wire greeting to start node
    if (startNode && idMap.get(startNode)) {
      edgesOut.push({
        id: `e_${greetingId}_out_${idMap.get(startNode)}`,
        source: greetingId,
        target: idMap.get(startNode)!,
        sourceHandle: "out",
      });
    }

    return { nodes: nodesOut, edges: edgesOut };
  }

  /* ---------------------------- Build payload for update ---------------------------- */
  function buildUpdatePayload() {
    // Determine start node (greeting's single outgoing edge)
    const greeting = nodes.find((n) => isGreeting(n));
    if (!greeting) throw new Error("Synthetic Greeting node missing.");
    const out = edges.find((e) => e.source === greeting.id);
    if (!out) throw new Error("Connect Greeting to a start Prompt node.");
    const startNode = nodes.find((n) => n.id === out.target && isPrompt(n));
    if (!startNode) throw new Error("Greeting must connect to a Prompt node.");

    // Map UI node ids -> API ids
    const taken = new Set<string>();
    const idMap = new Map<string, string>();
    nodes.forEach((n) => {
      const base = toApiId((n.data as any).displayName || n.id);
      const apiId = uniqueify(taken, base);
      taken.add(apiId);
      idMap.set(n.id, apiId);
    });

    // Build nodes array WITHOUT the Greeting node
    const nodeObjs = nodes
      .filter((n): n is FlowNode => !isGreeting(n))
      .map((n: FlowNode) => {
        const nid = idMap.get(n.id)!;
        const base: any = {
          id: nid,
          instruction: {
            type: "prompt",
            text: (n.data as any).prompt || "",
          },
          edges: [] as any[],
        };

        if (isPrompt(n)) {
          base.edges = (n.data as PromptNodeData).transitions
            .map((t: TransitionItem) => {
              const e = edges.find(
                (edge) =>
                  edge.source === n.id && edge.sourceHandle === `t-${t.id}`
              );
              return e
                ? {
                    destination_node_id: idMap.get(e.target!)!,
                    transition_condition: {
                      type: "prompt",
                      prompt: toApiId(t.label || "transition"),
                    },
                  }
                : null;
            })
            .filter(Boolean);
        }

        return base;
      });

    // Return the simplified format
    return {
      conversation_id: `conversation_${workflowId}_${Date.now()}`,
      globalPrompt: systemPrompt || "You are a helpful assistant",
      start_node: idMap.get(startNode.id)!, // determined by Greeting → Prompt
      nodes: nodeObjs,
    };
  }

  /* ---------------------------- Export & Save ---------------------------- */
  const onExport = useCallback(() => {
    try {
      const payload = buildUpdatePayload();
      download(
        `${toApiId(workflowName)}.json`,
        JSON.stringify(payload, null, 2)
      );
      toast({ title: "Exported JSON" });
    } catch (err: any) {
      toast({
        title: "Export failed",
        description: err?.message ?? String(err),
        variant: "destructive",
      });
    }
  }, [
    workflowName,
    toast,
    nodes,
    edges,
    systemPrompt,
    useGlobalVoice,
    globalVoice,
  ]);

  /* ---------------------------- JWT Encoding Utility ---------------------------- */
  function encodeWorkflowToJWT(workflowData: any): string {
    try {
      return btoa(JSON.stringify(workflowData));
    } catch (error) {
      console.error("JWT encoding failed:", error);
      return "";
    }
  }

  /* ---------------------------- Workflow Saving ---------------------------- */
  async function saveToBackend() {
    try {
      const workflowPayload = buildUpdatePayload();
      const auth = getAuthHeaders?.() ?? {};
      const headers = {
        ...auth,
        "Content-Type": "application/json",
        Accept: "*/*",
      };

      // Encode the workflow JSON to JWT for ASSISTANT_INSTRUCTIONS
      const jwtEncodedWorkflow = encodeWorkflowToJWT(workflowPayload);

      // Encode the layout (nodes and edges positions) with JWT
      const layoutPayload = {
        nodes: nodes.map((node) => ({
          id: node.id,
          type: node.type,
          position: node.position,
          data: node.data,
        })),
        edges: edges.map((edge) => ({
          id: edge.id,
          source: edge.source,
          target: edge.target,
          sourceHandle: edge.sourceHandle,
          targetHandle: edge.targetHandle,
        })),
      };
      const encodedLayout = encodeWorkflowToJWT(layoutPayload);

      // Prepare complete metadata
      const metadata: Record<string, any> = {
        REALTIME: realtimeEnabled,
        NAME: workflowName, // Add workflow name
        TYPE: "MULTIPROMPT", // Add workflow type
        ASSISTANT_GREETING: assistantGreeting,
        ASSISTANT_INSTRUCTIONS: jwtEncodedWorkflow,
        LAYOUT: encodedLayout,
      };

      // Add realtime or normal configuration based on toggle
      if (realtimeEnabled) {
        metadata.GOOGLE_REALTIME_MODEL = realtimeModel;
        metadata.GOOGLE_REALTIME_VOICE = realtimeVoice;
        metadata.GOOGLE_REALTIME_TEMPERATURE = String(realtimeTemperature);
        metadata.GOOGLE_REALTIME_LANGUAGE = realtimeLanguage;
      } else {
        metadata.GOOGLE_TTS_GENDER = ttsGender;
        metadata.GOOGLE_TTS_LANG = ttsLang;
        metadata.GOOGLE_TTS_VOICE = ttsVoice;
        metadata.GOOGLE_LLM_MODEL = llmModel;
        metadata.GOOGLE_LLM_TEMPERATURE = String(llmTemperature);
      }

      // Prepare payload for PUT request
      const payload = {
        id: workflowId,
        metadata: metadata,
      };

      console.log("💾 Updating workflow via PUT /workflows/{id}:");
      console.log("📦 Full Payload:", JSON.stringify(payload, null, 2));
      console.log(
        "🏗️ Workflow Payload (before encoding):",
        JSON.stringify(workflowPayload, null, 2)
      );
      console.log("🔐 Encoded Workflow:", jwtEncodedWorkflow);
      console.log(
        "🎨 Layout Payload (before encoding):",
        JSON.stringify(layoutPayload, null, 2)
      );
      console.log("🔐 Encoded Layout:", encodedLayout);

      // Save to new workflows API endpoint
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/workflows/${workflowId}`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Workflow update failed (${response.status}): ${errorText}`
        );
      }

      const result = await response.json();
      console.log("✅ Workflow updated successfully:", result);

      return true;
    } catch (error) {
      console.error("Failed to save workflow:", error);
      throw error;
    }
  }

  const onSave = useCallback(async () => {
    try {
      setLoading(true);
      await saveToBackend();
      toast({ title: "Workflow saved" });
      localStorage.removeItem(LS_DRAFT_KEY);
      router.push(`/dashboard/workflow/multipromptflow/${workflowId}`);
    } catch (err: any) {
      toast({
        title: "Save failed",
        description: err?.message ?? String(err),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [router, toast, saveToBackend, workflowId]);

  /* ---------------------------- Fit view on node changes ---------------------------- */
  useEffect(() => {
    if (!rf) return;
    const t = window.setTimeout(
      () => rf.fitView?.({ padding: 0.2, minZoom: 0.25 }),
      50
    );
    return () => window.clearTimeout(t);
  }, [rf, nodes.length]);

  /* --------------------------------- UI --------------------------------- */
  return (
    <div className="relative -my-8 flex h-[calc(100vh-4rem)] w-full overflow-hidden rounded-lg border bg-white shadow-sm">
      {/* Left Palette */}
      <aside className="flex w-[280px] flex-col border-r p-3">
        <div className="flex items-center gap-2">
          <Input
            value={workflowName}
            onChange={(e) => setWorkflowName(e.target.value)}
            className="h-9"
            placeholder="Workflow name"
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDrawerOpen(true)}
            title="Settings"
          >
            <Settings2 className="h-5 w-5" />
          </Button>
        </div>

        <div className="mt-4">
          <div className="mb-2 text-sm font-semibold">Node Palette</div>
          <div className="space-y-2">
            <div
              draggable
              onDragStart={(e) => onDragStart(e, "greeting")}
              className={cn(
                "cursor-grab select-none rounded-md border px-3 py-2",
                "bg-emerald-50 hover:bg-emerald-100",
                selectedTool === "greeting" && "ring-2 ring-emerald-300"
              )}
            >
              Greeting
            </div>
            <div
              draggable
              onDragStart={(e) => onDragStart(e, "prompt")}
              className={cn(
                "cursor-grab select-none rounded-md border px-3 py-2",
                "bg-amber-50 hover:bg-amber-100",
                selectedTool === "prompt" && "ring-2 ring-amber-300"
              )}
            >
              Prompt
            </div>
            <div
              draggable
              onDragStart={(e) => onDragStart(e, "closing")}
              className={cn(
                "cursor-grab select-none rounded-md border px-3 py-2",
                "bg-rose-50 hover:bg-rose-100",
                selectedTool === "closing" && "ring-2 ring-rose-300"
              )}
            >
              Closing
            </div>
          </div>
        </div>

        <div className="mt-6">
          <div className="mb-2 text-sm font-semibold">Legend</div>
          <div className="grid grid-cols-1 gap-1 text-xs">
            <div className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-full bg-emerald-500" />
              Incoming/Outgoing ports
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-full bg-amber-500" />
              Transition handles
            </div>
          </div>
        </div>
      </aside>

      {/* Canvas */}
      <div className="relative flex-1">
        <div ref={reactFlowWrapper} className="absolute inset-0">
          <div className="pointer-events-none absolute right-4 top-4 z-[40] flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="pointer-events-auto bg-accent text-accent-foreground hover:bg-accent/90"
              onClick={onExport}
            >
              Export JSON <Download className="ml-2 h-4 w-4" />
            </Button>
            <Button
              size="sm"
              className="pointer-events-auto"
              onClick={onSave}
              disabled={loading}
            >
              {loading ? (
                <>
                  Saving <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                </>
              ) : (
                <>
                  Save <Save className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="pointer-events-auto bg-accent text-accent-foreground hover:bg-accent/90"
              onClick={() => router.push("/dashboard/workflow")}
            >
              Close
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="pointer-events-auto bg-accent text-accent-foreground hover:bg-accent/90"
              onClick={() => {
                const draft = localStorage.getItem(LS_DRAFT_KEY);
                if (!draft) return;
                try {
                  const parsed = JSON.parse(draft);
                  setNodes(parsed.nodes ?? []);
                  setEdges(parsed.edges ?? []);
                  toast({ title: "Reverted to draft" });
                } catch {}
              }}
            >
              Cancel
            </Button>
          </div>

          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={nodeTypes}
            onInit={setRf}
            onConnect={onConnect}
            isValidConnection={isValidConnection}
            onDrop={onDrop}
            onDragOver={onDragOver}
            defaultEdgeOptions={defaultEdgeOptions}
            connectionLineType={ConnectionLineType.SmoothStep}
            connectionLineStyle={{ strokeWidth: 3.5, stroke: "#64748b" }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={24}
              size={1.5}
              color="#cbd5e1"
            />
            <MiniMap
              pannable
              zoomable
              nodeColor={(n: Node<FlowData>) =>
                n.type === "greeting"
                  ? "#86efac"
                  : n.type === "prompt"
                  ? "#fde68a"
                  : n.type === "closing"
                  ? "#fecaca"
                  : "#cbd5e1"
              }
              nodeStrokeColor={(n: Node<FlowData>) =>
                n.type === "greeting"
                  ? "#34d399"
                  : n.type === "prompt"
                  ? "#f59e0b"
                  : n.type === "closing"
                  ? "#f43f5e"
                  : "#94a3b8"
              }
            />
            <Controls showInteractive position="bottom-left" />
          </ReactFlow>
        </div>
      </div>

      {/* Settings Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/30"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="absolute right-0 top-0 h-full w-[420px] border-l bg-white overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b px-6 py-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Agent Settings</h2>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDrawerOpen(false)}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Realtime Toggle */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Realtime Mode</label>
                  <Switch
                    checked={localConfig.REALTIME}
                    onCheckedChange={(checked) => {
                      const updates = { REALTIME: checked };
                      updateLocalConfig(updates);
                    }}
                    disabled={configLoading}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {localConfig.REALTIME
                    ? "Using Google Realtime API"
                    : "Using traditional TTS + LLM"}
                </p>
              </div>

              {/* Tab Navigation - Show only the active tab based on REALTIME toggle */}
              <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
                {localConfig.REALTIME ? (
                  <button
                    className="flex-1 px-3 py-2 text-sm font-medium rounded-md bg-white text-gray-900 shadow-sm cursor-default"
                    disabled
                  >
                    Realtime
                  </button>
                ) : (
                  <button
                    className="flex-1 px-3 py-2 text-sm font-medium rounded-md bg-white text-gray-900 shadow-sm cursor-default"
                    disabled
                  >
                    Normal
                  </button>
                )}
              </div>

              {/* Configuration Content - Show based on REALTIME toggle */}
              {localConfig.REALTIME ? (
                <div className="space-y-4">
                  {/* Realtime Model */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Realtime Model
                    </label>
                    <Select
                      value={localConfig.GOOGLE_REALTIME_MODEL}
                      onValueChange={(value) => {
                        updateLocalConfig({ GOOGLE_REALTIME_MODEL: value });
                      }}
                      disabled={configLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select model" />
                      </SelectTrigger>
                      <SelectContent>
                        {REALTIME_MODEL_OPTIONS.map((m) => (
                          <SelectItem key={m.value} value={m.value}>
                            {m.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Realtime Voice */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Realtime Voice
                    </label>
                    <Select
                      value={localConfig.GOOGLE_REALTIME_VOICE}
                      onValueChange={(value) => {
                        updateLocalConfig({ GOOGLE_REALTIME_VOICE: value });
                      }}
                      disabled={configLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select voice" />
                      </SelectTrigger>
                      <SelectContent className="max-h-64">
                        {REALTIME_VOICE_OPTIONS.map((v) => (
                          <SelectItem key={v.value} value={v.value}>
                            {v.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Realtime Language */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Language</label>
                    <Select
                      value={localConfig.GOOGLE_REALTIME_LANGUAGE}
                      onValueChange={(value) => {
                        updateLocalConfig({ GOOGLE_REALTIME_LANGUAGE: value });
                      }}
                      disabled={configLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        {REALTIME_LANGUAGE_OPTIONS.map((l) => (
                          <SelectItem key={l.value} value={l.value}>
                            {l.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Realtime Temperature */}
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <label className="text-sm font-medium">Temperature</label>
                      <span className="text-sm text-muted-foreground">
                        {localConfig.GOOGLE_REALTIME_TEMPERATURE}
                      </span>
                    </div>
                    <Slider
                      value={[
                        parseFloat(localConfig.GOOGLE_REALTIME_TEMPERATURE),
                      ]}
                      onValueChange={(values) => {
                        updateLocalConfig({
                          GOOGLE_REALTIME_TEMPERATURE: values[0].toString(),
                        });
                      }}
                      min={0}
                      max={1}
                      step={0.1}
                      disabled={configLoading}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Normal Model */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">LLM Model</label>
                    <Select
                      value={localConfig.GOOGLE_LLM_MODEL}
                      onValueChange={(value) => {
                        updateLocalConfig({ GOOGLE_LLM_MODEL: value });
                      }}
                      disabled={configLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select model" />
                      </SelectTrigger>
                      <SelectContent className="max-h-64">
                        {MODEL_OPTIONS.map((m) => (
                          <SelectItem key={m.value} value={m.value}>
                            {m.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* TTS Voice */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">TTS Voice</label>
                    <Select
                      value={localConfig.GOOGLE_TTS_VOICE}
                      onValueChange={(value) => {
                        updateVoiceDetails(value);
                      }}
                      disabled={configLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select voice" />
                      </SelectTrigger>
                      <SelectContent className="max-h-64">
                        {INDIAN_LANGUAGE_VOICES.map((v) => (
                          <SelectItem key={v.value} value={v.value}>
                            {v.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <div>Gender: {localConfig.GOOGLE_TTS_GENDER}</div>
                      <div>Language: {localConfig.GOOGLE_TTS_LANG}</div>
                    </div>
                  </div>

                  {/* LLM Temperature */}
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <label className="text-sm font-medium">
                        LLM Temperature
                      </label>
                      <span className="text-sm text-muted-foreground">
                        {localConfig.GOOGLE_LLM_TEMPERATURE}
                      </span>
                    </div>
                    <Slider
                      value={[parseFloat(localConfig.GOOGLE_LLM_TEMPERATURE)]}
                      onValueChange={(values) => {
                        updateLocalConfig({
                          GOOGLE_LLM_TEMPERATURE: values[0].toString(),
                        });
                      }}
                      min={0}
                      max={1}
                      step={0.1}
                      disabled={configLoading}
                    />
                  </div>
                </div>
              )}

              {/* Greeting Message Display (Read-only) */}
              <div className="space-y-2 border-t pt-4">
                <label className="text-sm font-medium">
                  Assistant Greeting
                </label>
                <div className="p-3 bg-gray-50 rounded-md border text-sm text-gray-700 min-h-[100px]">
                  {getGreetingText()}
                </div>
                <p className="text-xs text-muted-foreground">
                  This greeting is taken from your Greeting node. Edit the
                  Greeting node to change this message.
                </p>
              </div>

              {configLoading && (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="ml-2 text-sm text-muted-foreground">
                    Loading configuration...
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
