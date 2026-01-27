//app/dashboard/workflow/singlepromptflow/[id]/page.tsx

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
import { useParams } from "next/navigation";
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
  // Hindi voices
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
  {
    value: "hi-IN-Neural2-C",
    label: "Hindi (India) - Male - Premium",
    gender: "male",
    lang: "hi-IN",
  },
  {
    value: "hi-IN-Neural2-D",
    label: "Hindi (India) - Female - Premium",
    gender: "female",
    lang: "hi-IN",
  },
  // Standard Voices
  {
    value: "hi-IN-Standard-A",
    label: "Hindi (India) - Female - Standard",
    gender: "female",
    lang: "hi-IN",
  },
  {
    value: "hi-IN-Standard-B",
    label: "Hindi (India) - Male - Standard",
    gender: "male",
    lang: "hi-IN",
  },
  {
    value: "hi-IN-Standard-C",
    label: "Hindi (India) - Male - Standard",
    gender: "male",
    lang: "hi-IN",
  },
  {
    value: "hi-IN-Standard-D",
    label: "Hindi (India) - Female - Standard",
    gender: "female",
    lang: "hi-IN",
  },
  // Journey Voices
  {
    value: "hi-IN-Journey-D",
    label: "Hindi (India) - Female - Journey",
    gender: "female",
    lang: "hi-IN",
  },
  {
    value: "hi-IN-Journey-F",
    label: "Hindi (India) - Male - Journey",
    gender: "male",
    lang: "hi-IN",
  },
  // Chirp3 HD Voices
  {
    value: "hi-IN-Chirp3-HD-Achernar",
    label: "Hindi (India) - Achernar - Chirp3 HD",
    gender: "female",
    lang: "hi-IN",
  },
  {
    value: "hi-IN-Chirp3-HD-Alioth",
    label: "Hindi (India) - Alioth - Chirp3 HD",
    gender: "male",
    lang: "hi-IN",
  },
];

const GOOGLE_REALTIME_LANGUAGE_OPTIONS = [
  { value: "en-US", label: "English (US)" },
  { value: "en-IN", label: "English (India)" },
  { value: "hi-IN", label: "Hindi (India)" },
];

// Info tooltips
const INFO = {
  REALTIME: "Enable real-time voice conversation capabilities",
  GOOGLE_REALTIME_MODEL: "AI model for real-time voice interactions",
  GOOGLE_REALTIME_VOICE: "Voice character for real-time interactions",
  GOOGLE_REALTIME_TEMPERATURE:
    "Controls creativity in real-time responses. 0 = deterministic, 1 = very creative.",
  GOOGLE_REALTIME_LANGUAGE: "Language for real-time voice processing",
  GOOGLE_LLM_MODEL: "AI model for text processing and responses",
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

export default function EditSinglePromptWorkflow() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const params = useParams();
  const workflowId = params.id as string;

  const { control, handleSubmit, setValue, watch, reset, formState } =
    useForm<ConfigData>({
      defaultValues: {
        NAME: "untitled_single_prompt",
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

  // Load workflow data
  useEffect(() => {
    if (!workflowId) return;

    setIsLoading(true);
    fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/workflows/${workflowId}`, {
      headers: getAuthHeaders(),
    })
      .then((r) => r.json())
      .then((workflow) => {
        // Handle direct response format (no .success or .data wrapper)
        if (workflow && workflow.id) {
          console.log("Raw workflow data:", workflow);

          // Extract data from metadata
          const metadata = workflow.metadata || {};

          // Decode ASSISTANT_INSTRUCTIONS if it exists
          let decodedInstructions = "";
          if (metadata.ASSISTANT_INSTRUCTIONS) {
            try {
              decodedInstructions = decodeJWT(metadata.ASSISTANT_INSTRUCTIONS);
              console.log(
                "Decoded ASSISTANT_INSTRUCTIONS:",
                decodedInstructions
              );
            } catch (error) {
              console.error("Failed to decode ASSISTANT_INSTRUCTIONS:", error);
              decodedInstructions = metadata.ASSISTANT_INSTRUCTIONS;
            }
          }

          // Build config data from metadata
          const configData = {
            NAME: metadata.NAME || "untitled_single_prompt",
            REALTIME: metadata.REALTIME || false,
            GOOGLE_REALTIME_MODEL:
              metadata.GOOGLE_REALTIME_MODEL || "gemini-2.0-flash-live-001",
            GOOGLE_REALTIME_VOICE: metadata.GOOGLE_REALTIME_VOICE || "Puck",
            GOOGLE_REALTIME_TEMPERATURE:
              metadata.GOOGLE_REALTIME_TEMPERATURE || "0.8",
            GOOGLE_REALTIME_LANGUAGE:
              metadata.GOOGLE_REALTIME_LANGUAGE || "en-IN",
            GOOGLE_TTS_GENDER: metadata.GOOGLE_TTS_GENDER || "female",
            GOOGLE_TTS_LANG: metadata.GOOGLE_TTS_LANG || "hi-IN",
            GOOGLE_TTS_VOICE:
              metadata.GOOGLE_TTS_VOICE || "hi-IN-Chirp3-HD-Achernar",
            GOOGLE_LLM_MODEL:
              metadata.GOOGLE_LLM_MODEL || "gemini-2.0-flash-exp",
            GOOGLE_LLM_TEMPERATURE: metadata.GOOGLE_LLM_TEMPERATURE || "0.7",
            ASSISTANT_GREETING: metadata.ASSISTANT_GREETING || "",
            ASSISTANT_INSTRUCTIONS: decodedInstructions,
          };

          console.log("Final config data to be set:", configData);
          reset(configData);
        } else {
          console.error("API response error:", workflow);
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
          description: "Failed to fetch workflow data.",
          variant: "destructive",
        });
      })
      .finally(() => setIsLoading(false));
  }, [workflowId, reset, toast]);

  const onSubmit = async (values: ConfigData) => {
    setIsSaving(true);
    try {
      // Extract name and remove it from config data
      const { NAME: workflowName, ...configData } = values;

      // Encode the instructions before sending
      const encodedInstructions = configData.ASSISTANT_INSTRUCTIONS
        ? encodeJWT(configData.ASSISTANT_INSTRUCTIONS)
        : "";

      // Build the update payload with workflow ID and metadata
      const payload = {
        id: workflowId,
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

      console.log("Updating workflow payload:", payload);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/workflows/${workflowId}`,
        {
          method: "PUT",
          headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Update failed");
      }

      toast({
        title: "Updated!",
        description:
          data.message || "Single prompt workflow updated successfully.",
      });
    } catch (error) {
      console.error("Update error:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Could not update workflow.",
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
              Edit Single Prompt Workflow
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
                Updating...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Update Workflow
              </>
            )}
          </Button>
        </div>

        {isLoading ? (
          <div className="w-full py-32 flex justify-center text-lg animate-pulse text-foreground">
            <Loader2 className="w-8 h-8 mr-3 animate-spin" />
            Loading workflow…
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
                              onValueChange={field.onChange}
                              value={field.value}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select realtime model" />
                              </SelectTrigger>
                              <SelectContent>
                                {GOOGLE_REALTIME_MODEL_OPTIONS.map((option) => (
                                  <SelectItem
                                    key={option.value}
                                    value={option.value}
                                  >
                                    {option.label}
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
                              onValueChange={field.onChange}
                              value={field.value}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select realtime voice" />
                              </SelectTrigger>
                              <SelectContent>
                                {GOOGLE_REALTIME_VOICE_OPTIONS.map((option) => (
                                  <SelectItem
                                    key={option.value}
                                    value={option.value}
                                  >
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>

                      {/* Realtime Temperature */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">
                            Realtime Temperature
                          </span>
                          <span className="text-sm text-muted-foreground">
                            ({watch("GOOGLE_REALTIME_TEMPERATURE")})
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
                        <Controller
                          name="GOOGLE_REALTIME_TEMPERATURE"
                          control={control}
                          render={({ field }) => (
                            <div className="space-y-2">
                              <Slider
                                value={[parseFloat(field.value)]}
                                onValueChange={(value) =>
                                  field.onChange(value[0].toString())
                                }
                                max={1}
                                min={0}
                                step={0.1}
                                className="w-full"
                              />
                              <div className="flex justify-between text-xs text-muted-foreground">
                                <span>Deterministic (0)</span>
                                <span>Creative (1)</span>
                              </div>
                            </div>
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
                              onValueChange={field.onChange}
                              value={field.value}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select language" />
                              </SelectTrigger>
                              <SelectContent>
                                {GOOGLE_REALTIME_LANGUAGE_OPTIONS.map(
                                  (option) => (
                                    <SelectItem
                                      key={option.value}
                                      value={option.value}
                                    >
                                      {option.label}
                                    </SelectItem>
                                  )
                                )}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* TTS Configuration */}
              {!watchedRealtime && (
                <Card className="border border-primary/20 shadow-sm">
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-xl">
                      Text-to-Speech Configuration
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
                          TTS Voice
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
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select TTS voice" />
                            </SelectTrigger>
                            <SelectContent>
                              {GOOGLE_TTS_VOICE_OPTIONS.map((option) => (
                                <SelectItem
                                  key={option.value}
                                  value={option.value}
                                >
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>

                    {/* Auto-populated TTS fields (read-only) */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <span className="text-sm font-medium text-muted-foreground">
                          TTS Gender
                        </span>
                        <Controller
                          name="GOOGLE_TTS_GENDER"
                          control={control}
                          render={({ field }) => (
                            <Input
                              {...field}
                              readOnly
                              className="bg-muted text-muted-foreground"
                            />
                          )}
                        />
                      </div>
                      <div className="space-y-2">
                        <span className="text-sm font-medium text-muted-foreground">
                          TTS Language
                        </span>
                        <Controller
                          name="GOOGLE_TTS_LANG"
                          control={control}
                          render={({ field }) => (
                            <Input
                              {...field}
                              readOnly
                              className="bg-muted text-muted-foreground"
                            />
                          )}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* RIGHT PANEL */}
            <div className="flex flex-col gap-8">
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
                          <span>Configure language model settings</span>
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
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select LLM model" />
                            </SelectTrigger>
                            <SelectContent>
                              {GOOGLE_LLM_MODEL_OPTIONS.map((option) => (
                                <SelectItem
                                  key={option.value}
                                  value={option.value}
                                >
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>

                    {/* LLM Temperature */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">
                          LLM Temperature
                        </span>
                        <span className="text-sm text-muted-foreground">
                          ({watch("GOOGLE_LLM_TEMPERATURE")})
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
                      <Controller
                        name="GOOGLE_LLM_TEMPERATURE"
                        control={control}
                        render={({ field }) => (
                          <div className="space-y-2">
                            <Slider
                              value={[parseFloat(field.value)]}
                              onValueChange={(value) =>
                                field.onChange(value[0].toString())
                              }
                              max={1}
                              min={0}
                              step={0.1}
                              className="w-full"
                            />
                            <div className="flex justify-between text-xs text-muted-foreground">
                              <span>Deterministic (0)</span>
                              <span>Creative (1)</span>
                            </div>
                          </div>
                        )}
                      />
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Assistant Configuration */}
              <Card className="border border-primary/20 shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 text-xl">
                    Assistant Configuration
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <span>Configure assistant behavior and responses</span>
                      </TooltipContent>
                    </Tooltip>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Assistant Greeting */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        Assistant Greeting
                      </span>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <span>{INFO.ASSISTANT_GREETING}</span>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <Controller
                      name="ASSISTANT_GREETING"
                      control={control}
                      render={({ field }) => (
                        <Textarea
                          {...field}
                          placeholder="Enter greeting message..."
                          className="min-h-[80px] resize-none"
                        />
                      )}
                    />
                  </div>

                  {/* Assistant Instructions */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        Assistant Instructions
                      </span>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <span>{INFO.ASSISTANT_INSTRUCTIONS}</span>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <Controller
                      name="ASSISTANT_INSTRUCTIONS"
                      control={control}
                      render={({ field }) => (
                        <Textarea
                          {...field}
                          placeholder="Enter detailed instructions for the assistant..."
                          className="min-h-[200px] resize-none"
                        />
                      )}
                    />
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
