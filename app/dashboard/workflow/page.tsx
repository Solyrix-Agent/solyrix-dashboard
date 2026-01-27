//app/dashboard/workflow/page.tsx

"use client";
import { CreateAgentModal } from "@/components/create-agent-modal";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/components/ui/use-toast";
import { getAuthHeaders } from "@/lib/auth";
import { cn } from "@/lib/utils";
import axios from "axios";
import { format } from "date-fns";
import { ArrowRight, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Workflow = {
  id: string;
  name: string | null;
  type: string | null; // Add type field
  workflowjson: any;
  createdAt: string;
  updatedAt: string;
  layout?: any; // Optional layout field for preserving node positions
};

export default function WorkflowPage() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [lastCheckedIndex, setLastCheckedIndex] = useState<number | null>(null);
  const [activeWorkflowId, setActiveWorkflowId] = useState<string | null>(null);
  const [updatingWorkflow, setUpdatingWorkflow] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isWorkflowActive, setIsWorkflowActive] = useState(false);
  const [updatingGlobalToggle, setUpdatingGlobalToggle] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this workflow?")) return;
    setLoading(true);
    try {
      await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/workflows/${id}`, {
        method: "DELETE",
        headers: {
          ...getAuthHeaders(),
          Accept: "*/*",
        },
      });
      setWorkflows((prev: Workflow[]) =>
        prev.filter((w: Workflow) => w.id !== id)
      );
    } catch {
      // Optionally show error toast
    } finally {
      setLoading(false);
    }
  };

  const handleGlobalWorkflowToggle = async (isActive: boolean) => {
    if (updatingGlobalToggle) return;

    setUpdatingGlobalToggle(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/config`, {
        method: "PUT",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          REALTIME: isActive,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setIsWorkflowActive(isActive);
          toast({
            title: "Success",
            description: `Workflow mode ${
              isActive ? "activated" : "deactivated"
            }`,
            variant: "success",
          });
        } else {
          throw new Error(data.message || "Failed to update workflow mode");
        }
      } else {
        throw new Error(`Failed to update workflow mode: ${response.status}`);
      }
    } catch (error) {
      console.error("Failed to update workflow mode:", error);
      toast({
        title: "Error",
        description: "Failed to update workflow mode. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUpdatingGlobalToggle(false);
    }
  };

  const handleWorkflowToggle = async (
    workflowId: string,
    isActive: boolean
  ) => {
    if (!isActive) return; // Only handle turning on, not turning off

    // Prevent multiple simultaneous updates
    if (updatingWorkflow) return;

    setUpdatingWorkflow(workflowId);
    try {
      // First, fetch the workflow data by ID
      const workflowResponse = await fetch(
        `${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/workflows/${workflowId}`,
        {
          headers: {
            ...getAuthHeaders(),
            Accept: "*/*",
          },
        }
      );

      if (!workflowResponse.ok) {
        throw new Error(`Failed to fetch workflow: ${workflowResponse.status}`);
      }

      const workflowData = await workflowResponse.json();

      // Prepare config update with workflow metadata and WORKFLOWID
      const configUpdate = {
        WORKFLOWID: workflowId,
        ...workflowData.metadata, // Spread all metadata properties
      };

      // Update the config with workflow metadata
      const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/config`, {
        method: "PUT",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(configUpdate),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setActiveWorkflowId(workflowId);
          const workflowName =
            workflows.find((w) => w.id === workflowId)?.name ||
            workflowData.metadata?.NAME ||
            "Untitled Workflow";
          toast({
            title: "Success",
            description: `"${workflowName}" is now the active workflow`,
            variant: "success",
          });
        } else {
          throw new Error(data.message || "Failed to update workflow");
        }
      } else {
        throw new Error(`Failed to update workflow: ${response.status}`);
      }
    } catch (error) {
      console.error("Failed to update workflow:", error);
      toast({
        title: "Error",
        description: "Failed to activate workflow. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUpdatingWorkflow(null);
    }
  };

  const fetchEnvironment = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/config`, {
        headers: {
          ...getAuthHeaders(),
          Accept: "*/*",
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          const realtime = data.data.REALTIME;
          setIsWorkflowActive(realtime === true);
          setActiveWorkflowId(data.data.WORKFLOWID || null);
        }
      }
    } catch (error) {
      console.error("Failed to fetch environment:", error);
      // Silently fail on initial load - don't show error toast
    }
  };

  useEffect(() => {
    async function fetchWorkflows() {
      setLoading(true);
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/workflows`, {
          headers: {
            ...getAuthHeaders(),
            Accept: "*/*",
          },
        });
        const data = await res.json();
        setWorkflows(
          Array.isArray(data)
            ? data.map((w) => ({
                id: w.id,
                name: w.metadata?.NAME || w.name, // Prioritize NAME from metadata for consistency
                type: w.metadata?.TYPE || "MULTIPROMPT", // Extract TYPE from metadata, default to MULTIPROMPT
                workflowjson: w.workflowjson,
                createdAt: w.createdAt,
                updatedAt: w.updatedAt,
                layout: w.layout, // Include layout field
              }))
            : []
        );
      } catch {
        setWorkflows([]);
      } finally {
        setLoading(false);
      }
    }

    const initializeData = async () => {
      await Promise.all([fetchWorkflows(), fetchEnvironment()]);
    };

    initializeData();
  }, []);

  const handleSelect = (
    id: string,
    index: number,
    event?: React.MouseEvent
  ) => {
    if (event && event.shiftKey && lastCheckedIndex !== null) {
      // Shift+click: select range
      const start = Math.min(lastCheckedIndex, index);
      const end = Math.max(lastCheckedIndex, index);
      setSelected((prev) => {
        const next = new Set(prev);
        for (let i = start; i <= end; i++) {
          next.add(workflows[i].id);
        }
        return next;
      });
    } else {
      setSelected((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
      setLastCheckedIndex(index);
    }
  };

  const handleRowClick = (id: string, type: string | null) => {
    if (type === "SINGLEPROMPT") {
      router.push(`/dashboard/workflow/singlepromptflow/${id}`);
    } else {
      router.push(`/dashboard/workflow/multipromptflow/${id}`);
    }
  };

  const isEmpty = !loading && workflows.length === 0;

  return (
    <div className="flex flex-col h-full min-h-[80vh] w-full flex-1 px-2 sm:px-4 py-6 space-y-8">
      {/* Heading Row */}
      <div className="flex items-center justify-between mb-2 sm:mb-4 w-full">
        <div className="flex items-center gap-4">
          <h1 className="text-3xl font-bold tracking-tight text-primary">
            Workflows
          </h1>
          <div className="flex items-center gap-2">
            <Switch
              checked={isWorkflowActive}
              onCheckedChange={handleGlobalWorkflowToggle}
              disabled={updatingGlobalToggle}
              className={updatingGlobalToggle ? "opacity-50" : ""}
            />
            <span className="text-sm text-muted-foreground">
              {isWorkflowActive ? "Active" : "Inactive"}
            </span>
          </div>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow transition text-base"
          aria-label="Create New Workflow"
        >
          <Plus className="w-5 h-5" />
          New Workflow
        </button>
      </div>
      {/* Table Card */}
      <div className="flex-1 w-full max-w-12xl overflow-x-auto rounded-xl bg-muted shadow p-2 sm:p-4">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted text-muted-foreground text-xs">
              <TableHead className="w-12">
                <Checkbox
                  checked={
                    selected.size === workflows.length && workflows.length > 0
                  }
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelected(new Set(workflows.map((w) => w.id)));
                    } else {
                      setSelected(new Set());
                    }
                  }}
                  aria-label="Select all workflows"
                  ref={(el) => {
                    if (el) {
                      (el as any).indeterminate =
                        selected.size > 0 && selected.size < workflows.length;
                    }
                  }}
                />
              </TableHead>
              <TableHead className="w-48">Created</TableHead>
              <TableHead className="w-64">Name</TableHead>
              <TableHead className="w-32">Type</TableHead>
              <TableHead className="w-48">Last Updated</TableHead>
              <TableHead className="w-16 text-center">Active</TableHead>
              <TableHead className="w-12 text-center">Delete</TableHead>
              <TableHead className="w-12 text-center">View</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell>
                    <Skeleton className="h-5 w-5 rounded" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-28 rounded" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-40 rounded" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-24 rounded" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-28 rounded" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-6 w-11 rounded-full" />
                  </TableCell>
                  <TableCell />
                  <TableCell />
                </TableRow>
              ))
            ) : isEmpty ? (
              <TableRow>
                <TableCell colSpan={8}>
                  <div className="py-16 text-center text-slate-400 text-lg font-medium tracking-wide">
                    No workflows found.
                    <br />
                    <span className="text-base text-slate-300 dark:text-slate-500 font-normal">
                      Click &ldquo;New Workflow&rdquo; to create one.
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              workflows.map((workflow, idx) => (
                <TableRow
                  key={workflow.id}
                  className={cn(
                    "group transition cursor-pointer",
                    selected.has(workflow.id)
                      ? "bg-accent/60"
                      : "hover:bg-accent"
                  )}
                  tabIndex={0}
                  onClick={() => handleRowClick(workflow.id, workflow.type)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter")
                      handleRowClick(workflow.id, workflow.type);
                  }}
                >
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={selected.has(workflow.id)}
                      onCheckedChange={(e) =>
                        handleSelect(
                          workflow.id,
                          idx,
                          e && typeof e === "object"
                            ? (e as React.MouseEvent)
                            : undefined
                        )
                      }
                      aria-label={`Select workflow ${
                        workflow.name ?? workflow.id
                      }`}
                      onClick={(e) => e.stopPropagation()}
                      // Support shift+click
                      onMouseDown={(e) => {
                        if (e.shiftKey) {
                          handleSelect(workflow.id, idx, e);
                          e.preventDefault();
                        }
                      }}
                    />
                  </TableCell>
                  <TableCell className="text-muted-foreground font-mono">
                    {format(
                      new Date(workflow.createdAt),
                      "dd MMM yyyy, hh:mm a"
                    )}
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "font-semibold text-foreground",
                        !workflow.name && "italic text-muted-foreground"
                      )}
                    >
                      {workflow.name || "Untitled Workflow"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                        workflow.type === "SINGLEPROMPT"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          : "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                      )}
                    >
                      {workflow.type === "SINGLEPROMPT"
                        ? "Single Prompt"
                        : "Multi Prompt"}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground font-mono">
                    {format(
                      new Date(workflow.updatedAt),
                      "dd MMM yyyy, hh:mm a"
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-center">
                      <Switch
                        checked={
                          activeWorkflowId === workflow.id && isWorkflowActive
                        }
                        onCheckedChange={(checked) => {
                          if (checked) {
                            handleWorkflowToggle(workflow.id, true);
                          }
                        }}
                        disabled={updatingWorkflow !== null}
                        aria-label={`Set ${
                          workflow.name || "Untitled Workflow"
                        } as active workflow`}
                        onClick={(e) => e.stopPropagation()}
                        className={
                          updatingWorkflow === workflow.id ? "opacity-50" : ""
                        }
                      />
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-center">
                      <button
                        className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900"
                        aria-label={`Delete workflow ${
                          workflow.name ?? workflow.id
                        }`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(workflow.id);
                        }}
                        disabled={loading}
                      >
                        <Trash2 className="w-5 h-5 text-red-500" />
                      </button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-center">
                      <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 text-blue-500 transition" />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <CreateAgentModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
      />
    </div>
  );
}
