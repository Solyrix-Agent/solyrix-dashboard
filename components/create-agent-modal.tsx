"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Brackets, Cable, FileText, MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";

interface CreateAgentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateAgentModal({
  open,
  onOpenChange,
}: CreateAgentModalProps) {
  const router = useRouter();

  const handleAgentSelect = (type: "conversational" | "single") => {
    onOpenChange(false);
    if (type === "conversational") {
      router.push("/dashboard/workflow/multipromptflow/new?fresh=true");
    } else {
      router.push("/dashboard/workflow/singlepromptflow/new?fresh=true");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] p-0 bg-white">
        <DialogHeader className="p-6 pb-2">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold text-slate-900">
              Create New Agent
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="px-6 pb-8">
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                // onClick={() => handleAgentSelect("conversational")}
                className="group relative flex flex-col items-start gap-2 rounded-xl border p-4 text-left shadow-sm transition-all hover:border-slate-400 hover:shadow-md outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 bg-white"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Cable className="h-4 w-4 text-black" />
                    <h3 className="font-semibold leading-none tracking-tight text-slate-900">
                      Conversational
                    </h3>
                  </div>
                  <p className="text-sm text-slate-500 leading-snug">
                    Best for complex taks with dynamic branching.
                  </p>
                </div>
              </button>

              <button
                onClick={() => handleAgentSelect("single")}
                className="group relative flex flex-col items-start gap-2 rounded-xl border p-4 text-left shadow-sm transition-all hover:border-slate-400 hover:shadow-md outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 bg-white"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Brackets className="h-4 w-4 text-black" />
                    <h3 className="font-semibold leading-none tracking-tight text-slate-900">
                      Single Prompt
                    </h3>
                  </div>
                  <p className="text-sm text-slate-500 leading-snug">
                    Ideal for simple tasks by one prompt.
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
