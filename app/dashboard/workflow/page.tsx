"use client";
import { CreateAgentModal } from "@/components/create-agent-modal";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getAgents, deleteAgent, AgentResponse } from "@/components/agent/api";

export default function WorkflowPage() {
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this agent?")) return;
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken') || localStorage.getItem('token') || '';
      await deleteAgent(token, id);
      setAgents((prev) => prev.filter((a) => a.id !== id));
      toast({
        title: "Success",
        description: "Agent deleted successfully",
        variant: "success",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete agent",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchAgentsList = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken') || localStorage.getItem('token') || '';
      const data = await getAgents(token);
      setAgents(data);
    } catch (error) {
      setAgents([]);
      toast({
        title: "Error",
        description: "Failed to fetch agents",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgentsList();
  }, []);

  const handleRowClick = (id: string) => {
    router.push(`/dashboard/workflow/singlepromptflow/${id}`);
  };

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
                Language
              </td>
              <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-slate-500 text-sm font-normal leading-tight bg-slate-50 rounded-tr-[8px]">
                Last Edited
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
            ) : agents.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500">
                  No agents found.
                </td>
              </tr>
            ) : (
              agents.map((agent) => (
                <tr
                  key={agent.id}
                  className="border-b transition-colors data-[state=selected]:bg-muted cursor-pointer hover:rounded-xl hover:bg-slate-50"
                  onClick={() => handleRowClick(agent.id)}
                >
                  <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-sm font-normal leading-tight text-slate-900 h-[30px] px-4 py-1">
                    <div className="inline-flex h-10 items-center justify-start gap-3 py-2 pr-5">
                      <div className="line-clamp-1">
                        {agent.name || "Untitled Agent"}
                      </div>
                    </div>
                  </td>
                  <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-sm font-normal leading-tight text-slate-900 h-[30px] px-4 py-1">
                    <div className="inline-flex h-10 w-40 items-center justify-start">
                      <div className="flex items-center justify-center gap-0.5 rounded-[999px] bg-slate-50 border border-slate-200 px-2 py-0.5">
                        <span className="text-xs font-medium text-slate-500">
                          Voice Agent
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-sm font-normal leading-tight text-slate-900 h-[30px] px-4 py-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-normal">{agent.metadata?.voice?.id || "-"}</span>
                    </div>
                  </td>
                  <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-sm font-normal leading-tight text-slate-900 h-[30px] px-4 py-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-normal">{agent.metadata?.language?.id || "-"}</span>
                    </div>
                  </td>
                  <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-sm font-normal leading-tight text-slate-900 h-[30px] px-4 py-1">
                    <div className="text-sm font-normal leading-tight text-slate-500">
                      {agent.updatedAt ? format(new Date(agent.updatedAt), "do MMM yyyy h:mm a") : "-"}
                    </div>
                  </td>
                  <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-right text-sm font-normal leading-tight text-slate-900 h-[30px] px-4 py-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(agent.id);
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
        onOpenChange={(open) => {
          setShowCreateModal(open);
          if (!open) {
            // Refresh list when modal closes in case a new agent was created
            fetchAgentsList();
          }
        }}
      />
    </div>
  );
}
