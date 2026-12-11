"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { apiClient } from "@/lib/api/client";
import { User, RoleName, ApiResponse } from "@/types/auth";
import {
  Users as UsersIcon,
  CheckCircle2,
  AlertCircle,
  Shield,
  UserCheck,
  ShieldAlert,
  ChevronDown,
  Plus,
  X,
  Pencil,
  PowerOff,
} from "lucide-react";
import { AdminPageToolbar } from "@/components/admin/AdminPageToolbar";
import { AdminTablePagination } from "@/components/admin/AdminTablePagination";
import { exportToCsv } from "@/lib/utils/exportCsv";

function extractErrorMessage(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr.response?.data?.message || fallback;
}

export default function UsersManagementPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"table" | "board" | "list">("table");

  // Selection
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Pagination State - Default 20
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);

  // Create / Edit Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedRole, setSelectedRole] = useState<RoleName>("ROLE_STUDENT");
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Deactivate Confirmation Modal State
  const [deactivateTargets, setDeactivateTargets] = useState<User[]>([]);
  const [isDeactivating, setIsDeactivating] = useState(false);

  // Feedback
  const [modalError, setModalError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiClient.get<ApiResponse<{ content: User[] }>>("/users", {
        params: {
          search: search.trim() || undefined,
          role: roleFilter || undefined,
          size: 200, // Fetch up to 200 to allow smooth client-side pagination with 20/50 sizing
        },
      });
      if (res.data.success) {
        const fetched = res.data.data.content;
        setUsers(fetched);
        setSelectedIds((prev) => prev.filter((id) => fetched.some((u) => u.id === id)));
      }
    } catch (err) {
      console.error(err);
      setPageError(extractErrorMessage(err, "Failed to load users"));
    } finally {
      setIsLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const openCreateModal = () => {
    setEditingUser(null);
    setFirstName("");
    setLastName("");
    setEmail("");
    setPassword("");
    setPhone("");
    setSelectedRole("ROLE_STUDENT");
    setIsActive(true);
    setModalError(null);
    setShowModal(true);
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setFirstName(user.firstName);
    setLastName(user.lastName);
    setEmail(user.email);
    setPassword("");
    setPhone(user.phone || "");
    setSelectedRole(user.roles[0] || "ROLE_STUDENT");
    setIsActive(user.isActive);
    setModalError(null);
    setShowModal(true);
  };

  const closeFormModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setModalError(null);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setPageError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      if (editingUser) {
        const res = await apiClient.put<ApiResponse<User>>(`/users/${editingUser.id}`, {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          isActive,
          roles: [selectedRole],
        });
        if (res.data.success) {
          setSuccess(`User ${firstName.trim()} ${lastName.trim()} updated successfully.`);
          closeFormModal();
          await fetchUsers();
        }
      } else {
        const res = await apiClient.post<ApiResponse<User>>("/users", {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
          roles: [selectedRole],
        });
        if (res.data.success) {
          setSuccess(`User ${firstName.trim()} ${lastName.trim()} created successfully.`);
          closeFormModal();
          await fetchUsers();
        }
      }
    } catch (err) {
      setModalError(
        extractErrorMessage(err, editingUser ? "Failed to update user" : "Failed to create user")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDeactivate = async () => {
    const activeTargets = deactivateTargets.filter((u) => u.isActive);
    if (activeTargets.length === 0) {
      setDeactivateTargets([]);
      return;
    }

    setPageError(null);
    setSuccess(null);
    setIsDeactivating(true);

    try {
      await Promise.all(activeTargets.map((u) => apiClient.patch(`/users/${u.id}/deactivate`)));
      setSuccess(
        activeTargets.length === 1
          ? `User ${activeTargets[0].firstName} ${activeTargets[0].lastName} deactivated successfully.`
          : `${activeTargets.length} users deactivated successfully.`
      );
      setDeactivateTargets([]);
      setSelectedIds([]);
      await fetchUsers();
    } catch (err) {
      setPageError(extractErrorMessage(err, "Failed to deactivate user(s)"));
      setDeactivateTargets([]);
    } finally {
      setIsDeactivating(false);
    }
  };

  // Filtered by search and status
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch =
        search === "" ||
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase()) ||
        (u.phone && u.phone.includes(search));

      const matchesStatus =
        statusFilter === "" ||
        (statusFilter === "active" && u.isActive) ||
        (statusFilter === "disabled" && !u.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [users, search, statusFilter]);

  // Paginated slice
  const paginatedUsers = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredUsers.slice(startIndex, startIndex + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredUsers.length / pageSize) || 1;

  const selectedUsers = useMemo(
    () => users.filter((u) => selectedIds.includes(u.id)),
    [users, selectedIds]
  );

  const activeSelectedUsers = useMemo(
    () => selectedUsers.filter((u) => u.isActive),
    [selectedUsers]
  );

  // Toggle selection
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(paginatedUsers.map((u) => u.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExport = () => {
    exportToCsv(
      "users_export",
      filteredUsers.map((u) => ({
        ID: u.id,
        Name: `${u.firstName} ${u.lastName}`,
        Email: u.email,
        Phone: u.phone || "N/A",
        Roles: u.roles.join(", "),
        Status: u.isActive ? "Active" : "Disabled",
      })),
      [
        { key: "ID", label: "ID" },
        { key: "Name", label: "Full Name" },
        { key: "Email", label: "Email Address" },
        { key: "Phone", label: "Phone" },
        { key: "Roles", label: "Assigned Roles" },
        { key: "Status", label: "Account Status" },
      ]
    );
  };

  const getBadgeVariant = (roles: RoleName[]) => {
    if (roles.includes("ROLE_ADMIN")) return "admin";
    if (roles.includes("ROLE_EXAM_OFFICER")) return "officer";
    if (roles.includes("ROLE_INSTRUCTOR")) return "instructor";
    if (roles.includes("ROLE_STUDENT")) return "student";
    return "secondary";
  };

  const formatRole = (roles: RoleName[]) => {
    return roles.map((r) => r.replace("ROLE_", "")).join(", ");
  };

  const cornerSelectionActions =
    selectedUsers.length > 0 ? (
      <div className="inline-flex items-center gap-1.5 bg-blue-50/80 border border-blue-200 rounded-lg px-2 py-1">
        <span className="text-[11px] font-semibold text-blue-800 px-1">
          {selectedUsers.length} selected
        </span>
        {selectedUsers.length === 1 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openEditModal(selectedUsers[0])}
            title="Edit selected user"
            aria-label="Edit selected user"
            className="h-7 w-7 p-0 bg-white border-blue-200 text-blue-700 hover:bg-blue-100"
          >
            <Pencil className="w-3.5 h-3.5" />
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={activeSelectedUsers.length === 0}
          onClick={() => setDeactivateTargets(activeSelectedUsers)}
          title={
            activeSelectedUsers.length === 0
              ? "Selected user(s) already deactivated"
              : selectedUsers.length === 1
                ? "Deactivate selected user"
                : `Deactivate ${activeSelectedUsers.length} selected users`
          }
          aria-label="Deactivate selected user(s)"
          className="h-7 px-2 bg-white border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-45 gap-1"
        >
          <PowerOff className="w-3.5 h-3.5" />
          {selectedUsers.length > 1 && (
            <span className="text-[11px] font-semibold">({activeSelectedUsers.length})</span>
          )}
        </Button>
        <button
          type="button"
          onClick={() => setSelectedIds([])}
          title="Clear selection"
          aria-label="Clear selection"
          className="p-0.5 text-blue-600 hover:text-blue-900"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    ) : null;

  return (
    <DashboardShell allowedRoles={["ROLE_ADMIN"]}>
      <div className="space-y-5">
        {/* Header and Controls Toolbar */}
        <AdminPageToolbar
          title="Users"
          subtitle="Manage your team members and their account permissions here."
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setCurrentPage(1);
          }}
          searchPlaceholder="Search users..."
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          primaryActionLabel="Add User"
          onPrimaryAction={openCreateModal}
          onExport={handleExport}
          extraActions={cornerSelectionActions}
          filterChips={
            <>
              {/* Role Filter Pill */}
              <div className="relative inline-flex items-center">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-800 shadow-2xs hover:border-slate-300 transition-colors">
                  <UserCheck className="w-3.5 h-3.5 text-slate-600" />
                  <span>Role:</span>
                  <select
                    value={roleFilter}
                    onChange={(e) => {
                      setRoleFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    aria-label="Filter users by role"
                    className="bg-transparent text-slate-900 font-semibold focus:outline-none cursor-pointer pr-1"
                  >
                    <option value="">All Roles</option>
                    <option value="ROLE_ADMIN">Administrator</option>
                    <option value="ROLE_EXAM_OFFICER">Exam Officer</option>
                    <option value="ROLE_INSTRUCTOR">Instructor</option>
                    <option value="ROLE_STUDENT">Student</option>
                  </select>
                  <ChevronDown className="w-3 h-3 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Status Filter Pill */}
              <div className="relative inline-flex items-center">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-800 shadow-2xs hover:border-slate-300 transition-colors">
                  <ShieldAlert className="w-3.5 h-3.5 text-slate-600" />
                  <span>Status:</span>
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    aria-label="Filter users by status"
                    className="bg-transparent text-slate-900 font-semibold focus:outline-none cursor-pointer pr-1"
                  >
                    <option value="">All Statuses</option>
                    <option value="active">Active Only</option>
                    <option value="disabled">Disabled Only</option>
                  </select>
                  <ChevronDown className="w-3 h-3 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Reset Filter */}
              <button
                type="button"
                onClick={() => {
                  if (roleFilter || statusFilter || search) {
                    setRoleFilter("");
                    setStatusFilter("");
                    setSearch("");
                    setCurrentPage(1);
                  }
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1"
              >
                {roleFilter || statusFilter || search ? (
                  <span className="flex items-center gap-1 text-red-600 font-semibold">
                    <X className="w-3 h-3" /> Reset Filters
                  </span>
                ) : (
                  <>
                    <Plus className="w-3 h-3 text-slate-400" />
                    Add filter
                  </>
                )}
              </button>
            </>
          }
        />

        {success && (
          <Alert variant="success" className="bg-emerald-50 border-emerald-200 text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <AlertDescription className="text-emerald-800 font-medium">{success}</AlertDescription>
          </Alert>
        )}

        {pageError && (
          <Alert variant="destructive">
            <AlertCircle className="w-4 h-4" />
            <AlertDescription>{pageError}</AlertDescription>
          </Alert>
        )}

        {/* View Mode Switching: Table, Board, List */}
        {viewMode === "table" ? (
          /* White Background Table Container */
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            {isLoading ? (
              <div className="py-20 text-center text-sm font-medium text-slate-600">
                Loading accounts...
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="py-20 text-center">
                <UsersIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <h3 className="text-sm font-semibold text-slate-800">No users found</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Try adjusting your search query or filters.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse bg-white">
                  <thead>
                    <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      <th className="py-3 px-4 w-10">
                        <input
                          type="checkbox"
                          aria-label="Select all users on this page"
                          checked={
                            paginatedUsers.length > 0 &&
                            paginatedUsers.every((u) => selectedIds.includes(u.id))
                          }
                          onChange={handleSelectAll}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </th>
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Email Address</th>
                      <th className="py-3 px-4">Phone</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {paginatedUsers.map((u) => {
                      const isSelected = selectedIds.includes(u.id);
                      return (
                        <tr
                          key={u.id}
                          onClick={() => handleToggleSelect(u.id)}
                          className={`hover:bg-slate-50/80 transition-colors cursor-pointer ${
                            isSelected ? "bg-blue-50/50" : "bg-white"
                          }`}
                        >
                          <td
                            className="py-3 px-4 w-10"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Select ${u.firstName} ${u.lastName}`}
                              checked={isSelected}
                              onChange={() => handleToggleSelect(u.id)}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-center text-xs font-bold shrink-0">
                              {u.firstName.charAt(0)}
                              {u.lastName.charAt(0)}
                            </div>
                            <div>
                              <div className="text-slate-900 font-semibold leading-tight">
                                {u.firstName} {u.lastName}
                              </div>
                              <div className="text-[11px] text-slate-500 font-normal">
                                ID: #{u.id}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-700 font-mono text-[11px] font-normal">
                            {u.email}
                          </td>
                          <td className="py-3 px-4 text-slate-700 text-sm font-medium">
                            {u.phone || "—"}
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant={getBadgeVariant(u.roles)} className="font-semibold text-[11px]">
                              {formatRole(u.roles)}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            <Badge
                              variant={u.isActive ? "success" : "secondary"}
                              className="font-semibold text-[11px]"
                            >
                              {u.isActive ? "Active" : "Disabled"}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Controls */}
            <AdminTablePagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredUsers.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[20, 50, 100]}
            />
          </div>
        ) : viewMode === "board" ? (
          /* Kanban Board View */
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {(["ROLE_ADMIN", "ROLE_EXAM_OFFICER", "ROLE_INSTRUCTOR", "ROLE_STUDENT"] as RoleName[]).map(
              (role) => {
                const roleUsers = filteredUsers.filter((u) => u.roles.includes(role));
                return (
                  <div key={role} className="bg-slate-50/80 rounded-xl border border-slate-200 p-3 space-y-3">
                    <div className="flex items-center justify-between font-semibold text-xs text-slate-800 pb-2 border-b border-slate-200">
                      <span>{role.replace("ROLE_", "")}</span>
                      <span className="w-5 h-5 rounded-full bg-white border border-slate-200 text-slate-600 flex items-center justify-center text-[10px]">
                        {roleUsers.length}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {roleUsers.map((u) => {
                        const isSelected = selectedIds.includes(u.id);
                        return (
                          <div
                            key={u.id}
                            onClick={() => handleToggleSelect(u.id)}
                            className={`bg-white p-3 rounded-lg border shadow-2xs space-y-2 cursor-pointer transition-colors ${
                              isSelected
                                ? "border-blue-400 ring-1 ring-blue-200 bg-blue-50/30"
                                : "border-slate-200/80 hover:border-slate-300"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                aria-label={`Select ${u.firstName} ${u.lastName}`}
                                checked={isSelected}
                                onClick={(e) => e.stopPropagation()}
                                onChange={() => handleToggleSelect(u.id)}
                                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
                              />
                              <div className="w-7 h-7 rounded-full bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0">
                                {u.firstName.charAt(0)}
                                {u.lastName.charAt(0)}
                              </div>
                              <div className="overflow-hidden">
                                <div className="text-xs font-semibold text-slate-900 truncate">
                                  {u.firstName} {u.lastName}
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono truncate">
                                  {u.email}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {roleUsers.length === 0 && (
                        <div className="py-6 text-center text-xs text-slate-400">No members</div>
                      )}
                    </div>
                  </div>
                );
              }
            )}
          </div>
        ) : (
          /* Compact List View */
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 shadow-xs">
            {paginatedUsers.map((u) => {
              const isSelected = selectedIds.includes(u.id);
              return (
                <div
                  key={u.id}
                  onClick={() => handleToggleSelect(u.id)}
                  className={`p-4 flex items-center justify-between cursor-pointer transition-colors ${
                    isSelected ? "bg-blue-50/40" : "hover:bg-slate-50/60"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${u.firstName} ${u.lastName}`}
                      checked={isSelected}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => handleToggleSelect(u.id)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-800 flex items-center justify-center text-xs font-bold">
                      {u.firstName.charAt(0)}
                      {u.lastName.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">
                        {u.firstName} {u.lastName}
                      </h4>
                      <p className="text-[11px] text-slate-600 font-mono">{u.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={getBadgeVariant(u.roles)}>{formatRole(u.roles)}</Badge>
                    <Badge variant={u.isActive ? "success" : "secondary"}>
                      {u.isActive ? "Active" : "Disabled"}
                    </Badge>
                  </div>
                </div>
              );
            })}
            <AdminTablePagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredUsers.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[20, 50, 100]}
            />
          </div>
        )}

        {/* User Provisioning / Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-blue-600" />
                  {editingUser ? "Update User Account" : "Provision User Account"}
                </h3>
                <button
                  type="button"
                  onClick={closeFormModal}
                  aria-label="Close modal"
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {modalError && (
                <Alert variant="destructive">
                  <AlertCircle className="w-4 h-4" />
                  <AlertDescription>{modalError}</AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleSaveUser} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      First Name
                    </label>
                    <Input
                      placeholder="e.g. John"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Last Name
                    </label>
                    <Input
                      placeholder="e.g. Doe"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Email Address
                  </label>
                  <Input
                    type="email"
                    placeholder="e.g. j.doe@college.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={Boolean(editingUser)}
                    required
                  />
                  {editingUser && (
                    <p className="text-[11px] text-slate-500 mt-1">
                      Email address cannot be changed after account creation.
                    </p>
                  )}
                </div>

                {!editingUser && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Initial Password
                    </label>
                    <Input
                      type="password"
                      placeholder="Minimum 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Phone Number
                    </label>
                    <Input
                      placeholder="+1-555-0199"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Assigned Role
                    </label>
                    <select
                      className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value as RoleName)}
                    >
                      <option value="ROLE_STUDENT">Student</option>
                      <option value="ROLE_INSTRUCTOR">Instructor</option>
                      <option value="ROLE_EXAM_OFFICER">Exam Officer</option>
                      <option value="ROLE_ADMIN">Administrator</option>
                    </select>
                  </div>
                </div>

                {!editingUser && selectedRole === "ROLE_STUDENT" && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-900">
                    Creating a user here provisions login access. To register Student ID, Program, Department, Academic Year, Year Level, and Section in one step, use{" "}
                    <Link href="/admin/students" className="font-semibold underline text-blue-700 hover:text-blue-900">
                      Student Management (/admin/students)
                    </Link>
                    .
                  </div>
                )}

                {!editingUser && selectedRole === "ROLE_INSTRUCTOR" && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-900">
                    Creating a user here provisions login access. To assign Employee ID, Department, and Specialization together, use{" "}
                    <Link href="/admin/instructors" className="font-semibold underline text-blue-700 hover:text-blue-900">
                      Instructor Management (/admin/instructors)
                    </Link>
                    .
                  </div>
                )}

                {editingUser && (
                  <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <span className="text-sm font-medium text-slate-800">
                      Account is Active
                    </span>
                  </label>
                )}

                <div className="flex items-center justify-end gap-3 pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeFormModal}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                  >
                    {isSubmitting
                      ? "Saving..."
                      : editingUser
                        ? "Save Changes"
                        : "Provision Account"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Deactivate Confirmation Modal */}
        {deactivateTargets.length > 0 && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                  <PowerOff className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Deactivate {deactivateTargets.length === 1 ? "User" : "Users"}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {deactivateTargets.length === 1
                      ? `Are you sure you want to deactivate ${deactivateTargets[0].firstName} ${deactivateTargets[0].lastName} (${deactivateTargets[0].email})?`
                      : `Are you sure you want to deactivate ${deactivateTargets.length} selected users?`}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                Deactivated accounts cannot sign in and active refresh tokens are revoked. You
                can reactivate an account later by editing it.
              </p>

              <div className="flex items-center justify-end gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeactivateTargets([])}
                  disabled={isDeactivating}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirmDeactivate}
                  disabled={isDeactivating}
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold"
                >
                  {isDeactivating ? "Deactivating..." : "Deactivate"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
