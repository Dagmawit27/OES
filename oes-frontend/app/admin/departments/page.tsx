"use client";

import React, { useEffect, useState, useMemo } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { academicApi } from "@/lib/api/academic";
import { Department } from "@/types/academic";
import {
  Building2,
  CheckCircle2,
  AlertCircle,
  Building,
  ChevronDown,
  Plus,
  X,
  Pencil,
  PowerOff,
  Power,
} from "lucide-react";
import { AdminPageToolbar } from "@/components/admin/AdminPageToolbar";
import { AdminTablePagination } from "@/components/admin/AdminTablePagination";
import { exportToCsv } from "@/lib/utils/exportCsv";

function extractErrorMessage(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr.response?.data?.message || fallback;
}

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState("");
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
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Deactivate Confirmation Modal State
  const [deactivateTargets, setDeactivateTargets] = useState<Department[]>([]);
  const [isDeactivating, setIsDeactivating] = useState(false);

  // Feedback
  const [modalError, setModalError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchDepartments = async () => {
    setIsLoading(true);
    try {
      const res = await academicApi.getDepartments();
      if (res.success) {
        setDepartments(res.data);
        setSelectedIds((prev) =>
          prev.filter((id) => res.data.some((dept) => dept.id === id))
        );
      }
    } catch (err) {
      console.error(err);
      setPageError(extractErrorMessage(err, "Failed to load departments"));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const openCreateModal = () => {
    setEditingDepartment(null);
    setCode("");
    setName("");
    setDescription("");
    setIsActive(true);
    setModalError(null);
    setShowModal(true);
  };

  const openEditModal = (dept: Department) => {
    setEditingDepartment(dept);
    setCode(dept.code);
    setName(dept.name);
    setDescription(dept.description || "");
    setIsActive(dept.isActive);
    setModalError(null);
    setShowModal(true);
  };

  const closeFormModal = () => {
    setShowModal(false);
    setEditingDepartment(null);
    setModalError(null);
  };

  const handleSaveDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setPageError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      if (editingDepartment) {
        const res = await academicApi.updateDepartment(editingDepartment.id, {
          name: name.trim(),
          code: editingDepartment.code,
          description: description.trim(),
          isActive,
        });
        if (res.success) {
          setSuccess(`Department "${res.data.name}" updated successfully.`);
          closeFormModal();
          await fetchDepartments();
        }
      } else {
        const res = await academicApi.createDepartment({
          name: name.trim(),
          code: code.trim().toUpperCase(),
          description: description.trim(),
          isActive: true,
        });
        if (res.success) {
          setSuccess(`Department "${res.data.name}" created successfully.`);
          closeFormModal();
          await fetchDepartments();
        }
      }
    } catch (err) {
      setModalError(
        extractErrorMessage(
          err,
          editingDepartment ? "Failed to update department" : "Failed to create department"
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDeactivate = async () => {
    const activeTargets = deactivateTargets.filter((d) => d.isActive);
    if (activeTargets.length === 0) {
      setDeactivateTargets([]);
      return;
    }

    setPageError(null);
    setSuccess(null);
    setIsDeactivating(true);

    try {
      await Promise.all(activeTargets.map((dept) => academicApi.deleteDepartment(dept.id)));
      setSuccess(
        activeTargets.length === 1
          ? `Department "${activeTargets[0].name}" deactivated successfully.`
          : `${activeTargets.length} departments deactivated successfully.`
      );
      setDeactivateTargets([]);
      await fetchDepartments();
    } catch (err) {
      setPageError(extractErrorMessage(err, "Failed to deactivate department(s)"));
      setDeactivateTargets([]);
    } finally {
      setIsDeactivating(false);
    }
  };

  const handleActivateDepartment = async (dept: Department) => {
    setPageError(null);
    setSuccess(null);
    try {
      const res = await academicApi.updateDepartment(dept.id, {
        name: dept.name,
        code: dept.code,
        description: dept.description || "",
        isActive: true,
      });
      if (res.success) {
        setSuccess(`Department "${dept.name}" activated successfully.`);
        await fetchDepartments();
      }
    } catch (err) {
      setPageError(extractErrorMessage(err, "Failed to activate department"));
    }
  };

  // Filtered list
  const filteredDepartments = useMemo(() => {
    return departments.filter((d) => {
      const matchesSearch =
        search === "" ||
        d.name.toLowerCase().includes(search.toLowerCase()) ||
        d.code.toLowerCase().includes(search.toLowerCase()) ||
        (d.description && d.description.toLowerCase().includes(search.toLowerCase()));

      const matchesStatus =
        statusFilter === "" ||
        (statusFilter === "active" && d.isActive) ||
        (statusFilter === "inactive" && !d.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [departments, search, statusFilter]);

  // Paginated list
  const paginatedDepartments = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredDepartments.slice(startIndex, startIndex + pageSize);
  }, [filteredDepartments, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredDepartments.length / pageSize) || 1;

  const selectedDepartments = useMemo(
    () => departments.filter((d) => selectedIds.includes(d.id)),
    [departments, selectedIds]
  );

  const activeSelectedDepartments = useMemo(
    () => selectedDepartments.filter((d) => d.isActive),
    [selectedDepartments]
  );

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(paginatedDepartments.map((d) => d.id));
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
      "departments_export",
      filteredDepartments.map((d) => ({
        ID: d.id,
        Code: d.code,
        Name: d.name,
        Description: d.description || "N/A",
        Status: d.isActive ? "Active" : "Inactive",
      })),
      [
        { key: "ID", label: "ID" },
        { key: "Code", label: "Department Code" },
        { key: "Name", label: "Department Name" },
        { key: "Description", label: "Description" },
        { key: "Status", label: "Status" },
      ]
    );
  };

  const renderActionButtons = (dept: Department) => (
    <div
      className="flex items-center justify-end gap-1.5"
      onClick={(e) => e.stopPropagation()}
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => openEditModal(dept)}
        className="h-7 px-2.5 text-xs font-medium text-blue-700 border-blue-200 hover:bg-blue-50"
      >
        <Pencil className="w-3 h-3 mr-1" />
        Edit
      </Button>
      {dept.isActive ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setDeactivateTargets([dept])}
          className="h-7 px-2.5 text-xs font-medium text-red-700 border-red-200 hover:bg-red-50"
        >
          <PowerOff className="w-3 h-3 mr-1" />
          Deactivate
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => handleActivateDepartment(dept)}
          className="h-7 px-2.5 text-xs font-medium text-emerald-700 border-emerald-200 hover:bg-emerald-50"
        >
          <Power className="w-3 h-3 mr-1" />
          Activate
        </Button>
      )}
    </div>
  );

  return (
    <DashboardShell allowedRoles={["ROLE_ADMIN"]}>
      <div className="space-y-5">
        {/* Header Toolbar */}
        <AdminPageToolbar
          title="Departments"
          subtitle="Manage academic departments and faculty divisions across the college."
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setCurrentPage(1);
          }}
          searchPlaceholder="Search departments..."
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          primaryActionLabel="Add Department"
          onPrimaryAction={openCreateModal}
          onExport={handleExport}
          filterChips={
            <>
              {/* Status Filter Pill */}
              <div className="relative inline-flex items-center">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-800 shadow-2xs hover:border-slate-300 transition-colors">
                  <Building className="w-3.5 h-3.5 text-slate-600" />
                  <span>Status:</span>
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    aria-label="Filter departments by status"
                    className="bg-transparent text-slate-900 font-semibold focus:outline-none cursor-pointer pr-1"
                  >
                    <option value="">All Statuses</option>
                    <option value="active">Active Only</option>
                    <option value="inactive">Inactive Only</option>
                  </select>
                  <ChevronDown className="w-3 h-3 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Reset filter */}
              <button
                type="button"
                onClick={() => {
                  if (statusFilter || search) {
                    setStatusFilter("");
                    setSearch("");
                    setCurrentPage(1);
                  }
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1"
              >
                {statusFilter || search ? (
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

        {/* Contextual Selection Action Bar */}
        {selectedDepartments.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 text-sm">
            <div className="flex items-center gap-2 text-blue-900 font-medium">
              <Building2 className="w-4 h-4 text-blue-600" />
              {selectedDepartments.length === 1 ? (
                <span>
                  Selected:{" "}
                  <strong className="font-semibold">
                    {selectedDepartments[0].code} — {selectedDepartments[0].name}
                  </strong>
                </span>
              ) : (
                <span>
                  <strong className="font-semibold">{selectedDepartments.length}</strong>{" "}
                  departments selected
                </span>
              )}
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="ml-2 text-xs font-semibold text-blue-700 hover:text-blue-900 underline"
              >
                Clear
              </button>
            </div>

            <div className="flex items-center gap-2">
              {selectedDepartments.length === 1 && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => openEditModal(selectedDepartments[0])}
                    className="h-8 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                  >
                    <Pencil className="w-3.5 h-3.5 mr-1.5" />
                    Update Department
                  </Button>
                  {selectedDepartments[0].isActive ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setDeactivateTargets([selectedDepartments[0]])}
                      className="h-8 border-red-300 bg-white text-red-700 hover:bg-red-50 text-xs font-semibold"
                    >
                      <PowerOff className="w-3.5 h-3.5 mr-1.5" />
                      Deactivate
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleActivateDepartment(selectedDepartments[0])}
                      className="h-8 border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50 text-xs font-semibold"
                    >
                      <Power className="w-3.5 h-3.5 mr-1.5" />
                      Activate
                    </Button>
                  )}
                </>
              )}

              {selectedDepartments.length > 1 && activeSelectedDepartments.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setDeactivateTargets(activeSelectedDepartments)}
                  className="h-8 border-red-300 bg-white text-red-700 hover:bg-red-50 text-xs font-semibold"
                >
                  <PowerOff className="w-3.5 h-3.5 mr-1.5" />
                  Deactivate Selected ({activeSelectedDepartments.length})
                </Button>
              )}
            </div>
          </div>
        )}

        {viewMode === "table" ? (
          /* White Table Container */
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            {isLoading ? (
              <div className="py-20 text-center text-sm font-medium text-slate-600">
                Loading departments...
              </div>
            ) : filteredDepartments.length === 0 ? (
              <div className="py-20 text-center">
                <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <h3 className="text-sm font-semibold text-slate-800">No departments found</h3>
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
                          aria-label="Select all departments on this page"
                          checked={
                            paginatedDepartments.length > 0 &&
                            paginatedDepartments.every((d) => selectedIds.includes(d.id))
                          }
                          onChange={handleSelectAll}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </th>
                      <th className="py-3 px-4">Code</th>
                      <th className="py-3 px-4">Department Name</th>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {paginatedDepartments.map((dept) => {
                      const isSelected = selectedIds.includes(dept.id);
                      return (
                        <tr
                          key={dept.id}
                          onClick={() => handleToggleSelect(dept.id)}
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
                              aria-label={`Select ${dept.name}`}
                              checked={isSelected}
                              onChange={() => handleToggleSelect(dept.id)}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-mono font-semibold text-[9px] text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md">
                              {dept.code}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            {dept.name}
                          </td>
                          <td className="py-3 px-4 text-slate-700 text-xs max-w-sm truncate font-medium">
                            {dept.description || "—"}
                          </td>
                          <td className="py-3 px-4">
                            <Badge
                              variant={dept.isActive ? "success" : "secondary"}
                              className="font-semibold text-[11px]"
                            >
                              {dept.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">{renderActionButtons(dept)}</td>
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
              totalItems={filteredDepartments.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[20, 50, 100]}
            />
          </div>
        ) : viewMode === "board" ? (
          /* Board View */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDepartments.map((dept) => {
              const isSelected = selectedIds.includes(dept.id);
              return (
                <div
                  key={dept.id}
                  onClick={() => handleToggleSelect(dept.id)}
                  className={`bg-white rounded-xl border p-4 shadow-xs space-y-3 cursor-pointer transition-colors ${
                    isSelected
                      ? "border-blue-400 ring-1 ring-blue-200 bg-blue-50/20"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        aria-label={`Select ${dept.name}`}
                        checked={isSelected}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => handleToggleSelect(dept.id)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      <span className="font-mono font-semibold text-[11px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {dept.code}
                      </span>
                    </div>
                    <Badge variant={dept.isActive ? "success" : "secondary"}>
                      {dept.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{dept.name}</h4>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                      {dept.description || "No description provided."}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-100">
                    {renderActionButtons(dept)}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* List View */
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 shadow-xs">
            {paginatedDepartments.map((dept) => {
              const isSelected = selectedIds.includes(dept.id);
              return (
                <div
                  key={dept.id}
                  onClick={() => handleToggleSelect(dept.id)}
                  className={`p-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-colors ${
                    isSelected ? "bg-blue-50/40" : "hover:bg-slate-50/60"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${dept.name}`}
                      checked={isSelected}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => handleToggleSelect(dept.id)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <div className="px-2.5 h-7 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center font-mono font-bold text-[11px]">
                      {dept.code}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">{dept.name}</h4>
                      <p className="text-xs text-slate-600 truncate max-w-md">
                        {dept.description || "—"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={dept.isActive ? "success" : "secondary"}>
                      {dept.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {renderActionButtons(dept)}
                  </div>
                </div>
              );
            })}
            <AdminTablePagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredDepartments.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[20, 50, 100]}
            />
          </div>
        )}

        {/* Create / Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-blue-600" />
                  {editingDepartment ? "Update Department" : "Add Academic Department"}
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

              <form onSubmit={handleSaveDepartment} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Department Code
                  </label>
                  <Input
                    placeholder="e.g. CS"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    disabled={Boolean(editingDepartment)}
                    required
                  />
                  {editingDepartment && (
                    <p className="text-[11px] text-slate-500 mt-1">
                      Department code cannot be changed after creation.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Department Name
                  </label>
                  <Input
                    placeholder="e.g. Computer Science"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Description
                  </label>
                  <Input
                    placeholder="Department overview or division scope"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                {editingDepartment && (
                  <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <span className="text-sm font-medium text-slate-800">
                      Department is Active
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
                      : editingDepartment
                        ? "Save Changes"
                        : "Create Department"}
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
                    Deactivate {deactivateTargets.length === 1 ? "Department" : "Departments"}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {deactivateTargets.length === 1
                      ? `Are you sure you want to deactivate ${deactivateTargets[0].code} — ${deactivateTargets[0].name}?`
                      : `Are you sure you want to deactivate ${deactivateTargets.length} selected departments?`}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                Deactivated departments are marked as Inactive and retained for existing records.
                You can reactivate them later via Edit or Activate.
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
