//app/dashboard/workflow/page.tsx

"use client";
import { CreateAgentModal } from "@/components/create-agent-modal";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { getAuthHeaders } from "@/lib/auth";
import { format } from "date-fns";
import { Trash2, Search, AlertCircle } from "lucide-react";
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
            description: `Workflow mode ${isActive ? "activated" : "deactivated"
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
    <div className="flex flex-col h-full w-full flex-1 rounded-md bg-white px-5 py-4 shadow-sm border border-slate-200">
      <div className="mb-4 flex items-center justify-between">
        <div className="max-w-[400px] flex-1 truncate">
          <div className="text-lg font-medium leading-normal text-slate-900 truncate">
            All Agents
          </div>
        </div>
        <div className="flex justify-end">
          <div className="flex justify-center gap-1">
            <button
              className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input h-9 px-2 rounded-lg bg-slate-900 text-white hover:bg-slate-800"
              type="button"
              onClick={() => setShowCreateModal(true)}
            >
              <div className="px-1 text-sm font-medium leading-tight">
                Create an Agent
              </div>
            </button>
          </div>
        </div>
      </div>
      <div className="h-full overflow-x-auto">
        <table className="w-full caption-bottom text-sm">
          <thead className="sticky top-0 bg-slate-50 [&_tr]:border-b z-10">
            <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
              <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-slate-500 text-sm font-normal leading-tight bg-slate-50 rounded-tl-[8px]">
                Agent Name
              </td>
              <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-slate-500 text-sm font-normal leading-tight bg-slate-50">
                Agent Type
              </td>
              <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-slate-500 text-sm font-normal leading-tight bg-slate-50">
                Voice
              </td>
              <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-slate-500 text-sm font-normal leading-tight bg-slate-50">
                Phone
              </td>
              <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-slate-500 text-sm font-normal leading-tight bg-slate-50 rounded-tr-[8px]">
                Edited by
              </td>
              <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-slate-500 text-sm font-normal leading-tight bg-slate-50"></td>
            </tr>
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b">
                  <td className="p-4"><Skeleton className="h-6 w-32" /></td>
                  <td className="p-4"><Skeleton className="h-6 w-24" /></td>
                  <td className="p-4"><Skeleton className="h-6 w-20" /></td>
                  <td className="p-4"><Skeleton className="h-6 w-20" /></td>
                  <td className="p-4"><Skeleton className="h-6 w-24" /></td>
                  <td className="p-4"></td>
                </tr>
              ))
            ) : workflows.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500">
                  No agents found.
                </td>
              </tr>
            ) : (
              workflows.map((workflow) => (
                <tr
                  key={workflow.id}
                  className="border-b transition-colors data-[state=selected]:bg-muted cursor-pointer hover:rounded-xl hover:bg-slate-50"
                  onClick={() => handleRowClick(workflow.id, workflow.type)}
                >
                  <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-sm font-normal leading-tight text-slate-900 h-[30px] px-4 py-1">
                    <div className="inline-flex h-10 items-center justify-start gap-3 py-2 pr-5">
                      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md bg-slate-50 border border-slate-200 text-slate-500">
                        <AlertCircle size={20} />
                      </div>
                      <div className="line-clamp-1">
                        {workflow.name || "Untitled Workflow"}
                      </div>
                    </div>
                  </td>
                  <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-sm font-normal leading-tight text-slate-900 h-[30px] px-4 py-1">
                    <div className="inline-flex h-10 w-40 items-center justify-start">
                      <div className="flex items-center justify-center gap-0.5 rounded-[999px] bg-slate-50 border border-slate-200 px-2 py-0.5">
                        <span className="text-xs font-medium text-slate-500">
                          {workflow.type === "SINGLEPROMPT" ? "Single Prompt" : "Conversation Flow"}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-sm font-normal leading-tight text-slate-900 h-[30px] px-4 py-1">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-slate-200"></div> {/* Avatar Placeholder */}
                      <span className="text-sm font-normal">-</span>
                    </div>
                  </td>
                  <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-sm font-normal leading-tight text-slate-900 h-[30px] px-4 py-1">
                    <div className="ml-2 w-[120px] text-start">-</div>
                  </td>
                  <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-sm font-normal leading-tight text-slate-900 h-[30px] px-4 py-1">
                    <div className="text-sm font-normal leading-tight text-slate-500">
                      {format(new Date(workflow.updatedAt), "MM/dd/yyyy, HH:mm")}
                    </div>
                  </td>
                  <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-right text-sm font-normal leading-tight text-slate-900 h-[30px] px-4 py-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(workflow.id);
                      }}
                      className="rounded-lg p-2 hover:bg-white"
                    >
                      <div className="rounded-lg p-2 hover:bg-slate-100">
                        <Trash2 size={16} className="text-slate-500" />
                      </div>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <CreateAgentModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
      />
    </div>
  );
}
