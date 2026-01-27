"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FileText, MessageSquare, X } from "lucide-react";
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
      <DialogContent className="sm:max-w-[600px] p-0">
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold">
              Create Agent
            </DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-6 w-6 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="px-6 pb-6">
          <p className="text-sm text-muted-foreground mb-6">Agent Type</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Conversational Flow Agent */}
            <button
              onClick={() => handleAgentSelect("conversational")}
              className="group relative p-4 rounded-lg border-2 border-muted hover:border-primary/50 transition-all duration-200 text-left bg-background hover:bg-accent/50"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-md bg-primary/10 group-hover:bg-primary/20 transition-colors">
                  <MessageSquare className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground mb-1">
                    Conversational Flow Agent
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    For rigid, highly formatted conversations.
                  </p>
                </div>
              </div>
              {/* Radio button indicator */}
              <div className="absolute top-4 right-4">
                <div className="h-4 w-4 rounded-full border-2 border-muted-foreground group-hover:border-primary transition-colors">
                  <div className="h-full w-full rounded-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity scale-50" />
                </div>
              </div>
            </button>

            {/* Single Prompt Agent */}
            <button
              onClick={() => handleAgentSelect("single")}
              className="group relative p-4 rounded-lg border-2 border-muted hover:border-primary/50 transition-all duration-200 text-left bg-background hover:bg-accent/50"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-md bg-primary/10 group-hover:bg-primary/20 transition-colors">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground mb-1">
                    Single Prompt Agent
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    For simple, freeform conversations.
                  </p>
                </div>
              </div>
              {/* Radio button indicator */}
              <div className="absolute top-4 right-4">
                <div className="h-4 w-4 rounded-full border-2 border-muted-foreground group-hover:border-primary transition-colors">
                  <div className="h-full w-full rounded-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity scale-50" />
                </div>
              </div>
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
