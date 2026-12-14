"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { AdminPageToolbar } from "@/components/admin/AdminPageToolbar";
import { AdminTablePagination } from "@/components/admin/AdminTablePagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { academicApi } from "@/lib/api/academic";
import { apiClient } from "@/lib/api/client";
import { ApiResponse, User } from "@/types/auth";
import { CourseOffering, Department, Instructor, Program } from "@/types/academic";
import { exportToCsv } from "@/lib/utils/exportCsv";
import {
  Briefcase,
  CheckCircle2,
  AlertCircle,
  Pencil,
  PowerOff,
  X,
  Building2,
  GraduationCap,
  BookOpen,
} from "lucide-react";
import { toast } from "sonner";

function extractErrorMessage(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr.response?.data?.message || fallback;
}

export default function AdminInstructorsPage() {
  const router = useRouter();
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [instructorUsers, setInstructorUsers] = useState<User[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [offerings, setOfferings] = useState<CourseOffering[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"table" | "board" | "list">("table");

  // Filters
  const [search, setSearch] = useState("");
  const [programFilter, setProgramFilter] = useState<string>("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  // Pagination & selection
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Feedback
  const [pageError, setPageError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Create / Edit Modal
  const [showModal, setShowModal] = useState(false);
  const [editingInstructor, setEditingInstructor] = useState<Instructor | null>(null);
  const [createMode, setCreateMode] = useState<"new_account" | "existing_account">("new_account");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<number>(0);
  const [modalProgramId, setModalProgramId] = useState<number | "">("");
  const [departmentId, setDepartmentId] = useState<number | "">("");
  const [employeeId, setEmployeeId] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setPageError(null);
    try {
      const [insRes, usrRes, progRes, deptRes, offRes] = await Promise.all([
        academicApi.getAllInstructors(),
        apiClient.get<ApiResponse<{ content: User[] }>>("/users", {
          params: { role: "ROLE_INSTRUCTOR", size: 500 },
        }),
        academicApi.getPrograms(),
        academicApi.getDepartments(),
        academicApi.getCourseOfferings(),
      ]);

      const fetchedInstructors = insRes.data || [];
      setInstructors(fetchedInstructors);
      setInstructorUsers(usrRes.data.data?.content || []);
      setPrograms(progRes.data || []);
      setDepartments(deptRes.data || []);
      setOfferings(offRes.data || []);
      setSelectedIds((prev) => prev.filter((id) => fetchedInstructors.some((i) => i.id === id)));
    } catch (err) {
      setPageError(extractErrorMessage(err, "Failed to load instructor profiles"));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const unassignedInstructorUsers = useMemo(() => {
    const assignedUserIds = new Set(instructors.map((i) => i.userId));
    return instructorUsers.filter((u) => !assignedUserIds.has(u.id));
  }, [instructors, instructorUsers]);

  const assignedCountByInstructor = useMemo(() => {
    const counts = new Map<number, number>();
    offerings.forEach((off) => {
      if (off.isActive !== false && off.instructorId) {
        counts.set(off.instructorId, (counts.get(off.instructorId) || 0) + 1);
      }
    });
    return counts;
  }, [offerings]);

  const scopedFilterDepartments = useMemo(() => {
    if (!programFilter) return departments;
    return departments.filter((d) => d.programId === Number(programFilter));
  }, [departments, programFilter]);

  const filteredInstructors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return instructors.filter((ins) => {
      const matchesSearch =
        !q ||
        ins.employeeId.toLowerCase().includes(q) ||
        ins.userFullName.toLowerCase().includes(q) ||
        ins.userEmail.toLowerCase().includes(q) ||
        (ins.specialization || "").toLowerCase().includes(q);
      const matchesProg = !programFilter || ins.programId === Number(programFilter);
      const matchesDept = !departmentFilter || ins.departmentId === Number(departmentFilter);
      const matchesStatus =
        !statusFilter ||
        (statusFilter === "ACTIVE" && ins.isActive !== false) ||
        (statusFilter === "INACTIVE" && ins.isActive === false);
      return matchesSearch && matchesProg && matchesDept && matchesStatus;
    });
  }, [instructors, search, programFilter, departmentFilter, statusFilter]);

  const paginatedInstructors = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredInstructors.slice(start, start + pageSize);
  }, [filteredInstructors, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredInstructors.length / pageSize) || 1;

  const selectedInstructors = useMemo(
    () => instructors.filter((i) => selectedIds.includes(i.id)),
    [instructors, selectedIds]
  );

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(paginatedInstructors.map((i) => i.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const modalDepartments = useMemo(() => {
    if (!modalProgramId) return departments;
    return departments.filter((d) => d.programId === Number(modalProgramId));
  }, [departments, modalProgramId]);

  const openCreateModal = () => {
    setEditingInstructor(null);
    setCreateMode(unassignedInstructorUsers.length > 0 ? "existing_account" : "new_account");
    setFirstName("");
    setLastName("");
    setEmail("");
    setPassword("");
    const firstUnassigned = unassignedInstructorUsers[0];
    setSelectedUserId(firstUnassigned?.id || 0);
    const defaultDept = departments[0];
    setModalProgramId(defaultDept?.programId || programs[0]?.id || "");
    setDepartmentId(defaultDept?.id || "");
    setEmployeeId(firstUnassigned ? `INS-${String(firstUnassigned.id).padStart(3, "0")}` : "");
    setSpecialization("");
    setShowModal(true);
  };

  const openEditModal = (instructor: Instructor) => {
    setEditingInstructor(instructor);
    setSelectedUserId(instructor.userId);
    const dept = departments.find((d) => d.id === instructor.departmentId);
    setModalProgramId(instructor.programId || dept?.programId || "");
    setDepartmentId(instructor.departmentId);
    setEmployeeId(instructor.employeeId);
    setSpecialization(instructor.specialization || "");
    setShowModal(true);
  };

  const handleSaveInstructor = async (e: React.FormEvent) => {
    e.preventDefault();
    setPageError(null);
    setSuccess(null);

    if (!departmentId) {
      toast.error("Please select a Department.");
      return;
    }

    setSubmitting(true);
    try {
      if (editingInstructor) {
        await academicApi.updateInstructor(editingInstructor.id, {
          userId: editingInstructor.userId,
          departmentId: Number(departmentId),
          employeeId: employeeId.trim().toUpperCase(),
          specialization: specialization.trim(),
        });
        toast.success(`Instructor ${employeeId.trim().toUpperCase()} updated`);
        setSuccess(`Instructor ${editingInstructor.userFullName} updated successfully.`);
      } else {
        let targetUserId = selectedUserId;

        if (createMode === "new_account") {
          const userRes = await apiClient.post<ApiResponse<User>>("/users", {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: email.trim(),
            password,
            roles: ["ROLE_INSTRUCTOR"],
          });
          if (!userRes.data.success || !userRes.data.data?.id) {
            throw new Error(userRes.data.message || "Failed to create instructor account");
          }
          targetUserId = userRes.data.data.id;
        }

        if (!targetUserId) {
          toast.error("Please select or create an instructor user account.");
          setSubmitting(false);
          return;
        }

        const empCode =
          employeeId.trim().toUpperCase() || `INS-${String(targetUserId).padStart(3, "0")}`;

        await academicApi.createInstructor({
          userId: targetUserId,
          departmentId: Number(departmentId),
          employeeId: empCode,
          specialization: specialization.trim(),
        });
        toast.success(`Instructor ${empCode} registered`);
        setSuccess(`Instructor ${empCode} registered successfully.`);
      }

      setShowModal(false);
      setEditingInstructor(null);
      setSelectedIds([]);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to save instructor profile"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivateSelected = async () => {
    const activeTargets = selectedInstructors.filter((i) => i.isActive !== false);
    if (activeTargets.length === 0) return;

    try {
      await Promise.all(activeTargets.map((i) => apiClient.patch(`/users/${i.userId}/deactivate`)));
      toast.success(
        `${activeTargets.length} instructor account${
          activeTargets.length === 1 ? "" : "s"
        } deactivated`
      );
      setSelectedIds([]);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to deactivate instructor account(s)"));
    }
  };

  const handleExport = () => {
    exportToCsv(
      "instructors_export",
      filteredInstructors.map((ins) => ({
        EmployeeID: ins.employeeId,
        FullName: ins.userFullName,
        Email: ins.userEmail,
        Program: ins.programName || ins.programCode || "",
        Department: ins.departmentName || "",
        Specialization: ins.specialization || "",
        AssignedCourses: assignedCountByInstructor.get(ins.id) || 0,
        Status: ins.isActive !== false ? "Active" : "Inactive",
      })),
      [
        { key: "EmployeeID", label: "Employee ID" },
        { key: "FullName", label: "Instructor Name" },
        { key: "Email", label: "Email" },
        { key: "Program", label: "Degree Program" },
        { key: "Department", label: "Department" },
        { key: "Specialization", label: "Specialization" },
        { key: "AssignedCourses", label: "Assigned Courses" },
        { key: "Status", label: "Account Status" },
      ]
    );
  };

  const cornerActions =
    selectedInstructors.length > 0 ? (
      <div className="inline-flex items-center gap-1.5 bg-blue-50/80 border border-blue-200 rounded-lg px-2 py-1 animate-in fade-in duration-150">
        <span className="text-[11px] font-semibold text-blue-800 px-1">
          {selectedInstructors.length} selected
        </span>
        {selectedInstructors.length === 1 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openEditModal(selectedInstructors[0])}
            title="Edit selected instructor"
            aria-label="Edit selected instructor"
            className="h-7 w-7 p-0 bg-white border-blue-200 text-blue-700 hover:bg-blue-100"
          >
            <Pencil className="w-3.5 h-3.5" />
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={selectedInstructors.every((i) => i.isActive === false)}
          onClick={handleDeactivateSelected}
          title="Deactivate selected instructor user account(s)"
          className="h-7 px-2 bg-white border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-45 gap-1"
        >
          <PowerOff className="w-3.5 h-3.5" />
        </Button>
        <button
          type="button"
          onClick={() => setSelectedIds([])}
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
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2.5">
              <Briefcase className="w-6 h-6 text-blue-600" />
              Instructor Management
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Faculty profiles, employee IDs, department assignments, specializations, and course load visibility
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-200">
              {instructors.length} Faculty Profiles
            </span>
            <span className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
              {instructors.filter((i) => i.isActive !== false).length} Active
            </span>
          </div>
        </div>

        <AdminPageToolbar
          title="Instructors"
          subtitle="Manage faculty profiles"
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setCurrentPage(1);
          }}
          searchPlaceholder="Search Employee ID, name, or specialization..."
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          primaryActionLabel="Add Instructor"
          onPrimaryAction={openCreateModal}
          onExport={handleExport}
          extraActions={cornerActions}
          filterChips={
            <>
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-800">
                <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                <select
                  value={programFilter}
                  onChange={(e) => {
                    setProgramFilter(e.target.value);
                    setDepartmentFilter("");
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by Program"
                  className="bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="">All Programs</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-800">
                <Building2 className="w-3.5 h-3.5 text-slate-500" />
                <select
                  value={departmentFilter}
                  onChange={(e) => {
                    setDepartmentFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by Department"
                  className="bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="">All Departments</option>
                  {scopedFilterDepartments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code} — {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-800">
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by Status"
                  className="bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="">All Status</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>

              {(programFilter || departmentFilter || statusFilter || search) && (
                <button
                  type="button"
                  onClick={() => {
                    setProgramFilter("");
                    setDepartmentFilter("");
                    setStatusFilter("");
                    setSearch("");
                    setCurrentPage(1);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-800 px-2 py-1"
                >
                  <X className="w-3 h-3" /> Reset
                </button>
              )}
            </>
          }
        />

        {success && (
          <Alert variant="success" className="bg-emerald-50 border-emerald-200 text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        {pageError && (
          <Alert variant="destructive">
            <AlertCircle className="w-4 h-4" />
            <AlertDescription>{pageError}</AlertDescription>
          </Alert>
        )}

        {viewMode === "table" ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-500 uppercase text-[11px] font-bold tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4 w-10">
                      <input
                        type="checkbox"
                        checked={
                          paginatedInstructors.length > 0 &&
                          paginatedInstructors.every((i) => selectedIds.includes(i.id))
                        }
                        onChange={handleSelectAll}
                        aria-label="Select all instructors on page"
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                    </th>
                    <th className="py-3.5 px-4">Employee ID</th>
                    <th className="py-3.5 px-4">Instructor</th>
                    <th className="py-3.5 px-4">Program</th>
                    <th className="py-3.5 px-4">Department</th>
                    <th className="py-3.5 px-4">Specialization</th>
                    <th className="py-3.5 px-4">Assigned Courses</th>
                    <th className="py-3.5 px-4">Account Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {isLoading ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        Loading instructor profiles...
                      </td>
                    </tr>
                  ) : paginatedInstructors.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        No instructors match the current filters.
                      </td>
                    </tr>
                  ) : (
                    paginatedInstructors.map((ins) => {
                      const isSelected = selectedIds.includes(ins.id);
                      const courseCount = assignedCountByInstructor.get(ins.id) || 0;
                      return (
                        <tr
                          key={ins.id}
                          onClick={() => router.push(`/admin/instructors/${ins.id}`)}
                          className={`transition-colors cursor-pointer ${
                            isSelected ? "bg-blue-50/60" : "hover:bg-blue-50/40"
                          }`}
                        >
                          <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelect(ins.id)}
                              aria-label={`Select instructor ${ins.employeeId}`}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-blue-700">
                            {ins.employeeId}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900">{ins.userFullName}</div>
                            <div className="text-[11px] text-slate-500">{ins.userEmail}</div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">
                            {ins.programCode ? `${ins.programCode} · ` : ""}
                            {ins.programName || "—"}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-slate-800">
                            {ins.departmentName || "—"}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            {ins.specialization || "General Faculty"}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                              <BookOpen className="w-3 h-3" />
                              {courseCount} active
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <Badge variant={ins.isActive !== false ? "success" : "secondary"}>
                              {ins.isActive !== false ? "Active" : "Inactive"}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <AdminTablePagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredInstructors.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedInstructors.map((ins) => (
              <div
                key={ins.id}
                onClick={() => router.push(`/admin/instructors/${ins.id}`)}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:border-blue-400 hover:shadow-md transition-all space-y-2.5 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                    {ins.employeeId}
                  </span>
                  <Badge variant={ins.isActive !== false ? "success" : "secondary"}>
                    {ins.isActive !== false ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div>
                  <div className="font-semibold text-slate-900 text-sm">{ins.userFullName}</div>
                  <div className="text-xs text-slate-500">{ins.userEmail}</div>
                </div>
                <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                  <div>Department: {ins.departmentName || "—"}</div>
                  <div>Specialization: {ins.specialization || "General Faculty"}</div>
                  <div>Assigned Courses: {assignedCountByInstructor.get(ins.id) || 0} active</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create / Edit Instructor Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 text-slate-900 max-w-lg w-full rounded-2xl shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-blue-600" />
                    {editingInstructor ? "Edit Instructor Profile" : "Add Faculty Instructor"}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Assign employee ID, home department, and academic specialization.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  aria-label="Close modal"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!editingInstructor && (
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setCreateMode("new_account")}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      createMode === "new_account"
                        ? "bg-white text-blue-700 shadow-xs border border-blue-200"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Create New Account + Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreateMode("existing_account")}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      createMode === "existing_account"
                        ? "bg-white text-blue-700 shadow-xs border border-blue-200"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Link Existing User ({unassignedInstructorUsers.length})
                  </button>
                </div>
              )}

              <form onSubmit={handleSaveInstructor} className="space-y-4">
                {editingInstructor ? (
                  <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs">
                    <span className="font-semibold text-slate-900">
                      {editingInstructor.userFullName}
                    </span>
                    <span className="text-slate-500 ml-2 font-mono">
                      {editingInstructor.userEmail}
                    </span>
                  </div>
                ) : createMode === "new_account" ? (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                          First Name
                        </label>
                        <Input
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="e.g. Samuel"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                          Last Name
                        </label>
                        <Input
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="e.g. Bekele"
                          required
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                          Email
                        </label>
                        <Input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="instructor@college.edu"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                          Password
                        </label>
                        <Input
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min 6 chars"
                          minLength={6}
                          required
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                      Select Instructor User Account (ROLE_INSTRUCTOR)
                    </label>
                    {unassignedInstructorUsers.length === 0 ? (
                      <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                        All instructor user accounts already have profiles. Create a new account above.
                      </div>
                    ) : (
                      <select
                        value={selectedUserId || ""}
                        onChange={(e) => {
                          const uid = Number(e.target.value);
                          setSelectedUserId(uid);
                          setEmployeeId(uid ? `INS-${String(uid).padStart(3, "0")}` : "");
                        }}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm"
                        required
                      >
                        <option value="">-- Select Instructor Account --</option>
                        {unassignedInstructorUsers.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.firstName} {u.lastName} ({u.email})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                      Degree Program
                    </label>
                    <select
                      value={modalProgramId}
                      onChange={(e) => {
                        const nextProg = e.target.value ? Number(e.target.value) : "";
                        setModalProgramId(nextProg);
                        const matchingDepts = nextProg
                          ? departments.filter((d) => d.programId === nextProg)
                          : departments;
                        setDepartmentId(matchingDepts[0]?.id || "");
                      }}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm"
                      required
                    >
                      <option value="">Select Program</option>
                      {programs.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code} — {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                      Enrolled Department
                    </label>
                    <select
                      value={departmentId}
                      onChange={(e) =>
                        setDepartmentId(e.target.value ? Number(e.target.value) : "")
                      }
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm"
                      required
                    >
                      <option value="">Select Department</option>
                      {modalDepartments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.code} — {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                    Employee ID
                  </label>
                  <Input
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value.toUpperCase())}
                    placeholder="e.g. INS-005"
                    className="font-mono uppercase"
                    required
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Course assignment strictly restricts instructors to courses inside their enrolled Program &amp; Department.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                    Specialization
                  </label>
                  <Input
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder="e.g. Database Systems & Distributed Computing"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                  >
                    {submitting
                      ? "Saving..."
                      : editingInstructor
                        ? "Save Instructor"
                        : "Register Instructor"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
