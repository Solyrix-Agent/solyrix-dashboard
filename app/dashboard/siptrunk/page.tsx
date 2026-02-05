"use client";

import React, { useState, useEffect } from "react";
import { Plus, Trash2, Phone, Server, Search, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";

// Types
interface InboundTrunk {
    id?: string;
    name: string;
    numbers: string[];
    allowed_addresses: string[];
    allowed_numbers: string[];
}

interface OutboundTrunk {
    id?: string;
    name: string;
    address: string;
    numbers: string[];
    auth_username: string;
    auth_password?: string;
    metadata?: {
        name?: string;
        address?: string;
        headers?: Record<string, string>;
        numbers?: string[];
        metadata?: string;
        transport?: string;
        sipTrunkId?: string;
        authPassword?: string;
        authUsername?: string;
        includeHeaders?: string;
        mediaEncryption?: string;
        destinationCountry?: string;
        attributesToHeaders?: Record<string, string>;
        headersToAttributes?: Record<string, string>;
        [key: string]: any;
    };
}

export default function SipTrunkPage() {
    const [activeTab, setActiveTab] = useState<"inbound" | "outbound">("outbound");
    const [inboundTrunks, setInboundTrunks] = useState<InboundTrunk[]>([]);
    const [outboundTrunks, setOutboundTrunks] = useState<OutboundTrunk[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Modal states
    const [isInboundModalOpen, setIsInboundModalOpen] = useState(false);
    const [isOutboundModalOpen, setIsOutboundModalOpen] = useState(false);
    const [isEditInboundModalOpen, setIsEditInboundModalOpen] = useState(false);
    const [isEditOutboundModalOpen, setIsEditOutboundModalOpen] = useState(false);
    const [editingTrunk, setEditingTrunk] = useState<InboundTrunk | OutboundTrunk | null>(null);

    // Form states
    const [newInbound, setNewInbound] = useState<InboundTrunk>({
        name: "",
        numbers: [],
        allowed_addresses: [],
        allowed_numbers: []
    });

    const [newOutbound, setNewOutbound] = useState<OutboundTrunk>({
        name: "",
        address: "",
        numbers: [],
        auth_username: "",
        auth_password: ""
    });

    const [formInputs, setFormInputs] = useState({
        inboundNumbers: "",
        inboundAllowedAddresses: "",
        inboundAllowedNumbers: "",
        outboundNumbers: ""
    });

    const API_BASE = process.env.NEXT_PUBLIC_EXTERNAL_API_BASE;
    const { toast } = useToast();

    const fetchTrunks = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("authToken");
            if (!token) throw new Error("No authentication token found");

            const headers = { Authorization: `Bearer ${token}` };

            const [inboundRes, outboundRes] = await Promise.all([
                fetch(`${API_BASE}/sip/inbound`, { headers }),
                fetch(`${API_BASE}/sip/outbound`, { headers })
            ]);

            if (!inboundRes.ok || !outboundRes.ok) throw new Error("Failed to fetch trunks");

            const inboundData = await inboundRes.json();
            const outboundData = await outboundRes.json();

            setInboundTrunks(Array.isArray(inboundData) ? inboundData : []);
            setOutboundTrunks(Array.isArray(outboundData) ? outboundData : []);
        } catch (err) {
            setError(err instanceof Error ? err.message : "An error occurred");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTrunks();
    }, []);

    const handleCreateInbound = async () => {
        try {
            const token = localStorage.getItem("authToken");
            const response = await fetch(`${API_BASE}/sip/inbound`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...newInbound,
                    numbers: formInputs.inboundNumbers.split(",").map(s => s.trim()).filter(Boolean),
                    allowed_addresses: formInputs.inboundAllowedAddresses.split(",").map(s => s.trim()).filter(Boolean),
                    allowed_numbers: formInputs.inboundAllowedNumbers.split(",").map(s => s.trim()).filter(Boolean)
                })
            });

            if (!response.ok) throw new Error("Failed to create inbound trunk");

            setIsInboundModalOpen(false);
            setNewInbound({ name: "", numbers: [], allowed_addresses: [], allowed_numbers: [] });
            setFormInputs(prev => ({ ...prev, inboundNumbers: "", inboundAllowedAddresses: "", inboundAllowedNumbers: "" }));
            fetchTrunks();
        } catch (err) {
            toast({ description: "Failed to create inbound trunk", variant: "destructive" });
        }
    };

    const handleCreateOutbound = async () => {
        try {
            const token = localStorage.getItem("authToken");
            const response = await fetch(`${API_BASE}/sip/outbound`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...newOutbound,
                    numbers: formInputs.outboundNumbers.split(",").map(s => s.trim()).filter(Boolean)
                })
            });

            if (!response.ok) throw new Error("Failed to create outbound trunk");

            setIsOutboundModalOpen(false);
            setNewOutbound({ name: "", address: "", numbers: [], auth_username: "", auth_password: "" });
            setFormInputs(prev => ({ ...prev, outboundNumbers: "" }));
            fetchTrunks();
        } catch (err) {
            toast({ description: "Failed to create outbound trunk", variant: "destructive" });
        }
    };

    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; name?: string } | null>(null);

    const confirmDelete = (id?: string, name?: string) => {
        if (!id) return;
        setDeleteTarget({ id, name });
        setIsDeleteModalOpen(true);
    };

    const performDelete = async () => {
        if (!deleteTarget) return;
        setIsDeleteModalOpen(false);
        try {
            const token = localStorage.getItem("authToken");
            const response = await fetch(`${API_BASE}/sip/${deleteTarget.id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` }
            });

            if (!response.ok) throw new Error("Failed to delete trunk");
            toast({ description: "Trunk deleted", variant: "success" });
            setDeleteTarget(null);
            fetchTrunks();
        } catch (err) {
            toast({ description: err instanceof Error ? err.message : "Failed to delete trunk", variant: "destructive" });
        }
    };

    const handleEditInbound = (trunk: InboundTrunk) => {
        setEditingTrunk(trunk);
        setNewInbound({
            name: trunk.name,
            numbers: trunk.numbers || [],
            allowed_addresses: trunk.allowed_addresses || [],
            allowed_numbers: trunk.allowed_numbers || []
        });
        setFormInputs(prev => ({
            ...prev,
            inboundNumbers: (trunk.numbers || []).join(", "),
            inboundAllowedAddresses: (trunk.allowed_addresses || []).join(", "),
            inboundAllowedNumbers: (trunk.allowed_numbers || []).join(", ")
        }));
        setIsEditInboundModalOpen(true);
    };

    const handleEditOutbound = (trunk: OutboundTrunk) => {
        setEditingTrunk(trunk);
        setNewOutbound({
            name: trunk.name || trunk.metadata?.name || "",
            address: trunk.address || trunk.metadata?.address || "",
            numbers: trunk.numbers || trunk.metadata?.numbers || [],
            auth_username: trunk.auth_username || trunk.metadata?.authUsername || "",
            auth_password: ""
        });
        setFormInputs(prev => ({
            ...prev,
            outboundNumbers: (trunk.numbers || trunk.metadata?.numbers || []).join(", ")
        }));
        setIsEditOutboundModalOpen(true);
    };

    const handleUpdateInbound = async () => {
        if (!editingTrunk?.id) return;
        try {
            const token = localStorage.getItem("authToken");
            const response = await fetch(`${API_BASE}/sip/inbound/${editingTrunk.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...newInbound,
                    numbers: formInputs.inboundNumbers.split(",").map(s => s.trim()).filter(Boolean),
                    allowed_addresses: formInputs.inboundAllowedAddresses.split(",").map(s => s.trim()).filter(Boolean),
                    allowed_numbers: formInputs.inboundAllowedNumbers.split(",").map(s => s.trim()).filter(Boolean)
                })
            });

            if (!response.ok) throw new Error("Failed to update inbound trunk");

            toast({ description: "Trunk updated successfully" });
            setIsEditInboundModalOpen(false);
            setEditingTrunk(null);
            setNewInbound({ name: "", numbers: [], allowed_addresses: [], allowed_numbers: [] });
            setFormInputs(prev => ({ ...prev, inboundNumbers: "", inboundAllowedAddresses: "", inboundAllowedNumbers: "" }));
            fetchTrunks();
        } catch (err) {
            toast({ description: "Failed to update inbound trunk", variant: "destructive" });
        }
    };

    const handleUpdateOutbound = async () => {
        if (!editingTrunk?.id) return;
        try {
            const token = localStorage.getItem("authToken");
            const response = await fetch(`${API_BASE}/sip/outbound/${editingTrunk.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...newOutbound,
                    numbers: formInputs.outboundNumbers.split(",").map(s => s.trim()).filter(Boolean)
                })
            });

            if (!response.ok) throw new Error("Failed to update outbound trunk");

            toast({ description: "Trunk updated successfully" });
            setIsEditOutboundModalOpen(false);
            setEditingTrunk(null);
            setNewOutbound({ name: "", address: "", numbers: [], auth_username: "", auth_password: "" });
            setFormInputs(prev => ({ ...prev, outboundNumbers: "" }));
            fetchTrunks();
        } catch (err) {
            toast({ description: "Failed to update outbound trunk", variant: "destructive" });
        }
    }; 

    return (
        <div className="flex flex-col h-full w-full flex-1 rounded-md bg-white px-5 py-4 shadow-sm border border-slate-200">
            <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                    <Server className="w-5 h-5 text-slate-500" />
                    <h1 className="text-xl font-semibold text-slate-900">SIP Trunks</h1>
                </div>
                <div>
                    {activeTab === "inbound" ? (
                        <Dialog open={isInboundModalOpen} onOpenChange={setIsInboundModalOpen}>
                            <DialogTrigger asChild>
                                <Button className="flex items-center gap-2">
                                    <Plus className="w-4 h-4" /> Create Inbound Trunk
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Create Inbound Trunk</DialogTitle>
                                </DialogHeader>
                                <div className="grid gap-4 py-4">
                                    <div className="grid gap-2">
                                        <Label>Name</Label>
                                        <Input
                                            value={newInbound.name}
                                            onChange={(e) => setNewInbound({ ...newInbound, name: e.target.value })}
                                            placeholder="My Inbound Trunk"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>Numbers (comma separated)</Label>
                                        <Input
                                            value={formInputs.inboundNumbers}
                                            onChange={(e) => setFormInputs({ ...formInputs, inboundNumbers: e.target.value })}
                                            placeholder="+1234567890, +0987654321"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>Allowed Addresses (comma separated)</Label>
                                        <Input
                                            value={formInputs.inboundAllowedAddresses}
                                            onChange={(e) => setFormInputs({ ...formInputs, inboundAllowedAddresses: e.target.value })}
                                            placeholder="1.2.3.4, 5.6.7.8"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>Allowed Numbers (comma separated)</Label>
                                        <Input
                                            value={formInputs.inboundAllowedNumbers}
                                            onChange={(e) => setFormInputs({ ...formInputs, inboundAllowedNumbers: e.target.value })}
                                            placeholder="+1987654321"
                                        />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button onClick={handleCreateInbound}>Create</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    ) : (
                        <Dialog open={isOutboundModalOpen} onOpenChange={setIsOutboundModalOpen}>
                            <DialogTrigger asChild>
                                <Button className="flex items-center gap-2">
                                    <Plus className="w-4 h-4" /> Create Outbound Trunk
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Create Outbound Trunk</DialogTitle>
                                </DialogHeader>
                                <div className="grid gap-4 py-4">
                                    <div className="grid gap-2">
                                        <Label>Name</Label>
                                        <Input
                                            value={newOutbound.name}
                                            onChange={(e) => setNewOutbound({ ...newOutbound, name: e.target.value })}
                                            placeholder="My Outbound Trunk"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>Address</Label>
                                        <Input
                                            value={newOutbound.address}
                                            onChange={(e) => setNewOutbound({ ...newOutbound, address: e.target.value })}
                                            placeholder="sip.example.com"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>Numbers (comma separated)</Label>
                                        <Input
                                            value={formInputs.outboundNumbers}
                                            onChange={(e) => setFormInputs({ ...formInputs, outboundNumbers: e.target.value })}
                                            placeholder="+1234567890"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>Auth Username</Label>
                                        <Input
                                            value={newOutbound.auth_username}
                                            onChange={(e) => setNewOutbound({ ...newOutbound, auth_username: e.target.value })}
                                            placeholder="myuser"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>Auth Password</Label>
                                        <Input
                                            type="password"
                                            value={newOutbound.auth_password}
                                            onChange={(e) => setNewOutbound({ ...newOutbound, auth_password: e.target.value })}
                                            placeholder="mypassword"
                                        />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button onClick={handleCreateOutbound}>Create</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    )}
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "outbound" | "inbound")} className="w-full">
                <TabsList className="mb-4">
                    <TabsTrigger value="outbound">Outbound Trunks</TabsTrigger>
                    <TabsTrigger value="inbound">Inbound Trunks</TabsTrigger>
                </TabsList>

                <TabsContent value="inbound">
                    <Card>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Name</TableHead>
                                        <TableHead>Numbers</TableHead>
                                        <TableHead>Allowed Addresses</TableHead>
                                        <TableHead>Allowed Numbers</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {loading ? (
                                        <TableRow>
                                            <TableCell colSpan={5} className="text-center h-24">Loading...</TableCell>
                                        </TableRow>
                                    ) : inboundTrunks.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={5} className="text-center h-24 text-slate-500">No inbound trunks found</TableCell>
                                        </TableRow>
                                    ) : (
                                        inboundTrunks.map((trunk) => (
                                            <TableRow key={trunk.id}>
                                                <TableCell className="font-medium">{trunk.name}</TableCell>
                                                <TableCell>{trunk.numbers?.join(", ") || "-"}</TableCell>
                                                <TableCell>{trunk.allowed_addresses?.join(", ") || "-"}</TableCell>
                                                <TableCell>{trunk.allowed_numbers?.join(", ") || "-"}</TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex justify-end gap-2">
                                                        <Button size="icon" onClick={() => handleEditInbound(trunk)}>
                                                            <Edit className="w-4 h-4 text-blue-500" />
                                                        </Button>
                                                        <Button size="icon" onClick={() => confirmDelete(trunk.id, trunk.name)}>
                                                            <Trash2 className="w-4 h-4 text-red-500" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="outbound">
                    <Card>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="whitespace-nowrap">Name</TableHead>
                                            <TableHead className="whitespace-nowrap">Address</TableHead>
                                            <TableHead className="whitespace-nowrap">Numbers</TableHead>
                                            <TableHead className="whitespace-nowrap">Auth Username</TableHead>
                                            <TableHead className="whitespace-nowrap">Transport</TableHead>
                                            <TableHead className="whitespace-nowrap">Trunk ID</TableHead>
                                            <TableHead className="whitespace-nowrap">Encryption</TableHead>
                                            <TableHead className="text-right whitespace-nowrap">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {loading ? (
                                            <TableRow>
                                                <TableCell colSpan={9} className="text-center h-24">Loading...</TableCell>
                                            </TableRow>
                                        ) : outboundTrunks.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={9} className="text-center h-24 text-slate-500">No outbound trunks found</TableCell>
                                            </TableRow>
                                        ) : (
                                            outboundTrunks.map((trunk) => {
                                                const metadata = trunk.metadata || {};
                                                return (
                                                    <TableRow key={trunk.id}>
                                                        <TableCell className="font-medium whitespace-nowrap">{trunk.name || metadata.name || "-"}</TableCell>
                                                        <TableCell className="whitespace-nowrap">{trunk.address || metadata.address || "-"}</TableCell>
                                                        <TableCell className="whitespace-nowrap">{trunk.numbers?.join(", ") || metadata.numbers?.join(", ") || "-"}</TableCell>
                                                        <TableCell className="whitespace-nowrap">{trunk.auth_username || metadata.authUsername || "-"}</TableCell>
                                                        <TableCell className="whitespace-nowrap">{metadata.transport || "-"}</TableCell>
                                                        <TableCell className="whitespace-nowrap">{metadata.sipTrunkId || "-"}</TableCell>
                                                        <TableCell className="whitespace-nowrap">{metadata.mediaEncryption || "-"}</TableCell>
                                                        <TableCell className="text-right whitespace-nowrap">
                                                            <div className="flex justify-end gap-2">
                                                                <Button size="icon" onClick={() => handleEditOutbound(trunk)}>
                                                                    <Edit className="w-4 h-4 text-blue-500" />
                                                                </Button>
                                                                <Button size="icon" onClick={() => confirmDelete(trunk.id, trunk.name || metadata.name)}>
                                                                    <Trash2 className="w-4 h-4 text-red-500" />
                                                                </Button>
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* Edit Inbound Trunk Modal */}
            <Dialog open={isEditInboundModalOpen} onOpenChange={setIsEditInboundModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Inbound Trunk</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label>Name</Label>
                            <Input
                                value={newInbound.name}
                                onChange={(e) => setNewInbound({ ...newInbound, name: e.target.value })}
                                placeholder="My Inbound Trunk"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label>Numbers (comma separated)</Label>
                            <Input
                                value={formInputs.inboundNumbers}
                                onChange={(e) => setFormInputs({ ...formInputs, inboundNumbers: e.target.value })}
                                placeholder="+1234567890, +0987654321"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label>Allowed Addresses (comma separated)</Label>
                            <Input
                                value={formInputs.inboundAllowedAddresses}
                                onChange={(e) => setFormInputs({ ...formInputs, inboundAllowedAddresses: e.target.value })}
                                placeholder="1.2.3.4, 5.6.7.8"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label>Allowed Numbers (comma separated)</Label>
                            <Input
                                value={formInputs.inboundAllowedNumbers}
                                onChange={(e) => setFormInputs({ ...formInputs, inboundAllowedNumbers: e.target.value })}
                                placeholder="+1987654321"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsEditInboundModalOpen(false)}>Cancel</Button>
                        <Button onClick={handleUpdateInbound}>Update</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit Outbound Trunk Modal */}
            <Dialog open={isEditOutboundModalOpen} onOpenChange={setIsEditOutboundModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Outbound Trunk</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label>Name</Label>
                            <Input
                                value={newOutbound.name}
                                onChange={(e) => setNewOutbound({ ...newOutbound, name: e.target.value })}
                                placeholder="My Outbound Trunk"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label>Address</Label>
                            <Input
                                value={newOutbound.address}
                                onChange={(e) => setNewOutbound({ ...newOutbound, address: e.target.value })}
                                placeholder="sip.example.com"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label>Numbers (comma separated)</Label>
                            <Input
                                value={formInputs.outboundNumbers}
                                onChange={(e) => setFormInputs({ ...formInputs, outboundNumbers: e.target.value })}
                                placeholder="+1234567890"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label>Auth Username</Label>
                            <Input
                                value={newOutbound.auth_username}
                                onChange={(e) => setNewOutbound({ ...newOutbound, auth_username: e.target.value })}
                                placeholder="myuser"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label>Auth Password</Label>
                            <Input
                                type="password"
                                value={newOutbound.auth_password}
                                onChange={(e) => setNewOutbound({ ...newOutbound, auth_password: e.target.value })}
                                placeholder="Leave blank to keep current password"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsEditOutboundModalOpen(false)}>Cancel</Button>
                        <Button onClick={handleUpdateOutbound}>Update</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Confirm Delete</DialogTitle>
                    </DialogHeader>
                    <div className="py-2">
                        <p>Are you sure you want to delete trunk <strong>{deleteTarget?.name ?? deleteTarget?.id}</strong>? This action cannot be undone.</p>
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => { setIsDeleteModalOpen(false); setDeleteTarget(null); }}>Cancel</Button>
                        <Button variant="destructive" onClick={performDelete}>Delete</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
