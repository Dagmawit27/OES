"use client";

import React, { Suspense, useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
  ShieldAlert,
  ChevronDown,
  X,
  Pencil,
  PowerOff,
  KeyRound,
  Copy,
  Check,
  GraduationCap,
  BookOpen,
  Phone,
  Mail,
} from "lucide-react";
import { AdminPageToolbar } from "@/components/admin/AdminPageToolbar";
import { AdminTablePagination } from "@/components/admin/AdminTablePagination";
import { exportToCsv } from "@/lib/utils/exportCsv";
import { toast } from "sonner";

type ManagedUserRole = "ROLE_STUDENT" | "ROLE_INSTRUCTOR";

interface ResetPasswordResult {
  userId: number;
  email: string;
  resetToDefault: boolean;
  temporaryPassword?: string | null;
}

function extractErrorMessage(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr.response?.data?.message || fallback;
}

function UsersManagementContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role");
  const initialRole: ManagedUserRole =
    roleParam === "ROLE_INSTRUCTOR" ? "ROLE_INSTRUCTOR" : "ROLE_STUDENT";

  const [activeRole, setActiveRole] = useState<ManagedUserRole>(initialRole);
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"table" | "board" | "list">("table");

  // Selection & Pagination
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);

  // Create / Edit Modal State (Personal Info Only)
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedRole, setSelectedRole] = useState<RoleName>(initialRole);
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset Password Modal State
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [customPassword, setCustomPassword] = useState("");
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetResult, setResetResult] = useState<ResetPasswordResult | null>(null);
  const [copiedTemp, setCopiedTemp] = useState(false);

  // Deactivate Confirmation Modal State
  const [deactivateTargets, setDeactivateTargets] = useState<User[]>([]);
  const [isDeactivating, setIsDeactivating] = useState(false);

  // Feedback
  const [modalError, setModalError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const nextRole: ManagedUserRole =
      roleParam === "ROLE_INSTRUCTOR" ? "ROLE_INSTRUCTOR" : "ROLE_STUDENT";
    setActiveRole(nextRole);
    setCurrentPage(1);
    setSelectedIds([]);
  }, [roleParam]);

  const handleSwitchRole = (role: ManagedUserRole) => {
    setActiveRole(role);
    setCurrentPage(1);
    setSelectedIds([]);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("oes-users-role-change", { detail: role }));
    }
    router.replace(`/admin/users?role=${role}`);
  };

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setPageError(null);
    try {
      const res = await apiClient.get<ApiResponse<{ content: User[] }>>("/users", {
        params: {
          search: search.trim() || undefined,
          role: activeRole,
          size: 500,
        },
      });
      if (res.data.success) {
        const fetched = res.data.data.content;
        setUsers(fetched);
        setSelectedIds((prev) => prev.filter((id) => fetched.some((u) => u.id === id)));
      }
    } catch (err) {
      setPageError(extractErrorMessage(err, "Failed to load personal user accounts"));
    } finally {
      setIsLoading(false);
    }
  }, [search, activeRole]);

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
    setSelectedRole(activeRole);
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
    setSelectedRole(user.roles[0] || activeRole);
    setIsActive(user.isActive);
    setModalError(null);
    setShowModal(true);
  };

  const closeFormModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setModalError(null);
  };

  const openResetPasswordModal = (user: User) => {
    setResetTarget(user);
    setCustomPassword("");
    setResetResult(null);
    setCopiedTemp(false);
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
          setSuccess(`Account for ${firstName.trim()} ${lastName.trim()} updated successfully.`);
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
          setSuccess(`Account for ${firstName.trim()} ${lastName.trim()} created successfully.`);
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

  const handleExecuteResetPassword = async (useDefault: boolean) => {
    if (!resetTarget) return;
    setModalError(null);
    if (!useDefault && customPassword.trim().length < 6) {
      setModalError("Custom password must be at least 6 characters long.");
      return;
    }

    setIsResettingPassword(true);
    try {
      const res = await apiClient.patch<ApiResponse<ResetPasswordResult>>(
        `/users/${resetTarget.id}/reset-password`,
        useDefault ? { useDefault: true } : { useDefault: false, newPassword: customPassword.trim() }
      );
      if (res.data.success && res.data.data) {
        setResetResult(res.data.data);
        const msg = res.data.data.resetToDefault
          ? `Password for ${resetTarget.firstName} ${resetTarget.lastName} reset to default (${res.data.data.temporaryPassword || "Examora@123"}).`
          : `Custom password set for ${resetTarget.firstName} ${resetTarget.lastName}.`;
        setSuccess(msg);
        toast.success(msg);
      }
    } catch (err) {
      setModalError(extractErrorMessage(err, "Failed to reset user password"));
    } finally {
      setIsResettingPassword(false);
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

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesSearch =
        !q ||
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phone && u.phone.toLowerCase().includes(q));

      const matchesStatus =
        statusFilter === "" ||
        (statusFilter === "active" && u.isActive) ||
        (statusFilter === "disabled" && !u.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [users, search, statusFilter]);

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
      activeRole === "ROLE_INSTRUCTOR" ? "instructor_accounts_export" : "student_accounts_export",
      filteredUsers.map((u) => ({
        ID: u.id,
        Name: `${u.firstName} ${u.lastName}`,
        Email: u.email,
        Phone: u.phone || "—",
        AccountType: activeRole === "ROLE_INSTRUCTOR" ? "Instructor" : "Student",
        Status: u.isActive ? "Active" : "Disabled",
      })),
      [
        { key: "ID", label: "User ID" },
        { key: "Name", label: "Full Name" },
        { key: "Email", label: "Email Address" },
        { key: "Phone", label: "Phone Number" },
        { key: "AccountType", label: "Account Type" },
        { key: "Status", label: "Status" },
      ]
    );
  };

  const cornerSelectionActions =
    selectedUsers.length > 0 ? (
      <div className="inline-flex items-center gap-1.5 bg-blue-50/80 border border-blue-200 rounded-lg px-2 py-1 animate-in fade-in duration-150">
        <span className="text-[11px] font-semibold text-blue-800 px-1">
          {selectedUsers.length} selected
        </span>
        {selectedUsers.length === 1 && (
          <>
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
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openResetPasswordModal(selectedUsers[0])}
              title="Reset password or set default password"
              aria-label="Reset password"
              className="h-7 px-2 bg-white border-blue-200 text-blue-700 hover:bg-blue-100 gap-1 text-[11px] font-semibold"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Reset Password
            </Button>
          </>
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

  const isInstructorView = activeRole === "ROLE_INSTRUCTOR";

  return (
    <DashboardShell allowedRoles={["ROLE_ADMIN"]}>
      <div className="space-y-5">
        {/* Top Role Switcher Header (Personal Info Only) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2.5">
              <UsersIcon className="w-6 h-6 text-blue-600" />
              User Accounts — {isInstructorView ? "Instructors" : "Students"}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Personal account contact details, active status, and temporary/default password management.
            </p>
          </div>

          {/* 2-Option Segmented Toggle: Student / Instructor */}
          <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-xl self-start md:self-auto">
            <button
              type="button"
              onClick={() => handleSwitchRole("ROLE_STUDENT")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeRole === "ROLE_STUDENT"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Student Accounts
            </button>
            <button
              type="button"
              onClick={() => handleSwitchRole("ROLE_INSTRUCTOR")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeRole === "ROLE_INSTRUCTOR"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Instructor Accounts
            </button>
          </div>
        </div>

        {/* Controls Toolbar */}
        <AdminPageToolbar
          title="Users"
          subtitle="Manage personal accounts and passwords"
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setCurrentPage(1);
          }}
          searchPlaceholder={`Search ${isInstructorView ? "instructors" : "students"} by name, email, or phone...`}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          primaryActionLabel={isInstructorView ? "Add Instructor Account" : "Add Student Account"}
          onPrimaryAction={openCreateModal}
          onExport={handleExport}
          extraActions={cornerSelectionActions}
          filterChips={
            <>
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

              {(statusFilter || search) && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("");
                    setSearch("");
                    setCurrentPage(1);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-800 px-2 py-1"
                >
                  <X className="w-3 h-3" /> Reset Filters
                </button>
              )}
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

        {/* View Modes: Table / Board / List (Personal Info Only) */}
        {viewMode === "table" ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            {isLoading ? (
              <div className="py-20 text-center text-sm font-medium text-slate-600">
                Loading {isInstructorView ? "instructor" : "student"} accounts...
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="py-20 text-center">
                <UsersIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <h3 className="text-sm font-semibold text-slate-800">
                  No {isInstructorView ? "instructor" : "student"} accounts found
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Try adjusting your search query or status filter.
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
                      <th className="py-3 px-4">Full Name</th>
                      <th className="py-3 px-4">Email Address</th>
                      <th className="py-3 px-4">Phone Number</th>
                      <th className="py-3 px-4">Account Status</th>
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
                          <td className="py-3 px-4 w-10" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              aria-label={`Select ${u.firstName} ${u.lastName}`}
                              checked={isSelected}
                              onChange={() => handleToggleSelect(u.id)}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
                              {u.firstName.charAt(0)}
                              {u.lastName.charAt(0)}
                            </div>
                            <div>
                              <div className="text-slate-900 font-semibold leading-tight">
                                {u.firstName} {u.lastName}
                              </div>
                              <div className="text-[11px] text-slate-500 font-normal">
                                Account #{u.id}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-700 font-mono text-xs">{u.email}</td>
                          <td className="py-3 px-4 text-slate-700 text-sm">
                            {u.phone || <span className="text-slate-400">Not set</span>}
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedUsers.map((u) => {
              const isSelected = selectedIds.includes(u.id);
              return (
                <div
                  key={u.id}
                  onClick={() => handleToggleSelect(u.id)}
                  className={`bg-white p-4 rounded-xl border shadow-2xs space-y-3 cursor-pointer transition-all ${
                    isSelected
                      ? "border-blue-400 ring-1 ring-blue-200 bg-blue-50/30"
                      : "border-slate-200 hover:border-blue-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        aria-label={`Select ${u.firstName} ${u.lastName}`}
                        checked={isSelected}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => handleToggleSelect(u.id)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
                      />
                      <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center">
                        {u.firstName.charAt(0)}
                        {u.lastName.charAt(0)}
                      </div>
                      <div className="font-semibold text-sm text-slate-900">
                        {u.firstName} {u.lastName}
                      </div>
                    </div>
                    <Badge variant={u.isActive ? "success" : "secondary"}>
                      {u.isActive ? "Active" : "Disabled"}
                    </Badge>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 font-mono">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      {u.email}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {u.phone || "No phone number"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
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
                    <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center text-xs font-bold">
                      {u.firstName.charAt(0)}
                      {u.lastName.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">
                        {u.firstName} {u.lastName}
                      </h4>
                      <p className="text-xs text-slate-600 font-mono">
                        {u.email} {u.phone ? `· ${u.phone}` : ""}
                      </p>
                    </div>
                  </div>
                  <Badge variant={u.isActive ? "success" : "secondary"}>
                    {u.isActive ? "Active" : "Disabled"}
                  </Badge>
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
                  {editingUser ? "Edit Personal Account Info" : "Create Personal Account"}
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
                      Account Type
                    </label>
                    <select
                      className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value as RoleName)}
                    >
                      <option value="ROLE_STUDENT">Student</option>
                      <option value="ROLE_INSTRUCTOR">Instructor</option>
                    </select>
                  </div>
                </div>

                {editingUser && (
                  <div className="flex items-center justify-between pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isActive}
                        onChange={(e) => setIsActive(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      <span className="text-sm font-medium text-slate-800">Account is Active</span>
                    </label>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const target = editingUser;
                        closeFormModal();
                        openResetPasswordModal(target);
                      }}
                      className="text-xs text-blue-700 border-blue-200 hover:bg-blue-50 gap-1.5"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Reset / Default Password
                    </Button>
                  </div>
                )}

                {!editingUser && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-900">
                    Academic cohort/department assignments are managed in{" "}
                    <Link
                      href={selectedRole === "ROLE_INSTRUCTOR" ? "/admin/instructors" : "/admin/students"}
                      className="font-semibold underline text-blue-700 hover:text-blue-900"
                    >
                      {selectedRole === "ROLE_INSTRUCTOR" ? "Instructors" : "Students"}
                    </Link>
                    .
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-3">
                  <Button type="button" variant="outline" onClick={closeFormModal} disabled={isSubmitting}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                  >
                    {isSubmitting ? "Saving..." : editingUser ? "Save Changes" : "Create Account"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Reset Password & Default Password Modal */}
        {resetTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Reset User Password</h3>
                    <p className="text-xs text-slate-500">
                      {resetTarget.firstName} {resetTarget.lastName} · {resetTarget.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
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

              {resetResult ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Password Updated Successfully
                    </div>
                    {resetResult.resetToDefault && resetResult.temporaryPassword ? (
                      <div className="flex items-center justify-between gap-2 bg-white border border-emerald-200 rounded-lg px-3 py-2">
                        <div>
                          <span className="text-[11px] text-slate-500 block">
                            Default Password Assigned
                          </span>
                          <span className="font-mono font-bold text-sm text-slate-900">
                            {resetResult.temporaryPassword}
                          </span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            navigator.clipboard?.writeText(resetResult.temporaryPassword || "");
                            setCopiedTemp(true);
                          }}
                          className="h-8 gap-1 text-xs"
                        >
                          {copiedTemp ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Copy
                            </>
                          )}
                        </Button>
                      </div>
                    ) : (
                      <p className="text-xs text-emerald-800">
                        The new custom password is active immediately and prior login sessions were revoked.
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={() => setResetTarget(null)}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Done
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Option 1: One-Click Default Password */}
                  <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/50 space-y-3">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-blue-800">
                        Option 1 — Assign Default Password
                      </h4>
                      <p className="text-xs text-slate-600 mt-1">
                        Immediately resets the user&apos;s password to the institutional default{" "}
                        <code className="px-1.5 py-0.5 rounded bg-white border border-blue-200 font-mono text-blue-800 font-semibold">
                          Examora@123
                        </code>{" "}
                        and revokes active sessions.
                      </p>
                    </div>
                    <Button
                      type="button"
                      onClick={() => handleExecuteResetPassword(true)}
                      disabled={isResettingPassword}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs h-9"
                    >
                      {isResettingPassword ? "Resetting..." : "Set Default Password (Examora@123)"}
                    </Button>
                  </div>

                  {/* Option 2: Set Custom Password */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Option 2 — Set Custom Password
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">Minimum 6 characters.</p>
                    </div>
                    <Input
                      type="password"
                      placeholder="Enter new custom password..."
                      value={customPassword}
                      onChange={(e) => setCustomPassword(e.target.value)}
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setResetTarget(null)}
                        disabled={isResettingPassword}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleExecuteResetPassword(false)}
                        disabled={isResettingPassword || customPassword.trim().length < 6}
                        className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                      >
                        Apply Custom Password
                      </Button>
                    </div>
                  </div>
                </div>
              )}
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

export default function UsersManagementPage() {
  return (
    <Suspense
      fallback={
        <DashboardShell allowedRoles={["ROLE_ADMIN"]}>
          <div className="py-20 flex justify-center items-center">
            <div className="w-8 h-8 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
          </div>
        </DashboardShell>
      }
    >
      <UsersManagementContent />
    </Suspense>
  );
}
