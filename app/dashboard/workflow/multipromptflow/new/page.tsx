//app/dashboard/workflow/multipromptflow/new/page.tsx

"use client";

/**
 * Multi-Prompt Flow Builder (production-grade, new JSON schema)
 * ------------------------------------------------------------------
 * - Exactly one Greeting node (one outgoing to a Prompt).
 * - Prompt nodes: N transitions → each transition has one outgoing.
 * - Closing nodes: any incoming; no outgoing.
 * - Drag palette → expanded editors on canvas.
 * - Minimal design, colored MiniMap, snap-to-grid, top-right canvas toolbar.
 * - Autosave draft to localStorage; Save posts to API (createworkflow + updateenv).
 * - Layout persisted (nodes/edges) so reopening looks identical.
 * - Global prompt lives in workflowjson.globalPrompt (+ forwarded to /updateenv).
 * - Bigger connection handles; transition handles anchored per-row.
 * - Drag only from node header to avoid input/textarea drag conflicts.
 */

import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import ReactFlow, {
  Background,
  BackgroundVariant,
  Connection,
  Controls,
  Edge,
  Handle,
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
  Copy,
  Download,
  Loader2,
  MoreHorizontal,
  Plus,
  Save,
  Settings2,
  X,
} from "lucide-react";

// ============================================================================
// PLACEHOLDER ARRAYS — paste your real data
// ============================================================================

const INDIAN_LANGUAGE_VOICES = [
  // { value: "alloy", label: "Alloy" },
  // { value: "ash", label: "Ash" },
  // { value: "ballad", label: "Ballad" },
  // { value: "coral", label: "Coral" },
  // { value: "sage", label: "Sage" },
  // { value: "echo", label: "Echo" },
  // { value: "fable", label: "Fable" },
  // { value: "onyx", label: "Onyx" },
  // { value: "nova", label: "Nova" },
  // { value: "shimmer", label: "Shimmer" },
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

// Realtime Models (Google Gemini Realtime)
const REALTIME_MODEL_OPTIONS = [
  {
    value: "gemini-2.0-flash-live-001",
    label: "Gemini 2.0 Flash Live",
  },
  {
    value: "gemini-2.0-flash-exp",
    label: "Gemini 2.0 Flash Experimental",
  },
  {
    value: "gemini-2.5-flash-live-preview",
    label: "Gemini 2.5 Flash Live Preview",
  },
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
];

//Normal LLM models (Groq models)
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

// ============================================================================
// CONFIG / CONSTANTS
// ============================================================================

const LS_DRAFT_KEY = "bb:retell:new:draft";
const LS_SELECTED_TOOL_KEY = "bb:retell:new:selected-tool";

const pastel = {
  greeting: "bg-emerald-100 border-emerald-300",
  prompt: "bg-amber-100 border-amber-300",
  closing: "bg-rose-100 border-rose-300",
};

// const SNAP: [number, number] = [12, 12]; // Removed unused constant

// Large, easy-to-grab handles (all handles use this base)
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

// ============================================================================
// TYPES
// ============================================================================
type BaseNodeData = {
  displayName: string;
  prompt: string;
  voice: string;

  onChange: (id: string, patch: Partial<BaseNodeData>) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;

  setPromptRef: (id: string, ref: HTMLTextAreaElement | null) => void;
  insertVar: (id: string, variable: string) => void;

  // Global voice settings
  useGlobalVoice: boolean;
  globalVoice: string;
};

type GreetingNodeData = BaseNodeData & {};

type TransitionItem = { id: string; label: string };

type PromptNodeData = BaseNodeData & {
  transitions: TransitionItem[];
  addTransition: (id: string) => void;
  removeTransition: (id: string, tid: string) => void;
  renameTransition: (id: string, tid: string, name: string) => void;
};

type ClosingNodeData = BaseNodeData & {};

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

// ============================================================================
// HELPERS
// ============================================================================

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
const genId = () =>
  typeof crypto?.randomUUID === "function"
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

// ============================================================================
// SMALL UI PARTS
// ============================================================================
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
  // This thin bar is the drag handle (prevents input dragging issues)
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

// ============================================================================
// NODE RENDERERS
// ============================================================================

function GreetingNode({ id, data }: { id: string; data: GreetingNodeData }) {
  const updateNodeInternals = useUpdateNodeInternals();
  return (
    <div
      className={cn(
        "relative w-[440px] rounded-xl border p-3",
        pastel.greeting
      )}
    >
      <HeaderBar label="Greeting" />
      <NodeMenu
        onDuplicate={() => data.onDuplicate?.(id)}
        onDelete={() => data.onDelete?.(id)}
      />

      {/* Name row — add right padding so menu doesn’t overlap */}
      <div className="relative">
        <Input
          className="h-9 pr-10 bg-white"
          placeholder="Enter Node Name"
          value={data.displayName}
          onChange={(e) => data.onChange?.(id, { displayName: e.target.value })}
          onPointerDown={(e) => e.stopPropagation()}
        />
        {/* Outgoing handle centered to the name input */}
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

      {/* Prompt */}
      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs opacity-70">Prompt</span>
        <VariablesButton onPick={(v) => data.insertVar?.(id, v)} />
      </div>
      <Textarea
        ref={(el) => data.setPromptRef?.(id, el)}
        className="mt-1 min-h-[120px] bg-white resize-y"
        placeholder="Enter greeting message"
        value={data.prompt}
        onChange={(e) => data.onChange?.(id, { prompt: e.target.value })}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseUp={() => updateNodeInternals(id)}
      />

      {/* moved source handle into the name row for perfect centering */}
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

      {/* Name + left target handle aligned with the name field */}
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

      {/* Prompt */}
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

      {/* Transitions */}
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
              {/* Remove button on the left — away from handle */}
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

                {/* Per-row source handle anchored to the right middle of this row */}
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

      {/* Name + left target handle aligned with the name field */}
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

      {/* Prompt */}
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
    </div>
  );
}
// ============================================================================
// MAIN PAGE
// ============================================================================

export default function NewMultipromptFlowPage() {
  return (
    <ReactFlowProvider>
      <Suspense
        fallback={
          <div className="flex items-center justify-center h-screen">
            Loading...
          </div>
        }
      >
        <Builder />
      </Suspense>
    </ReactFlowProvider>
  );
}

function Builder() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const reactFlowWrapper = useRef<HTMLDivElement | null>(null);
  const [rf, setRf] = useState<ReactFlowInstance | null>(null);

  const [nodes, setNodes, onNodesChange] = useNodesState<FlowData>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [showJsonPopdown, setShowJsonPopdown] = useState(false);
  const [exportedJson, setExportedJson] = useState("");
  const [workflowName, setWorkflowName] = useState("untitled_workflow");
  const [selectedTool, setSelectedTool] = useState<
    "greeting" | "prompt" | "closing" | null
  >(null);

  // Settings drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState("");
  const [model, setModel] = useState("");
  const [temperature, setTemperature] = useState<number[]>([0.4]);
  const [maxTokens, setMaxTokens] = useState<number[]>([512]);
  const [globalVoice, setGlobalVoice] = useState("");
  const [useGlobalVoice, setUseGlobalVoice] = useState(false);

  // Local configuration state (changes stored locally until Save is clicked)
  const [localConfig, setLocalConfig] = useState({
    REALTIME: false,
    // Realtime settings
    GOOGLE_REALTIME_MODEL: "gemini-2.0-flash-live-001",
    GOOGLE_REALTIME_VOICE: "Puck",
    GOOGLE_REALTIME_TEMPERATURE: "0.8",
    GOOGLE_REALTIME_LANGUAGE: "en-IN",
    // Normal settings
    GOOGLE_TTS_GENDER: "female",
    GOOGLE_TTS_LANG: "hi-IN",
    GOOGLE_TTS_VOICE: "hi-IN-Chirp3-HD-Achernar",
    GOOGLE_LLM_MODEL: "gemini-2.0-flash-exp",
    GOOGLE_LLM_TEMPERATURE: "0.7",
    // Messages - These will not be populated from API on new workflow
    ASSISTANT_GREETING: "",
    ASSISTANT_INSTRUCTIONS: "",
  });

  // Server configuration state (from API)
  const [config, setConfig] = useState(localConfig);
  const [configLoading, setConfigLoading] = useState(false);

  // Textarea refs by node id
  const promptRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  // Get greeting node text for display
  const getGreetingText = useCallback(() => {
    const greetingNode = nodes.find((n) => isGreeting(n));
    return (greetingNode?.data as any)?.prompt || "No greeting message set";
  }, [nodes]);

  // Save local configuration changes (no API call)
  const updateLocalConfig = useCallback(
    (updates: Partial<typeof localConfig>) => {
      setLocalConfig((prev) => ({ ...prev, ...updates }));
    },
    []
  );

  // Auto-populate voice details based on selected voice
  const updateVoiceDetails = useCallback(
    (voiceValue: string) => {
      const selectedVoice = INDIAN_LANGUAGE_VOICES.find(
        (v) => v.value === voiceValue
      );
      if (selectedVoice) {
        const updates = {
          GOOGLE_TTS_VOICE: voiceValue,
          GOOGLE_TTS_GENDER: selectedVoice.gender.toLowerCase(),
          GOOGLE_TTS_LANG: selectedVoice.code,
        };
        updateLocalConfig(updates);
      }
    },
    [updateLocalConfig]
  );

  // Auto-save settings to localStorage
  useEffect(() => {
    const settings = {
      systemPrompt,
      model,
      temperature: temperature[0],
      maxTokens: maxTokens[0],
      globalVoice,
      useGlobalVoice,
    };
    localStorage.setItem("workflow_settings", JSON.stringify(settings));
  }, [
    systemPrompt,
    model,
    temperature,
    maxTokens,
    globalVoice,
    useGlobalVoice,
  ]);

  // Load settings from localStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem("workflow_settings");
    if (savedSettings) {
      try {
        const settings = JSON.parse(savedSettings);
        setSystemPrompt(settings.systemPrompt || "");
        setModel(settings.model || "");
        setTemperature([Number(settings.temperature) || 0.4]);
        setMaxTokens([Number(settings.maxTokens) || 512]);
        setGlobalVoice(settings.globalVoice || "");
        setUseGlobalVoice(settings.useGlobalVoice || false);
      } catch (e) {
        console.warn("Failed to load saved settings:", e);
      }
    }
  }, []);

  // Update all nodes when global voice settings change
  useEffect(() => {
    setNodes((nds) =>
      nds.map((node) => ({
        ...node,
        data: {
          ...node.data,
          useGlobalVoice,
          globalVoice,
          // If global voice is enabled, update the voice to global voice
          ...(useGlobalVoice && { voice: globalVoice }),
        },
      }))
    );
  }, [useGlobalVoice, globalVoice, setNodes]);

  // Load last palette selection + draft
  useEffect(() => {
    // Check if user wants to start fresh
    const isFresh = searchParams.get("fresh") === "true";

    if (isFresh) {
      // Clear localStorage and start fresh
      localStorage.removeItem(LS_DRAFT_KEY);
      localStorage.removeItem(LS_SELECTED_TOOL_KEY);
      localStorage.removeItem("workflow_settings");
      setTimeout(() => rf?.fitView?.({ padding: 0.2, minZoom: 0.25 }), 0);
      return;
    }

    const last = localStorage.getItem(LS_SELECTED_TOOL_KEY);
    if (last === "greeting" || last === "prompt" || last === "closing")
      setSelectedTool(last as any);

    const draft = localStorage.getItem(LS_DRAFT_KEY);
    if (!draft) {
      setTimeout(() => rf?.fitView?.({ padding: 0.2, minZoom: 0.25 }), 0);
      // Load configuration on first mount
      loadConfiguration();
      return;
    }
    try {
      const parsed = JSON.parse(draft);
      if (parsed?.nodes) setNodes(parsed.nodes);
      if (parsed?.edges) setEdges(parsed.edges);
      if (parsed?.settings) {
        setWorkflowName(parsed.settings.workflowName ?? "untitled_workflow");
        setSystemPrompt(parsed.settings.systemPrompt ?? "");
        setModel(
          parsed.settings.model ?? MODEL_OPTIONS[0]?.value ?? "gemma2-9b-it"
        );
        setTemperature(parsed.settings.temperature ?? "0.4");
        setMaxTokens(parsed.settings.maxTokens ?? "512");
      }
      setTimeout(() => rf?.fitView?.({ padding: 0.2, minZoom: 0.25 }), 0);
      // Load configuration after loading draft
      loadConfiguration();
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rf, searchParams]);

  // Autosave draft (debounced)
  const debouncedAutosave = useDebouncedCallback(() => {
    const draft = JSON.stringify({
      nodes,
      edges,
      settings: { workflowName, systemPrompt, model, temperature, maxTokens },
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
    debouncedAutosave,
  ]);

  // Node data helpers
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
      setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
      setNodes((nds) => nds.filter((n) => n.id !== id));
    },
    [setEdges, setNodes]
  );

  const duplicateNode = useCallback(
    (id: string) => {
      let created: FlowNode | null = null;
      setNodes((nds: FlowNode[]) => {
        const original = nds.find((n) => n.id === id);
        if (!original) return nds;
        const newId = `${original.type}_${Date.now()}`;
        const widthOffset = isGreeting(original) ? 440 : 560;
        const dup: FlowNode = {
          ...original,
          id: newId,
          position: {
            x: original.position.x + widthOffset + 40,
            y: original.position.y,
          },
          selected: false,
          dragging: false,
          data: {
            ...(original.data as any),
            displayName: `${
              (original.data as any).displayName ?? original.id
            } Copy`,
          },
        };
        created = dup;
        return nds.concat(dup);
      });
      if (created && rf) {
        const w = isGreeting(created) ? 440 : 560;
        const centerX = (created as FlowNode).position.x + w / 2;
        const centerY = (created as FlowNode).position.y + 150;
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

  // Inject shared handlers into node.data
  useEffect(() => {
    setNodes((nds) =>
      nds.map((n) => ({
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
  }, [
    onChangeNodeData,
    removeNode,
    duplicateNode,
    setPromptRef,
    insertVar,
    addTransition,
    removeTransition,
    renameTransition,
    setNodes,
  ]);

  // DnD from palette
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

      if (type === "greeting" && nodes.some((n) => isGreeting(n))) {
        toast({
          title: "Only one Greeting node is allowed.",
          variant: "destructive",
        });
        return;
      }

      const bounds = reactFlowWrapper.current?.getBoundingClientRect();
      const position = rf.project({
        x: evt.clientX - (bounds?.left ?? 0),
        y: evt.clientY - (bounds?.top ?? 0),
      });

      const existing = new Set(
        nodes.map((n) =>
          toApiId(((n.data as any).displayName || n.id) as string)
        )
      );
      const base =
        type === "greeting"
          ? "greeting_node"
          : type === "prompt"
          ? "prompt"
          : "closing";
      const api = uniqueify(existing, base);
      const displayName = api.replace(/_/g, " ");

      const common = {
        displayName,
        prompt: "",
        voice: useGlobalVoice
          ? globalVoice
          : INDIAN_LANGUAGE_VOICES[0]?.value ?? "",
        onChange: onChangeNodeData,
        onDelete: removeNode,
        onDuplicate: duplicateNode,
        setPromptRef,
        insertVar,
        useGlobalVoice,
        globalVoice,
      } as BaseNodeData;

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
      } else if (type === "greeting") {
        const node: FlowNode = {
          id,
          type: "greeting",
          position,
          data: { ...common } as GreetingNodeData,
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
      nodes,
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

  // Connection rules
  const isValidConnection = useCallback(
    (c: Connection) => {
      const s = nodes.find((n) => n.id === c.source);
      const t = nodes.find((n) => n.id === c.target);
      if (!s || !t || !c.source || !c.target) return false;

      if (isClosing(s)) return false;

      if (isGreeting(s)) {
        if (!isPrompt(t)) return false;
        const already = edges.some((e) => e.source === c.source);
        return !already;
      }

      if (isPrompt(s)) {
        if (!c.sourceHandle?.startsWith("t-")) return false;
        if (!(isPrompt(t) || isClosing(t))) return false;
        const exists = edges.some(
          (e) => e.source === c.source && e.sourceHandle === c.sourceHandle
        );
        return !exists;
      }
      return false;
    },
    [nodes, edges]
  );

  const onConnect: OnConnect = useCallback(
    (params) => {
      if (!isValidConnection(params)) return;
      setEdges((eds) => addEdge(params, eds));
    },
    [isValidConnection, setEdges]
  );

  // Node renderers
  const nodeTypes: NodeTypes = useMemo(
    () => ({
      greeting: (p) => <GreetingNode {...(p as any)} />,
      prompt: (p) => <PromptNode {...(p as any)} />,
      closing: (p) => <ClosingNode {...(p as any)} />,
    }),
    []
  );

  // Consistent edges
  const defaultEdgeOptions = useMemo(
    () => ({
      type: "smoothstep" as const,
      style: { strokeWidth: 3.5 },
      animated: true,
    }),
    []
  );

  // --------------------------- NEW SCHEMA BUILDERS ---------------------------

  function getGreetingPromptText(nodesArr: FlowNode[]): string {
    const g = nodesArr.find((n) => isGreeting(n));
    return (g?.data as any)?.prompt || "";
  }

  // Build lightweight layout (no prompts/voices inside layout, just geometry + mapping)
  function buildLayout(idMap: Map<string, string>) {
    return {
      nodes: nodes.map((n) => ({
        id: idMap.get(n.id) || n.id, // use API id when available to keep things consistent
        type: n.type,
        position: n.position,
        displayName: (n.data as any)?.displayName || n.id,
      })),
      edges: edges.map((e) => ({
        source: idMap.get(e.source) || e.source,
        target: idMap.get(e.target) || e.target,
        sourceHandle: e.sourceHandle,
        targetHandle: e.targetHandle,
        type: e.type || "smoothstep",
        animated: !!e.animated,
      })),
    };
  }

  function buildPayloadV2() {
    const greeting = nodes.find((n) => isGreeting(n));
    if (!greeting)
      throw new Error("Add a Greeting node and connect it to a Prompt.");

    const out = edges.find((e) => e.source === greeting.id);
    if (!out) throw new Error("Greeting must connect to a Prompt.");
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
      conversation_id: `conversation_${Date.now()}`,
      globalPrompt: systemPrompt || "You are a helpful assistant",
      start_node: idMap.get(startNode.id)!, // determined by Greeting → Prompt
      nodes: nodeObjs,
    };
  }

  // ---------------------------- EXPORT + SAVE --------------------------------

  const onExport = useCallback(() => {
    try {
      const payload = buildPayloadV2();
      const jsonString = JSON.stringify(payload, null, 2);
      setExportedJson(jsonString);
      setShowJsonPopdown(true);
    } catch (err: any) {
      toast({
        title: "Export failed",
        description: err?.message ?? String(err),
        variant: "destructive",
      });
    }
  }, [workflowName, toast, nodes, edges, systemPrompt]);

  const copyJsonToClipboard = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(exportedJson);
      toast({ title: "JSON copied to clipboard" });
    } catch (err) {
      toast({
        title: "Copy failed",
        description: "Could not copy to clipboard",
        variant: "destructive",
      });
    }
  }, [exportedJson, toast]);

  // Clear localStorage and start fresh
  const onNewWorkflow = useCallback(() => {
    // Clear localStorage
    localStorage.removeItem(LS_DRAFT_KEY);
    localStorage.removeItem(LS_SELECTED_TOOL_KEY);
    localStorage.removeItem("workflow_settings");

    // Reset all state to defaults
    setNodes([]);
    setEdges([]);
    setWorkflowName("untitled_workflow");
    setSystemPrompt("");
    setModel(MODEL_OPTIONS[0]?.value ?? "gemma2-9b-it");
    setTemperature([0.4]);
    setMaxTokens([512]);
    setGlobalVoice("");
    setUseGlobalVoice(false);
    setSelectedTool("greeting");

    // Reset configuration to defaults
    const defaultConfig = {
      REALTIME: false,
      GOOGLE_REALTIME_MODEL: "gemini-2.0-flash-live-001",
      GOOGLE_REALTIME_VOICE: "Puck",
      GOOGLE_REALTIME_TEMPERATURE: "0.8",
      GOOGLE_REALTIME_LANGUAGE: "en-IN",
      GOOGLE_TTS_GENDER: "female",
      GOOGLE_TTS_LANG: "hi-IN",
      GOOGLE_TTS_VOICE: "hi-IN-Chirp3-HD-Achernar",
      GOOGLE_LLM_MODEL: "gemini-2.0-flash-exp",
      GOOGLE_LLM_TEMPERATURE: "0.7",
      ASSISTANT_GREETING: "",
      ASSISTANT_INSTRUCTIONS: "",
    };
    setLocalConfig(defaultConfig);
    setConfig(defaultConfig);

    // Fit view after clearing
    setTimeout(() => rf?.fitView?.({ padding: 0.2, minZoom: 0.25 }), 0);

    toast({
      title: "New workflow started",
      description: "All data has been cleared.",
    });

    // Update URL to remove any parameters and add fresh=true
    router.replace("/dashboard/workflow/multipromptflow/new?fresh=true");
  }, [setNodes, setEdges, rf, toast, router]);

  // JWT encoding utility (simple base64 encoding - use proper JWT library in production)
  const encodeJWT = (payload: any): string => {
    try {
      return btoa(JSON.stringify(payload));
    } catch (error) {
      console.error("JWT encoding failed:", error);
      return "";
    }
  };

  // Load configuration from API - only load default dropdown values
  const loadConfiguration = async () => {
    try {
      setConfigLoading(true);
      const auth = getAuthHeaders?.() ?? {};
      const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/config`, {
        method: "GET",
        headers: {
          ...auth,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          // Configuration not found, use defaults
          console.warn("Configuration not found, using defaults");
          return;
        }
        throw new Error(`Failed to load configuration: ${response.status}`);
      }

      const result = await response.json();
      if (result.success && result.data) {
        // Remove ASSISTANT_INSTRUCTIONS and ASSISTANT_GREETING from the loaded config
        const {
          ASSISTANT_INSTRUCTIONS,
          ASSISTANT_GREETING,
          ...configWithoutMessages
        } = result.data;

        // Only update the local and server config with dropdown/setting values
        const filteredConfig = {
          ...localConfig, // Start with defaults
          ...configWithoutMessages, // Override with server values (excluding messages)
        };

        setConfig(filteredConfig);
        setLocalConfig(filteredConfig);
      }
    } catch (error: any) {
      console.error("Failed to load configuration:", error);
      // Don't show error toast for new workflows, just use defaults
      if (!searchParams.get("fresh")) {
        toast({
          title: "Failed to load configuration",
          description: "Using default settings. " + error.message,
          variant: "destructive",
        });
      }
    } finally {
      setConfigLoading(false);
    }
  };

  async function saveToBackend() {
    try {
      const workflowPayload = buildPayloadV2();
      const auth = getAuthHeaders?.() ?? {};
      const headers = {
        ...auth,
        "Content-Type": "application/json",
        Accept: "*/*",
      };

      // Encode the entire workflow JSON with JWT
      const encodedWorkflow = encodeJWT(workflowPayload);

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
      const encodedLayout = encodeJWT(layoutPayload);

      // Get greeting text from greeting node to use as ASSISTANT_GREETING
      const greetingText = getGreetingText();

      // Prepare metadata object with all configuration and workflow data
      const metadata = {
        ...localConfig, // Use local config instead of server config
        NAME: workflowName, // Add workflow name
        TYPE: "MULTIPROMPT", // Add workflow type
        ASSISTANT_INSTRUCTIONS: encodedWorkflow,
        ASSISTANT_GREETING: greetingText, // Use greeting node's prompt
        LAYOUT: encodedLayout, // Add layout encoding
      };

      // Prepare final payload with metadata wrapper
      const payload = {
        metadata: metadata,
      };

      // Console log the payload being sent to workflows route
      console.log("💾 Saving workflow to /workflows endpoint:");
      console.log("📦 Full Payload:", JSON.stringify(payload, null, 2));
      console.log(
        "🏗️ Workflow Payload (before encoding):",
        JSON.stringify(workflowPayload, null, 2)
      );
      console.log("🔐 Encoded Workflow:", encodedWorkflow);
      console.log(
        "🎨 Layout Payload (before encoding):",
        JSON.stringify(layoutPayload, null, 2)
      );
      console.log("🔐 Encoded Layout:", encodedLayout);

      // Save workflow to /workflows endpoint
      const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/workflows`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Workflow save failed (${response.status}): ${errorText}`
        );
      }

      const result = await response.json();
      if (!result.id) {
        throw new Error(
          "Workflow save was not successful: " +
            (result.message || "No ID returned")
        );
      }

      // Update server config state with the metadata
      setConfig(metadata);

      // Return the workflow ID from the API response
      return result.id;
    } catch (error: any) {
      console.error("Save to backend failed:", error);
      throw error;
    }
  }

  const onSave = useCallback(async () => {
    try {
      setIsLoading(true);

      // Validation checks
      const greetingNodes = nodes.filter((n) => isGreeting(n));
      if (greetingNodes.length === 0) {
        throw new Error("Please add a Greeting node to your workflow.");
      }

      if (greetingNodes.length > 1) {
        throw new Error("Only one Greeting node is allowed per workflow.");
      }

      const greetingNode = greetingNodes[0];
      const greetingPrompt = (greetingNode.data as any)?.prompt?.trim();
      if (!greetingPrompt) {
        throw new Error("Please add a message to your Greeting node.");
      }

      // Check if greeting node is connected to a prompt
      const greetingConnections = edges.filter(
        (e) => e.source === greetingNode.id
      );
      if (greetingConnections.length === 0) {
        throw new Error("Please connect your Greeting node to a Prompt node.");
      }

      // Check if workflow has at least one prompt node
      const promptNodes = nodes.filter((n) => isPrompt(n));
      if (promptNodes.length === 0) {
        throw new Error(
          "Please add at least one Prompt node to your workflow."
        );
      }

      if (!workflowName.trim()) {
        throw new Error("Please provide a workflow name.");
      }

      const id = await saveToBackend();
      toast({
        title: "Workflow saved successfully",
        description: `"${workflowName}" has been saved.`,
      });
      localStorage.removeItem(LS_DRAFT_KEY);
      router.push(`/dashboard/workflow/multipromptflow/${id}`);
    } catch (err: any) {
      console.error("Save error:", err);
      toast({
        title: "Save failed",
        description:
          err?.message ?? "An unexpected error occurred while saving.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [router, toast, nodes, edges, workflowName, saveToBackend]);

  // Fit view on mount / after nodes change
  useEffect(() => {
    if (!rf) return;
    const t = window.setTimeout(
      () => rf.fitView?.({ padding: 0.2, minZoom: 0.25 }),
      50
    );
    return () => window.clearTimeout(t);
  }, [rf, nodes.length]);

  // --------------------------------- UI -------------------------------------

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
          {/* Top-right canvas toolbar */}
          <div className="pointer-events-none absolute right-4 top-4 z-[40] flex gap-2">
            <Popover open={showJsonPopdown} onOpenChange={setShowJsonPopdown}>
              <PopoverTrigger asChild>
                <Button
                  variant="secondary"
                  size="sm"
                  className="pointer-events-auto bg-accent text-accent-foreground hover:bg-accent/90"
                  onClick={onExport}
                >
                  Export
                  <Download className="ml-2 h-4 w-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-[600px] max-h-[500px] p-0"
                align="end"
              >
                <div className="flex items-center justify-between p-4 border-b">
                  <h3 className="text-lg font-semibold">Workflow JSON</h3>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={copyJsonToClipboard}
                    className="flex items-center gap-2"
                  >
                    <Copy className="h-4 w-4" />
                    Copy
                  </Button>
                </div>
                <div className="p-4">
                  <pre className="text-xs bg-muted p-4 rounded-md overflow-auto max-h-[400px] whitespace-pre-wrap">
                    {exportedJson}
                  </pre>
                </div>
              </PopoverContent>
            </Popover>
            <Button
              variant="outline"
              size="sm"
              className="pointer-events-auto"
              onClick={onNewWorkflow}
            >
              New
              <Plus className="ml-2 h-4 w-4" />
            </Button>
            <Button
              size="sm"
              className="pointer-events-auto"
              onClick={onSave}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  Saving <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                </>
              ) : (
                <>
                  Save
                  <Save className="ml-2 h-4 w-4" />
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
            {...({ dragHandle: ".rf-drag-handle" } as any)}
            defaultEdgeOptions={defaultEdgeOptions}
            connectionLineType={"smoothstep"}
            connectionLineStyle={{ strokeWidth: 3.5, stroke: "#64748b" }}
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
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={24}
              size={1.5}
              color="#cbd5e1"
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
