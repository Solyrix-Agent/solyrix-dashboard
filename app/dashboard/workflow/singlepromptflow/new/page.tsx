//app/dashboard/prompt/page.tsx

"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { getAuthHeaders } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Info, Loader2, Save, Settings2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";

// Model Options
const GOOGLE_REALTIME_MODEL_OPTIONS = [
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

const GOOGLE_LLM_MODEL_OPTIONS = [
  {
    value: "gemini-2.0-flash-exp",
    label: "Gemini 2.0 Flash Experimental",
  },
  {
    value: "gemini-1.5-pro",
    label: "Gemini 1.5 Pro",
  },
  {
    value: "gemini-1.5-flash",
    label: "Gemini 1.5 Flash",
  },
  {
    value: "gemini-pro",
    label: "Gemini Pro",
  },
];

// Voice Options with gender and language information
const GOOGLE_REALTIME_VOICE_OPTIONS = [
  { value: "Puck", label: "Puck", gender: "male", lang: "en-US" },
  { value: "Charon", label: "Charon", gender: "male", lang: "en-US" },
  { value: "Kore", label: "Kore", gender: "female", lang: "en-US" },
  { value: "Fenrir", label: "Fenrir", gender: "male", lang: "en-US" },
  { value: "Aoede", label: "Aoede", gender: "female", lang: "en-US" },
  { value: "Orus", label: "Orus", gender: "male", lang: "en-US" },
];

const GOOGLE_TTS_VOICE_OPTIONS = [
  // English (India) voices
  {
    value: "en-IN-Neural2-A",
    label: "English (India) - Female - Premium",
    gender: "female",
    lang: "en-IN",
  },
  {
    value: "en-IN-Neural2-B",
    label: "English (India) - Male - Premium",
    gender: "male",
    lang: "en-IN",
  },
  {
    value: "en-IN-Neural2-C",
    label: "English (India) - Male - Premium",
    gender: "male",
    lang: "en-IN",
  },
  {
    value: "en-IN-Neural2-D",
    label: "English (India) - Female - Premium",
    gender: "female",
    lang: "en-IN",
  },
  // Hindi (India) voices
  {
    value: "hi-IN-Chirp3-HD-Achernar",
    label: "Hindi (India) - Female - Premium",
    gender: "female",
    lang: "hi-IN",
  },
  {
    value: "hi-IN-Chirp3-HD-Achird",
    label: "Hindi (India) - Male - Premium",
    gender: "male",
    lang: "hi-IN",
  },
  {
    value: "hi-IN-Neural2-A",
    label: "Hindi (India) - Female - Premium",
    gender: "female",
    lang: "hi-IN",
  },
  {
    value: "hi-IN-Neural2-B",
    label: "Hindi (India) - Male - Premium",
    gender: "male",
    lang: "hi-IN",
  },
];

const GOOGLE_REALTIME_LANGUAGE_OPTIONS = [
  { value: "en-US", label: "English (US)" },
  { value: "en-IN", label: "English (India)" },
  { value: "hi-IN", label: "Hindi (India)" },
  { value: "es-ES", label: "Spanish (Spain)" },
  { value: "fr-FR", label: "French (France)" },
  { value: "de-DE", label: "German (Germany)" },
  { value: "ja-JP", label: "Japanese (Japan)" },
  { value: "ko-KR", label: "Korean (South Korea)" },
];

const INFO = {
  REALTIME:
    "Enable real-time conversation mode for instant voice interactions.",
  GOOGLE_REALTIME_MODEL: "Choose the Google model for real-time conversations.",
  GOOGLE_REALTIME_VOICE: "Voice for real-time mode interactions.",
  GOOGLE_REALTIME_TEMPERATURE:
    "Controls creativity in real-time responses. 0 = deterministic, 1 = very creative.",
  GOOGLE_REALTIME_LANGUAGE:
    "Language for real-time speech recognition and responses.",
  GOOGLE_LLM_MODEL: "Choose the Google model for standard text generation.",
  GOOGLE_LLM_TEMPERATURE:
    "Controls creativity in text responses. 0 = deterministic, 1 = very creative.",
  GOOGLE_TTS_VOICE: "Voice for text-to-speech conversion.",
  ASSISTANT_GREETING: "Welcome message shown to users when interaction starts.",
  ASSISTANT_INSTRUCTIONS:
    "Instructions to guide the AI agent's behavior and responses.",
};

type ConfigData = {
  NAME: string; // Add workflow name
  REALTIME: boolean;
  GOOGLE_REALTIME_MODEL: string;
  GOOGLE_REALTIME_VOICE: string;
  GOOGLE_REALTIME_TEMPERATURE: string;
  GOOGLE_REALTIME_LANGUAGE: string;
  GOOGLE_TTS_GENDER: string;
  GOOGLE_TTS_LANG: string;
  GOOGLE_TTS_VOICE: string;
  GOOGLE_LLM_MODEL: string;
  GOOGLE_LLM_TEMPERATURE: string;
  ASSISTANT_GREETING: string;
  ASSISTANT_INSTRUCTIONS: string;
};

// JWT encode/decode functions
const encodeJWT = (text: string): string => {
  try {
    if (!text) return "";
    return btoa(unescape(encodeURIComponent(text)));
  } catch (error) {
    console.error("Error encoding JWT:", error);
    return text;
  }
};

const decodeJWT = (encodedText: string): string => {
  try {
    if (!encodedText) return "";

    // Check if it's already a valid JWT token (has 3 parts separated by dots)
    if (encodedText.includes(".")) {
      // This might be an actual JWT token, try to decode the payload
      const parts = encodedText.split(".");
      if (parts.length === 3) {
        // Decode the payload (second part of JWT)
        const payload = parts[1];
        // Add padding if needed for base64 decoding
        const paddedPayload =
          payload + "=".repeat((4 - (payload.length % 4)) % 4);
        const decoded = atob(paddedPayload);
        const parsed = JSON.parse(decoded);
        // Return the instruction text if it exists in the payload
        return parsed.instruction || parsed.text || parsed.data || decoded;
      }
    }

    // If it's not a JWT, try regular base64 decode
    // Add padding if needed
    const padded = encodedText + "=".repeat((4 - (encodedText.length % 4)) % 4);
    return decodeURIComponent(escape(atob(padded)));
  } catch (error) {
    console.error("Error decoding JWT:", error);
    // Return the original text if decoding fails
    return encodedText;
  }
};

export default function PromptManagement() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const { control, handleSubmit, setValue, watch, reset, formState } =
    useForm<ConfigData>({
      defaultValues: {
        NAME: "untitled_single_prompt", // Add workflow name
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
      },
    });

  const watchedTTSVoice = watch("GOOGLE_TTS_VOICE");
  const watchedRealtime = watch("REALTIME");

  // Auto-populate TTS gender and language when voice changes
  useEffect(() => {
    const selectedVoice = GOOGLE_TTS_VOICE_OPTIONS.find(
      (voice) => voice.value === watchedTTSVoice
    );
    if (selectedVoice) {
      setValue("GOOGLE_TTS_GENDER", selectedVoice.gender);
      setValue("GOOGLE_TTS_LANG", selectedVoice.lang);
    }
  }, [watchedTTSVoice, setValue]);

  // Load initial config
  useEffect(() => {
    setIsLoading(true);
    fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/config`, {
      headers: getAuthHeaders(),
    })
      .then((r) => r.json())
      .then((response) => {
        if (response.success && response.data) {
          const data = response.data;
          console.log("Raw API response data:", data);

          // Decode the JWT-encoded instructions
          if (data.ASSISTANT_INSTRUCTIONS) {
            try {
              const decoded = decodeJWT(data.ASSISTANT_INSTRUCTIONS);
              console.log("Decoded ASSISTANT_INSTRUCTIONS:", decoded);
              data.ASSISTANT_INSTRUCTIONS = decoded;
            } catch (error) {
              console.error("Failed to decode ASSISTANT_INSTRUCTIONS:", error);
              // Keep original value if decoding fails
            }
          }

          console.log("Final data to be set:", data);
          reset(data);
        } else {
          console.error("API response error:", response);
          toast({
            title: "Error",
            description: "Invalid response from server.",
            variant: "destructive",
          });
        }
      })
      .catch((error) => {
        console.error("Load error:", error);
        toast({
          title: "Error",
          description: "Failed to fetch system configuration.",
          variant: "destructive",
        });
      })
      .finally(() => setIsLoading(false));
  }, [reset, toast]);

  // Save handler
  const onSubmit = async (values: ConfigData) => {
    setIsSaving(true);
    try {
      // Extract name and remove it from config data
      const { NAME: workflowName, ...configData } = values;

      // Encode the instructions before sending
      const encodedInstructions = configData.ASSISTANT_INSTRUCTIONS
        ? encodeJWT(configData.ASSISTANT_INSTRUCTIONS)
        : "";

      // Build the workflow payload with only specific fields in metadata
      const payload = {
        name: workflowName || "untitled_single_prompt",
        metadata: {
          NAME: workflowName || "untitled_single_prompt",
          TYPE: "SINGLEPROMPT",
          GOOGLE_REALTIME_MODEL: configData.GOOGLE_REALTIME_MODEL,
          GOOGLE_REALTIME_VOICE: configData.GOOGLE_REALTIME_VOICE,
          GOOGLE_REALTIME_TEMPERATURE: configData.GOOGLE_REALTIME_TEMPERATURE,
          GOOGLE_REALTIME_LANGUAGE: configData.GOOGLE_REALTIME_LANGUAGE,
          GOOGLE_TTS_GENDER: configData.GOOGLE_TTS_GENDER,
          GOOGLE_TTS_LANG: configData.GOOGLE_TTS_LANG,
          GOOGLE_TTS_VOICE: configData.GOOGLE_TTS_VOICE,
          GOOGLE_LLM_MODEL: configData.GOOGLE_LLM_MODEL,
          GOOGLE_LLM_TEMPERATURE: configData.GOOGLE_LLM_TEMPERATURE,
          ASSISTANT_GREETING: configData.ASSISTANT_GREETING,
          ASSISTANT_INSTRUCTIONS: encodedInstructions,
          REALTIME: configData.REALTIME,
        },
      };

      console.log("Saving workflow payload:", payload);

      const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/workflows`, {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Save failed");
      }

      if (!data.id) {
        throw new Error(
          "Workflow save was not successful: " +
            (data.message || "No ID returned")
        );
      }

      toast({
        title: "Saved!",
        description:
          data.message || "Single prompt workflow created successfully.",
      });

      // Redirect to the created workflow
      router.push(`/dashboard/workflow/singlepromptflow/${data.id}`);
    } catch (error) {
      console.error("Save error:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Could not save workflow.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <TooltipProvider>
      <div className="flex flex-col h-full min-h-[80vh] w-full px-2 sm:px-4 py-6 space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-2 sm:mb-4 w-full">
          <div className="flex items-center gap-3">
            <Settings2 className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight text-primary">
              Single Prompt Agent
            </h1>
          </div>
          <Button
            type="submit"
            onClick={handleSubmit(onSubmit)}
            disabled={isLoading || isSaving || !formState.isDirty}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-6 py-2 rounded-lg shadow-sm"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>

        {isLoading ? (
          <div className="w-full py-32 flex justify-center text-lg animate-pulse text-foreground">
            <Loader2 className="w-8 h-8 mr-3 animate-spin" />
            Loading configuration…
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 w-full">
            {/* LEFT PANEL */}
            <div className="flex flex-col gap-8">
              {/* Workflow Name Configuration */}
              <Card className="border border-primary/20 shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 text-xl">
                    Workflow Information
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <span>
                          Set the name for your single prompt workflow
                        </span>
                      </TooltipContent>
                    </Tooltip>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        Workflow Name
                      </span>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <span>Give your workflow a descriptive name</span>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <Controller
                      name="NAME"
                      control={control}
                      render={({ field }) => (
                        <Input
                          {...field}
                          placeholder="Enter workflow name"
                          className="w-full"
                        />
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Real-time Configuration */}
              <Card className="border border-primary/20 shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 text-xl">
                    Real-time Configuration
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <span>
                          Configure real-time voice conversation settings
                        </span>
                      </TooltipContent>
                    </Tooltip>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Realtime Toggle */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        Enable Real-time
                      </span>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <span>{INFO.REALTIME}</span>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <Controller
                      name="REALTIME"
                      control={control}
                      render={({ field }) => (
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      )}
                    />
                  </div>

                  {watchedRealtime && (
                    <>
                      {/* Realtime Model */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">
                            Realtime Model
                          </span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <span>{INFO.GOOGLE_REALTIME_MODEL}</span>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <Controller
                          name="GOOGLE_REALTIME_MODEL"
                          control={control}
                          render={({ field }) => (
                            <Select
                              value={field.value}
                              onValueChange={field.onChange}
                            >
                              <SelectTrigger className="w-full bg-background">
                                <SelectValue placeholder="Select Realtime Model" />
                              </SelectTrigger>
                              <SelectContent>
                                {GOOGLE_REALTIME_MODEL_OPTIONS.map((opt) => (
                                  <SelectItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>

                      {/* Realtime Voice */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">
                            Realtime Voice
                          </span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <span>{INFO.GOOGLE_REALTIME_VOICE}</span>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <Controller
                          name="GOOGLE_REALTIME_VOICE"
                          control={control}
                          render={({ field }) => (
                            <Select
                              value={field.value}
                              onValueChange={field.onChange}
                            >
                              <SelectTrigger className="w-full bg-background">
                                <SelectValue placeholder="Select Realtime Voice" />
                              </SelectTrigger>
                              <SelectContent>
                                {GOOGLE_REALTIME_VOICE_OPTIONS.map((opt) => (
                                  <SelectItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>

                      {/* Realtime Language */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">
                            Realtime Language
                          </span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <span>{INFO.GOOGLE_REALTIME_LANGUAGE}</span>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <Controller
                          name="GOOGLE_REALTIME_LANGUAGE"
                          control={control}
                          render={({ field }) => (
                            <Select
                              value={field.value}
                              onValueChange={field.onChange}
                            >
                              <SelectTrigger className="w-full bg-background">
                                <SelectValue placeholder="Select Language" />
                              </SelectTrigger>
                              <SelectContent>
                                {GOOGLE_REALTIME_LANGUAGE_OPTIONS.map((opt) => (
                                  <SelectItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>

                      {/* Realtime Temperature */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">
                            Realtime Temperature:{" "}
                            {watch("GOOGLE_REALTIME_TEMPERATURE")}
                          </span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <span>{INFO.GOOGLE_REALTIME_TEMPERATURE}</span>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <div className="flex items-center gap-3">
                          <Controller
                            name="GOOGLE_REALTIME_TEMPERATURE"
                            control={control}
                            render={({ field }) => (
                              <>
                                <Slider
                                  min={0.0}
                                  max={1.0}
                                  step={0.1}
                                  value={[Number(field.value) || 0.0]}
                                  onValueChange={(val) =>
                                    field.onChange(val[0].toFixed(1))
                                  }
                                  className="flex-1"
                                />
                                <Input
                                  type="number"
                                  min={0}
                                  max={1}
                                  step={0.1}
                                  className="w-20 bg-background"
                                  value={field.value}
                                  onChange={(e) =>
                                    field.onChange(e.target.value)
                                  }
                                />
                              </>
                            )}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* LLM Configuration */}
              {!watchedRealtime && (
                <Card className="border border-primary/20 shadow-sm">
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-xl">
                      LLM Configuration
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <span>
                            Configure the language model for text generation
                          </span>
                        </TooltipContent>
                      </Tooltip>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* LLM Model */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">
                          LLM Model
                        </span>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <span>{INFO.GOOGLE_LLM_MODEL}</span>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <Controller
                        name="GOOGLE_LLM_MODEL"
                        control={control}
                        render={({ field }) => (
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger className="w-full bg-background">
                              <SelectValue placeholder="Select LLM Model" />
                            </SelectTrigger>
                            <SelectContent>
                              {GOOGLE_LLM_MODEL_OPTIONS.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>

                    {/* LLM Temperature */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">
                          LLM Temperature: {watch("GOOGLE_LLM_TEMPERATURE")}
                        </span>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <span>{INFO.GOOGLE_LLM_TEMPERATURE}</span>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <div className="flex items-center gap-3">
                        <Controller
                          name="GOOGLE_LLM_TEMPERATURE"
                          control={control}
                          render={({ field }) => (
                            <>
                              <Slider
                                min={0.0}
                                max={1.0}
                                step={0.1}
                                value={[Number(field.value) || 0.0]}
                                onValueChange={(val) =>
                                  field.onChange(val[0].toFixed(1))
                                }
                                className="flex-1"
                              />
                              <Input
                                type="number"
                                min={0}
                                max={1}
                                step={0.1}
                                className="w-20 bg-background"
                                value={field.value}
                                onChange={(e) => field.onChange(e.target.value)}
                              />
                            </>
                          )}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Text-to-Speech Configuration */}
              {!watchedRealtime && (
                <Card className="border border-primary/20 shadow-sm">
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-xl">
                      Text-to-Speech
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <span>Configure voice synthesis settings</span>
                        </TooltipContent>
                      </Tooltip>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* TTS Voice */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">
                          Voice
                        </span>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <span>{INFO.GOOGLE_TTS_VOICE}</span>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <Controller
                        name="GOOGLE_TTS_VOICE"
                        control={control}
                        render={({ field }) => (
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger className="w-full bg-background">
                              <SelectValue placeholder="Select Voice" />
                            </SelectTrigger>
                            <SelectContent className="max-h-64">
                              {GOOGLE_TTS_VOICE_OPTIONS.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>

                    {/* Auto-populated fields (read-only display) */}
                    <div className="grid grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg">
                      <div className="space-y-1">
                        <span className="text-sm font-medium text-muted-foreground">
                          Gender
                        </span>
                        <div className="text-sm text-foreground capitalize">
                          {watch("GOOGLE_TTS_GENDER")}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <span className="text-sm font-medium text-muted-foreground">
                          Language
                        </span>
                        <div className="text-sm text-foreground">
                          {watch("GOOGLE_TTS_LANG")}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* RIGHT PANEL */}
            <div className="flex flex-col gap-8">
              {/* Assistant Instructions */}
              <Card className="border border-primary/20 shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 text-xl">
                    Assistant Instructions
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <span>{INFO.ASSISTANT_INSTRUCTIONS}</span>
                      </TooltipContent>
                    </Tooltip>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Controller
                    name="ASSISTANT_INSTRUCTIONS"
                    control={control}
                    render={({ field }) => (
                      <Textarea
                        {...field}
                        placeholder="Enter detailed instructions for the AI agent's behavior..."
                        className="min-h-[300px] bg-background resize-none"
                      />
                    )}
                  />
                </CardContent>
              </Card>

              {/* Assistant Greeting */}
              <Card className="border border-primary/20 shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 text-xl">
                    Assistant Greeting
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <span>{INFO.ASSISTANT_GREETING}</span>
                      </TooltipContent>
                    </Tooltip>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Controller
                    name="ASSISTANT_GREETING"
                    control={control}
                    render={({ field }) => (
                      <Textarea
                        {...field}
                        placeholder="Enter the welcome message for users... You can use {{username}} and other dynamic variables."
                        className="min-h-[120px] bg-background resize-none"
                      />
                    )}
                  />
                </CardContent>
              </Card>

              {/* Status Card */}
              <Card className="border border-muted/40 shadow-sm bg-muted/20">
                <CardContent className="pt-6">
                  <div className="text-sm text-muted-foreground space-y-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={cn(
                          "w-2 h-2 rounded-full",
                          formState.isDirty ? "bg-amber-500" : "bg-green-500"
                        )}
                      />
                      <span>
                        {formState.isDirty
                          ? "Configuration has unsaved changes"
                          : "Configuration is up to date"}
                      </span>
                    </div>
                    <div className="text-xs">
                      Assistant instructions are securely encoded before
                      transmission.
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
//                             max={5000}
//                             className="w-20 bg-background border border-border text-foreground"
//                             value={field.value}
//                             onChange={(e) => field.onChange(e.target.value)}
//                           />
//                         </>
//                       )}
//                     />
//                   </div>
//                 </div>
//                 {/* Temperature Slider */}
//                 <div className="flex items-center gap-4 w-full">
//                   <span className="font-mono min-w-[110px] flex items-center gap-1 text-foreground">
//                     Temperature
//                     <Tooltip>
//                       <TooltipTrigger asChild>
//                         <Info className="w-4 h-4 ml-1 text-muted-foreground cursor-pointer" />
//                       </TooltipTrigger>
//                       <TooltipContent>
//                         <span>{INFO.GROQ_TEMPERATURE}</span>
//                       </TooltipContent>
//                     </Tooltip>
//                   </span>
//                   <div className="flex-1 flex items-center gap-2">
//                     <Controller
//                       name="GROQ_TEMPERATURE"
//                       control={control}
//                       render={({ field }) => (
//                         <>
//                           <Slider
//                             min={0.0}
//                             max={5.0}
//                             step={0.1}
//                             value={[Number(field.value) || 0.0]}
//                             onValueChange={(val) =>
//                               field.onChange(val[0].toFixed(1))
//                             }
//                             className="flex-1"
//                           />
//                           <Input
//                             type="number"
//                             min={0}
//                             max={5}
//                             step={0.1}
//                             className="w-16 bg-background border border-border text-foreground"
//                             value={field.value}
//                             onChange={(e) => field.onChange(e.target.value)}
//                           />
//                         </>
//                       )}
//                     />
//                   </div>
//                 </div>
//               </div>
//             </div>

//             {/* Speech/Voice */}
//             <div
//               className="bg-card rounded-xl border border-border shadow-sm p-8 flex flex-col gap-8 ring-1 ring-primary/30 dark:ring-primary/40 ring-inset"
//               style={{ boxShadow: "0 0 0 1px var(--ring-color, #a5b4fc)" }}
//             >
//               <div className="flex flex-col gap-6 w-full">
//                 {/* Speech to Text */}
//                 {/* <div className="flex items-center gap-4 w-full">
//                   <span className="font-mono min-w-[140px] flex items-center gap-1 text-foreground">
//                     Speech to Text
//                     <Tooltip>
//                       <TooltipTrigger asChild>
//                         <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
//                       </TooltipTrigger>
//                       <TooltipContent>
//                         <span>{INFO.SPEECH_RECOGNITION_MODEL}</span>
//                       </TooltipContent>
//                     </Tooltip>
//                   </span>
//                   <div className="flex-1">
//                     <Controller
//                       name="SPEECH_RECOGNITION_MODEL"
//                       control={control}
//                       render={({ field }) => (
//                         <Select
//                           value={field.value}
//                           onValueChange={field.onChange}
//                         >
//                           <SelectTrigger className="w-full bg-background border border-border text-foreground">
//                             <SelectValue placeholder="Select" />
//                           </SelectTrigger>
//                           <SelectContent>
//                             {STT_OPTIONS.map((opt) => (
//                               <SelectItem key={opt.value} value={opt.value}>
//                                 {opt.label}
//                               </SelectItem>
//                             ))}
//                           </SelectContent>
//                         </Select>
//                       )}
//                     />
//                   </div>
//                 </div> */}
//                 {/* Text to Speech */}
//                 {/* <div className="flex items-center gap-4 w-full">
//                   <span className="font-mono min-w-[140px] flex items-center gap-1 text-foreground">
//                     Text to Speech
//                     <Tooltip>
//                       <TooltipTrigger asChild>
//                         <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
//                       </TooltipTrigger>
//                       <TooltipContent>
//                         <span>{INFO.TTS_MODEL}</span>
//                       </TooltipContent>
//                     </Tooltip>
//                   </span>
//                   <div className="flex-1">
//                     <Controller
//                       name="TTS_MODEL"
//                       control={control}
//                       render={({ field }) => (
//                         <Select
//                           value={field.value}
//                           onValueChange={field.onChange}
//                         >
//                           <SelectTrigger className="w-full bg-background border border-border text-foreground">
//                             <SelectValue placeholder="Select" />
//                           </SelectTrigger>
//                           <SelectContent>
//                             {TTS_OPTIONS.map((opt) => (
//                               <SelectItem key={opt.value} value={opt.value}>
//                                 {opt.label}
//                               </SelectItem>
//                             ))}
//                           </SelectContent>
//                         </Select>
//                       )}
//                     />
//                   </div>
//                 </div> */}
//                 {/* Voice */}
//                 {/* <div className="flex items-center gap-4 w-full">
//                   <span className="font-mono min-w-[140px] flex items-center gap-1 text-foreground">
//                     Voice
//                     <Tooltip>
//                       <TooltipTrigger asChild>
//                         <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
//                       </TooltipTrigger>
//                       <TooltipContent>
//                         <span>{INFO.TTS_VOICE}</span>
//                       </TooltipContent>
//                     </Tooltip>
//                   </span>
//                   <div className="flex-1">
//                     <Controller
//                       name="TTS_VOICE"
//                       control={control}
//                       render={({ field }) => (
//                         <Select
//                           value={field.value}
//                           onValueChange={field.onChange}
//                         >
//                           <SelectTrigger className="w-full bg-background border border-border text-foreground">
//                             <SelectValue placeholder="Select" />
//                           </SelectTrigger>
//                           <SelectContent>
//                             {VOICE_OPTIONS.map((opt) => (
//                               <SelectItem key={opt.value} value={opt.value}>
//                                 {opt.label}
//                               </SelectItem>
//                             ))}
//                           </SelectContent>
//                         </Select>
//                       )}
//                     />
//                   </div>
//                 </div> */}
//               </div>
//             </div>

//             {/* VAD Config */}
//             <div
//               className="bg-card rounded-xl border border-border shadow-sm p-8 flex flex-col gap-8 ring-1 ring-primary/30 dark:ring-primary/40 ring-inset"
//               style={{ boxShadow: "0 0 0 1px var(--ring-color, #a5b4fc)" }}
//             >
//               <div className="font-mono text-lg font-bold flex items-center gap-2 text-foreground mb-2">
//                 VAD Configuration
//                 <Tooltip>
//                   <TooltipTrigger asChild>
//                     <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
//                   </TooltipTrigger>
//                   <TooltipContent>
//                     Voice Activity Detection (controls AI response timing to
//                     speech).
//                   </TooltipContent>
//                 </Tooltip>
//               </div>
//               <div className="flex flex-col gap-6 w-full">
//                 {/* Sample Rate */}
//                 <div className="flex items-center gap-4 w-full">
//                   <span className="font-mono min-w-[140px] flex items-center gap-1 text-foreground">
//                     Sample Rate
//                     <Tooltip>
//                       <TooltipTrigger asChild>
//                         <Info className="w-4 h-4 ml-1 text-muted-foreground cursor-pointer" />
//                       </TooltipTrigger>
//                       <TooltipContent>
//                         <span>{INFO.VAD_SAMPLE_RATE}</span>
//                       </TooltipContent>
//                     </Tooltip>
//                   </span>
//                   <div className="flex-1">
//                     <Controller
//                       name="VAD_SAMPLE_RATE"
//                       control={control}
//                       render={({ field }) => (
//                         <Select
//                           value={field.value}
//                           onValueChange={field.onChange}
//                         >
//                           <SelectTrigger className="w-full max-w-[160px] bg-background border border-border text-foreground">
//                             <SelectValue placeholder="Select" />
//                           </SelectTrigger>
//                           <SelectContent>
//                             {VAD_SAMPLE_RATE_OPTIONS.map((opt) => (
//                               <SelectItem key={opt.value} value={opt.value}>
//                                 {opt.label}
//                               </SelectItem>
//                             ))}
//                           </SelectContent>
//                         </Select>
//                       )}
//                     />
//                   </div>
//                 </div>
//                 {/* Speech Frames */}
//                 <div className="flex items-center gap-4 w-full">
//                   <span className="font-mono min-w-[140px] flex items-center gap-1 text-foreground">
//                     Speech Frames
//                     <Tooltip>
//                       <TooltipTrigger asChild>
//                         <Info className="w-4 h-4 ml-1 text-muted-foreground cursor-pointer" />
//                       </TooltipTrigger>
//                       <TooltipContent>
//                         <span>{INFO.VAD_SPEECH_FRAMES}</span>
//                       </TooltipContent>
//                     </Tooltip>
//                   </span>
//                   <div className="flex-1 flex items-center gap-2">
//                     <Controller
//                       name="VAD_SPEECH_FRAMES"
//                       control={control}
//                       render={({ field }) => {
//                         // Ensure value is always a stringified integer between 0-5, or empty
//                         const safeValue =
//                           field.value === ""
//                             ? ""
//                             : String(
//                                 Math.max(
//                                   0,
//                                   Math.min(5, Number(field.value) || 0)
//                                 )
//                               );
//                         return (
//                           <>
//                             <Slider
//                               min={0}
//                               max={5}
//                               step={1}
//                               value={
//                                 field.value === "" ? [0] : [Number(safeValue)]
//                               }
//                               onValueChange={(val) =>
//                                 field.onChange(val[0].toString())
//                               }
//                               className="flex-1"
//                             />
//                             <Input
//                               type="number"
//                               min={0}
//                               max={5}
//                               step={1}
//                               className="w-16 bg-background border border-border text-foreground"
//                               value={safeValue}
//                               onChange={(e) => {
//                                 let v = e.target.value;
//                                 if (v === "") field.onChange("");
//                                 else {
//                                   let n = Math.max(0, Math.min(5, Number(v)));
//                                   field.onChange(n.toString());
//                                 }
//                               }}
//                               onBlur={() => {
//                                 // If left empty, reset to 0
//                                 if (field.value === "") field.onChange("0");
//                               }}
//                             />
//                           </>
//                         );
//                       }}
//                     />
//                   </div>
//                 </div>
//                 {/* Silence Frames */}
//                 <div className="flex items-center gap-4 w-full">
//                   <span className="font-mono min-w-[140px] flex items-center gap-1 text-foreground">
//                     Silence Frames
//                     <Tooltip>
//                       <TooltipTrigger asChild>
//                         <Info className="w-4 h-4 ml-1 text-muted-foreground cursor-pointer" />
//                       </TooltipTrigger>
//                       <TooltipContent>
//                         <span>{INFO.VAD_SILENCE_FRAMES}</span>
//                       </TooltipContent>
//                     </Tooltip>
//                   </span>
//                   <div className="flex-1 flex items-center gap-2">
//                     <Controller
//                       name="VAD_SILENCE_FRAMES"
//                       control={control}
//                       render={({ field }) => {
//                         const safeValue =
//                           field.value === ""
//                             ? ""
//                             : String(
//                                 Math.max(
//                                   0,
//                                   Math.min(5, Number(field.value) || 0)
//                                 )
//                               );
//                         return (
//                           <>
//                             <Slider
//                               min={0}
//                               max={5}
//                               step={1}
//                               value={
//                                 field.value === "" ? [0] : [Number(safeValue)]
//                               }
//                               onValueChange={(val) =>
//                                 field.onChange(val[0].toString())
//                               }
//                               className="flex-1"
//                             />
//                             <Input
//                               type="number"
//                               min={0}
//                               max={5}
//                               step={1}
//                               className="w-16 bg-background border border-border text-foreground"
//                               value={safeValue}
//                               onChange={(e) => {
//                                 let v = e.target.value;
//                                 if (v === "") field.onChange("");
//                                 else {
//                                   let n = Math.max(0, Math.min(5, Number(v)));
//                                   field.onChange(n.toString());
//                                 }
//                               }}
//                               onBlur={() => {
//                                 if (field.value === "") field.onChange("0");
//                               }}
//                             />
//                           </>
//                         );
//                       }}
//                     />
//                   </div>
//                 </div>
//               </div>
//             </div>
//           </div>
//         </div>
//       )}

//       {/* Save Button moved to top right */}
//     </div>
//   );
// }
