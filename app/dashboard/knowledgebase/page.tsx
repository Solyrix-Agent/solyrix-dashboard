"use client";

import { useState, useEffect, useRef } from "react";
import { getAuthHeaders } from "@/lib/auth";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { FileText, Plus, File, Trash2 } from "lucide-react";

// Types based on the API description
interface Document {
  id: string; // DB id
  documentId?: string; // RAG id
  name?: string; // Assuming API returns name, or we infer from somewhere
  filename?: string; // Assuming API returns filename
  createdAt?: string; // Assuming API returns timestamp
  content?: string; // Content of the document
}

export default function KnowledgeBasePage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [docContent, setDocContent] = useState<string | null>(null);
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const apiBase = process.env.NEXT_PUBLIC_EXTERNAL_API_BASE;

  // Fetch Documents
  const fetchDocuments = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${apiBase}/documents`, {
        headers: {
          ...getAuthHeaders(),
        },
      });
      if (res.ok) {
        const data = await res.json();
        // Assuming data is an array of documents. Adjust based on actual API response structure.
        // If data is { documents: [...] }, change accordingly.
        const docs = Array.isArray(data) ? data : data.documents || [];
        setDocuments(docs);
        if (docs.length > 0 && !selectedDocId) {
          setSelectedDocId(docs[0].id);
        }
      }
    } catch (error) {
      console.error("Failed to fetch documents", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch Document Content when selected
  useEffect(() => {
    const fetchContent = async () => {
      if (!selectedDocId) return;
      setIsLoadingContent(true);
      try {
        const res = await fetch(`${apiBase}/documents/${selectedDocId}/content`, {
          headers: {
            ...getAuthHeaders(),
          },
        });
        if (res.ok) {
          const data = await res.json();
          setDocContent(data.content || "No content available");
        }
      } catch (error) {
        console.error("Failed to fetch content", error);
        setDocContent("Failed to load content");
      } finally {
        setIsLoadingContent(false);
      }
    };

    fetchContent();
  }, [selectedDocId, apiBase]);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf" && file.type !== "text/plain") {
      toast({
        title: "Invalid file type",
        description: "Please upload a PDF or TXT file.",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const token = sessionStorage.getItem("authToken");
      const res = await fetch(`${apiBase}/documents/upload`, {
        method: "POST",
        headers: {
          "Authorization": token ? `Bearer ${token}` : "",
          // Content-Type is set automatically for FormData
        },
        body: formData
      });

      if (res.ok) {
        const data = await res.json();
        // API may return { document: { id, documentId, ... } } or the document directly
        const uploaded = data.document || data;
        toast({ title: "Success", description: `Uploaded (id: ${uploaded?.id ?? 'unknown'})`, variant: "success" });
        // Add to local list if possible, else refetch
        if (uploaded?.id) {
          setDocuments(prev => [uploaded, ...prev]);
          setSelectedDocId(uploaded.id);
        }
        fetchDocuments();
      } else {
        throw new Error("Upload failed");
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to upload document", variant: "destructive" });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this document?")) return;
    try {
      const res = await fetch(`${apiBase}/documents/${id}`, {
        method: "DELETE",
        headers: {
          ...getAuthHeaders(),
        }
      });
      if (res.ok) {
        toast({ title: "Success", description: "Document deleted", variant: "success" });
        setDocuments(prev => prev.filter(d => d.id !== id));
        if (selectedDocId === id) {
          setSelectedDocId(null);
          setDocContent(null);
        }
      } else {
        throw new Error("Delete failed");
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete document", variant: "destructive" });
    }
  };


  const selectedDoc = documents.find(d => d.id === selectedDocId);

  return (
    <div className="relative flex h-full w-full flex-col">
      <div className="z-10 h-full rounded-md">
        <div className="h-full w-full space-y-4 p-0">
          <div className="relative flex h-full w-full overflow-hidden p-0 gap-4">
            {/* Sidebar */}
            {!isFullScreen && (
              <div className="flex w-[300px] shrink-0">
                <div className="flex h-full w-full flex-col rounded-md">
                  <div className="flex h-full w-[300px] flex-col rounded-md p-4 border border-stroke-soft-200">

                    {/* Header */}
                    <div className="flex flex-row items-center justify-between">
                      <div className="flex flex-row gap-2 items-center">
                        <FileText size={20} className="text-text-sub-600" />
                        <div className="text-sm font-medium leading-normal text-text-strong-950">Knowledge Base</div>
                      </div>
                      <button
                        type="button"
                        className="inline-flex ml-2 h-8 items-center justify-center rounded-lg  border border-stroke-soft-200 p-1.5 hover:opacity-90 transition-opacity"
                        onClick={handleUploadClick}
                        aria-label="Upload document"
                      >
                        <Plus size={16} className="text-text-sub-600" />
                      </button>

                      <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        onChange={handleFileChange}
                        accept=".pdf,.txt"
                      />
                    </div>

                    <div data-orientation="horizontal" role="none" className="shrink-0 bg-border h-[1px] w-full mt-4"></div>

                    {/* List */}
                    <div className="flex-grow overflow-y-auto pb-2 mt-2 space-y-1">
                      {isLoading ? (
                        <div className="space-y-2">
                          <Skeleton className="h-9 w-full rounded-lg" />
                          <Skeleton className="h-9 w-full rounded-lg" />
                          <Skeleton className="h-9 w-full rounded-lg" />
                        </div>
                      ) : documents.length === 0 ? (
                        <div className="text-xs text-text-sub-600 text-center py-4">No documents found</div>
                      ) : (
                        <ul className="list-none p-0 flex flex-col gap-1">
                          {documents.map((doc) => (
                            <li key={doc.id}>
                              <div
                                className={cn(
                                  "h-9 p-2 rounded-lg justify-start items-center gap-1.5 inline-flex w-full cursor-pointer hover:bg-alpha-neutral-alpha-10",
                                  selectedDocId === doc.id ? "bg-alpha-neutral-alpha-10" : ""
                                )}
                                onClick={() => setSelectedDocId(doc.id)}
                              >
                                <span className="mr-1">
                                  <File size={18} className="text-text-sub-600" />
                                </span>
                                <div className="text-sm font-medium leading-normal text-text-sub-600 truncate">
                                  {doc.name || doc.filename || "Untitled"}
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Main Content */}
            <div className="flex flex-col h-full w-full flex-grow rounded-md  p-6 border border-stroke-soft-200 overflow-hidden">
              {selectedDocId ? (
                <>
                  <div className="mb-3 flex items-start justify-between shrink-0">
                    <div>
                      <div className="flex items-center">
                        <div className="text-lg font-medium leading-normal text-text-strong-950">
                          {selectedDoc?.name || selectedDoc?.filename || "Untitled"}
                        </div>
                      </div>
                      <div className="flex items-center space-x-1 mt-1">
                        <div className="text-xs font-normal leading-none text-text-sub-600">
                          ID: {selectedDoc?.id.substring(0, 8)}...
                        </div>
                        <div className="ml-4 flex items-center">
                          <span className="mr-1 text-text-sub-600">•</span>
                          <div className="text-xs font-normal leading-none ml-1 text-text-sub-600">
                            Uploaded: {selectedDoc?.createdAt ? format(new Date(selectedDoc.createdAt), "MM/dd/yyyy HH:mm") : "Unknown"}
                          </div>
                        </div>
                      </div>

                    </div>
                    <div className="flex space-x-2">
                      {/* Delete Button */}
                      <button
                        className="whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-white hover:bg-slate-100 hover:text-red-600 w-10 flex h-9 items-center justify-center text-text-sub-600"
                        onClick={() => handleDelete(selectedDocId)}
                      >
                        <Trash2 size={18} className="text-text-sub-600" />
                      </button>
                    </div>
                  </div>

                  <div data-orientation="horizontal" role="none" className="shrink-0 bg-border h-[1px] w-full mb-8"></div>

                  {/* Document Content View */}
                  <div className="flex-grow overflow-auto">
                    <div className="flex flex-col gap-2">
                      {isLoadingContent ? (
                        <Skeleton className="h-32 w-full rounded-md" />
                      ) : (
                        <div className="bg-white p-4 rounded-md border border-stroke-soft-200 text-sm text-text-strong-950 font-mono whitespace-pre-wrap">
                          {docContent}
                        </div>
                      )}
                    </div>
                  </div>

                </>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-text-sub-600">
                  <File size={48} className="mb-4 text-gray-300" />
                  <p>Select a document to view details</p>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
