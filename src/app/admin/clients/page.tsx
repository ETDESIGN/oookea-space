"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation } from "convex/react";
import { ProtectedRoute, useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Users,
  Search,
  Plus,
  Eye,
  Pencil,
  Power,
  PowerOff,
  Building2,
  Mail,
  Trash2,
  KeyRound,
} from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

// ─── Component ──────────────────────────────────────────────────

export default function ClientsManagementPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newClient, setNewClient] = useState({
    name: "",
    email: "",
    password: "",
    company: "",
  });
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editClient, setEditClient] = useState<{ id: string; name: string; email: string; company: string; phone: string; contactName: string; billingAddress: string; taxId: string; website: string } | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [resetPwDialogOpen, setResetPwDialogOpen] = useState(false);
  const [resetPwTarget, setResetPwTarget] = useState<{ id: string; name: string } | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const clients = useQuery(api.projects.listClients, { token: (typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : ""), });
  const projects = useQuery(api.projects.listProjects, { token: (typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : ""), });
  const health = useQuery(api.clients.clientHealth, { token: (typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : ""), });
  const healthMap = new Map((health ?? []).map((h) => [h.id, h]));
  const createClient = useMutation(api.projects.createClient);
  const updateClient = useMutation(api.projects.updateClient);
  const deleteClientMutation = useMutation(api.projects.deleteClient);
  const resetClientPassword = useMutation(api.projects.resetClientPassword);

  useEffect(() => {
    if (user && user.role !== "admin") {
      router.replace("/dashboard");
    }
  }, [user, router]);

  if (!user || user.role !== "admin") {
    return (
      <ProtectedRoute>
        <AppLayout>
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        </AppLayout>
      </ProtectedRoute>
    );
  }

  const isLoading = clients === undefined;

  // Build project count map
  const projectCountMap = new Map<string, number>();
  if (projects) {
    for (const p of projects) {
      const cid = p.clientId;
      projectCountMap.set(cid, (projectCountMap.get(cid) || 0) + 1);
    }
  }

  const filteredClients = (clients ?? []).filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      (c.company ?? "").toLowerCase().includes(search.toLowerCase());
    const matchesFilter =
      filter === "all" || c.status === filter;
    return matchesSearch && matchesFilter;
  });

  const activeCount = (clients ?? []).filter((c) => c.status === "active").length;
  const inactiveCount = (clients ?? []).filter((c) => c.status === "inactive").length;

  const toggleStatus = async (clientId: string, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    await updateClient({ token: (typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : ""), 
      id: clientId as Id<"users">,
      status: newStatus as "active" | "inactive",
    });
  };

  const handleAddClient = async () => {
    if (!newClient.name || !newClient.email) return;
    await createClient({
      token: (typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : ""),
      name: newClient.name,
      email: newClient.email,
      password: newClient.password || "Welcome1!",
      company: newClient.company || undefined,
    });
    setNewClient({ name: "", email: "", password: "", company: "" });
    setDialogOpen(false);
  };

  const handleEditClient = async () => {
    if (!editClient || !editClient.name || !editClient.email) return;
    await updateClient({ token: (typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : ""), 
      id: editClient.id as Id<"users">,
      name: editClient.name,
      email: editClient.email,
      company: editClient.company || undefined,
      phone: editClient.phone || undefined,
      contactName: editClient.contactName || undefined,
      billingAddress: editClient.billingAddress || undefined,
      taxId: editClient.taxId || undefined,
      website: editClient.website || undefined,
    });
    setEditDialogOpen(false);
    setEditClient(null);
  };

  const handleDeleteClient = async () => {
    if (!deleteTarget) return;
    await deleteClientMutation({ token: (typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : ""),  id: deleteTarget.id as Id<"users"> });
    setDeleteDialogOpen(false);
    setDeleteTarget(null);
  };

  const handleResetPassword = async () => {
    if (!resetPwTarget || !newPassword || newPassword.length < 6) return;
    await resetClientPassword({ token: (typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : ""),  id: resetPwTarget.id as Id<"users">, newPassword });
    setResetPwDialogOpen(false);
    setResetPwTarget(null);
    setNewPassword("");
  };

  const openEditDialog = (client: { _id: string; name: string; email: string; company?: string; phone?: string; contactName?: string; billingAddress?: string; taxId?: string; website?: string }) => {
    setEditClient({
      id: client._id,
      name: client.name,
      email: client.email,
      company: client.company ?? "",
      phone: client.phone ?? "",
      contactName: client.contactName ?? "",
      billingAddress: client.billingAddress ?? "",
      taxId: client.taxId ?? "",
      website: client.website ?? "",
    });
    setEditDialogOpen(true);
  };

  return (
    <ProtectedRoute>
      <AppLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                Client Management
              </h1>
              <p className="mt-1 text-muted-foreground">
                Manage all portal clients, their projects, and access.
              </p>
            </div>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger className="bg-primary hover:bg-primary/90 text-white gap-2 inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium">
                <Plus className="h-4 w-4" />
                Add Client
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="text-foreground">Add New Client</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="client-name">Full Name</Label>
                    <Input
                      id="client-name"
                      placeholder="John Doe"
                      value={newClient.name}
                      onChange={(e) =>
                        setNewClient((p) => ({ ...p, name: e.target.value }))
                      }
                      className="border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="client-email">Email</Label>
                    <Input
                      id="client-email"
                      type="email"
                      placeholder="john@example.com"
                      value={newClient.email}
                      onChange={(e) =>
                        setNewClient((p) => ({ ...p, email: e.target.value }))
                      }
                      className="border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="client-password">Password</Label>
                    <Input
                      id="client-password"
                      type="password"
                      placeholder="••••••••"
                      value={newClient.password}
                      onChange={(e) =>
                        setNewClient((p) => ({ ...p, password: e.target.value }))
                      }
                      className="border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="client-company">Company</Label>
                    <Input
                      id="client-company"
                      placeholder="Acme Corp"
                      value={newClient.company}
                      onChange={(e) =>
                        setNewClient((p) => ({ ...p, company: e.target.value }))
                      }
                      className="border-border"
                    />
                  </div>
                </div>
                <DialogFooter className="gap-2">
                  <DialogClose className="inline-flex items-center justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-background">
                    Cancel
                  </DialogClose>
                  <Button
                    className="bg-primary hover:bg-primary/90 text-white"
                    onClick={handleAddClient}
                    disabled={!newClient.name || !newClient.email}
                  >
                    Create Client
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {/* Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="border-border bg-card shadow-sm">
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Clients</p>
                  <p className="text-xl font-bold text-foreground">{clients?.length ?? "—"}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-border bg-card shadow-sm">
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#22C55E]/10">
                  <Power className="h-5 w-5 text-[#22C55E]" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Active</p>
                  <p className="text-xl font-bold text-foreground">{activeCount}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-border bg-card shadow-sm">
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#94A3B8]/10">
                  <PowerOff className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Inactive</p>
                  <p className="text-xl font-bold text-foreground">{inactiveCount}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Search + Filter Tabs */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <Tabs value={filter} onValueChange={setFilter}>
              <TabsList className="bg-muted">
                <TabsTrigger
                  value="all"
                  className="data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm"
                >
                  All
                </TabsTrigger>
                <TabsTrigger
                  value="active"
                  className="data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm"
                >
                  Active
                </TabsTrigger>
                <TabsTrigger
                  value="inactive"
                  className="data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm"
                >
                  Inactive
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search clients…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 w-64 pl-9 border-border bg-card"
              />
            </div>
          </div>

          {/* Client Table */}
          <Card className="border-border bg-card shadow-sm">
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex justify-center py-16">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
              ) : filteredClients.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                    <Search className="h-7 w-7 text-muted-foreground" />
                  </div>
                  <p className="text-lg font-medium text-foreground">
                    No clients found
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Try adjusting your search or filters.
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead className="hidden md:table-cell">Email</TableHead>
                      <TableHead className="hidden sm:table-cell">Company</TableHead>
                      <TableHead className="text-center">Projects</TableHead>
                      <TableHead className="text-center">Health</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredClients.map((client) => {
                      const pCount = projectCountMap.get(client._id) ?? 0;
                      return (
                        <TableRow key={client._id} className="group">
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                                {client.name
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")
                                  .slice(0, 2)}
                              </div>
                              <span className="font-medium text-foreground">
                                {client.name}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            <span className="flex items-center gap-1.5 text-muted-foreground">
                              <Mail className="h-3.5 w-3.5" />
                              {client.email}
                            </span>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            <span className="flex items-center gap-1.5 text-muted-foreground">
                              <Building2 className="h-3.5 w-3.5" />
                              {client.company || "—"}
                            </span>
                          </TableCell>
                          <TableCell className="text-center font-medium text-foreground">
                            {pCount}
                          </TableCell>
                          <TableCell className="text-center">
                            {(() => {
                              const h = healthMap.get(client._id);
                              if (!h) return <span className="text-xs text-muted-foreground">—</span>;
                              const meta =
                                h.health === "red"
                                  ? { dot: "bg-[#EF4444]", label: `${h.daysQuiet}d quiet` }
                                  : h.health === "yellow"
                                    ? { dot: "bg-[#F59E0B]", label: `${h.daysQuiet}d quiet` }
                                    : { dot: "bg-[#22C55E]", label: `${h.daysQuiet}d` };
                              return (
                                <span
                                  className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
                                  title={
                                    `${h.daysQuiet} days since last contact` +
                                    (h.overdueInvoices ? ` · ${h.overdueInvoices} overdue` : "") +
                                    (h.openCommitments ? ` · ${h.openCommitments} open commitments` : "")
                                  }
                                >
                                  <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                                  {meta.label}
                                </span>
                              );
                            })()}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge
                              className={`rounded-full border-0 ${
                                client.status === "active"
                                  ? "bg-[#22C55E]/10 text-[#22C55E]"
                                  : "bg-[#94A3B8]/10 text-muted-foreground"
                              }`}
                            >
                              {client.status === "active" ? "Active" : "Inactive"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Link href={`/admin/clients/${client._id}`}>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-primary"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </Link>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-primary"
                                onClick={() => openEditDialog(client)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-primary"
                                onClick={() => { setResetPwTarget({ id: client._id, name: client.name }); setResetPwDialogOpen(true); }}
                                title="Reset Password"
                              >
                                <KeyRound className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => { setDeleteTarget({ id: client._id, name: client.name }); setDeleteDialogOpen(true); }}
                                title="Delete Client"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className={`h-8 w-8 ${
                                  client.status === "active"
                                    ? "text-muted-foreground hover:text-destructive"
                                    : "text-[#22C55E] hover:text-[#22C55E]"
                                }`}
                                onClick={() => toggleStatus(client._id, client.status)}
                                title={
                                  client.status === "active"
                                    ? "Deactivate"
                                    : "Activate"
                                }
                              >
                                {client.status === "active" ? (
                                  <PowerOff className="h-4 w-4" />
                                ) : (
                                  <Power className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
          {/* Edit Client Dialog */}
          <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
            <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-foreground">Edit Client</DialogTitle>
              </DialogHeader>
              {editClient && (
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-name">Full Name</Label>
                    <Input
                      id="edit-name"
                      value={editClient.name}
                      onChange={(e) => setEditClient((p) => p ? { ...p, name: e.target.value } : p)}
                      className="border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-email">Email</Label>
                    <Input
                      id="edit-email"
                      type="email"
                      value={editClient.email}
                      onChange={(e) => setEditClient((p) => p ? { ...p, email: e.target.value } : p)}
                      className="border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-company">Company</Label>
                    <Input
                      id="edit-company"
                      value={editClient.company}
                      onChange={(e) => setEditClient((p) => p ? { ...p, company: e.target.value } : p)}
                      className="border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-phone">Phone</Label>
                    <Input
                      id="edit-phone"
                      value={editClient.phone}
                      onChange={(e) => setEditClient((p) => p ? { ...p, phone: e.target.value } : p)}
                      className="border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-contact">Billing Contact</Label>
                    <Input
                      id="edit-contact"
                      placeholder="e.g. Pierre Le Borgne — CEO"
                      value={editClient.contactName}
                      onChange={(e) => setEditClient((p) => p ? { ...p, contactName: e.target.value } : p)}
                      className="border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-address">Billing Address</Label>
                    <textarea
                      id="edit-address"
                      rows={4}
                      placeholder={"Street\nCity, Postal code\nCountry"}
                      value={editClient.billingAddress}
                      onChange={(e) => setEditClient((p) => p ? { ...p, billingAddress: e.target.value } : p)}
                      className="flex w-full rounded-lg border border-input bg-card px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit-tax">Tax / VAT ID</Label>
                      <Input
                        id="edit-tax"
                        value={editClient.taxId}
                        onChange={(e) => setEditClient((p) => p ? { ...p, taxId: e.target.value } : p)}
                        className="border-border"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="edit-web">Website</Label>
                      <Input
                        id="edit-web"
                        value={editClient.website}
                        onChange={(e) => setEditClient((p) => p ? { ...p, website: e.target.value } : p)}
                        className="border-border"
                      />
                    </div>
                  </div>
                </div>
              )}
              <DialogFooter className="gap-2">
                <DialogClose className="inline-flex items-center justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-background">
                  Cancel
                </DialogClose>
                <Button
                  className="bg-primary hover:bg-primary/90 text-white"
                  onClick={handleEditClient}
                  disabled={!editClient?.name || !editClient?.email}
                >
                  Save Changes
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Reset Password Dialog */}
          <Dialog open={resetPwDialogOpen} onOpenChange={setResetPwDialogOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="text-foreground">Reset Password</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <p className="text-sm text-muted-foreground">
                  Set a new password for <span className="font-medium text-foreground">{resetPwTarget?.name}</span>
                </p>
                <div className="space-y-2">
                  <Label htmlFor="reset-password">New Password</Label>
                  <Input
                    id="reset-password"
                    type="password"
                    placeholder="Minimum 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="border-border"
                  />
                </div>
              </div>
              <DialogFooter className="gap-2">
                <DialogClose className="inline-flex items-center justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-background">
                  Cancel
                </DialogClose>
                <Button
                  className="bg-primary hover:bg-primary/90 text-white"
                  onClick={handleResetPassword}
                  disabled={!newPassword || newPassword.length < 6}
                >
                  Reset Password
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Delete Client Dialog */}
          <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="text-foreground">Delete Client</DialogTitle>
              </DialogHeader>
              <div className="py-4">
                <p className="text-sm text-muted-foreground">
                  Are you sure you want to delete <span className="font-medium text-foreground">{deleteTarget?.name}</span>? This will permanently remove the client and all their projects, invoices, files, messages, and modules. This action cannot be undone.
                </p>
              </div>
              <DialogFooter className="gap-2">
                <DialogClose className="inline-flex items-center justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-background">
                  Cancel
                </DialogClose>
                <Button
                  variant="destructive"
                  onClick={handleDeleteClient}
                >
                  Delete Client
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </AppLayout>
    </ProtectedRoute>
  );
}
