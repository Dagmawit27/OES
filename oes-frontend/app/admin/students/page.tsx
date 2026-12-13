"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { AdminPageToolbar } from "@/components/admin/AdminPageToolbar";
import { AdminTablePagination } from "@/components/admin/AdminTablePagination";
import {
  StudentCohortModal,
  StudentRecordFormState,
} from "@/components/admin/academic/StudentCohortModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { academicApi } from "@/lib/api/academic";
import { apiClient } from "@/lib/api/client";
import { ApiResponse, User } from "@/types/auth";
import {
  AcademicYear,
  BulkImportResult,
  Department,
  Program,
  Student,
} from "@/types/academic";
import { exportToCsv } from "@/lib/utils/exportCsv";
import {
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  Pencil,
  PowerOff,
  Power,
  UploadCloud,
  Download,
  FileSpreadsheet,
  X,
  Building2,
  Calendar,
  Layers,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

function extractErrorMessage(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr.response?.data?.message || fallback;
}

export default function AdminStudentsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [studentUsers, setStudentUsers] = useState<User[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"table" | "board" | "list">("table");

  // Filters
  const [search, setSearch] = useState("");
  const [programFilter, setProgramFilter] = useState<string>("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("");
  const [academicYearFilter, setAcademicYearFilter] = useState<string>("");
  const [yearLevelFilter, setYearLevelFilter] = useState<string>("");
  const [sectionFilter, setSectionFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  // Pagination & selection
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Feedback
  const [pageError, setPageError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Unified Create Student Modal (Create New Account+Student OR Link Existing)
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createMode, setCreateMode] = useState<"new_account" | "existing_account">("new_account");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [createForm, setCreateForm] = useState<StudentRecordFormState>({
    userId: 0,
    programId: "",
    departmentId: "",
    admissionAcademicYearId: "",
    academicYearId: "",
    registrationNumber: "",
    yearOfStudy: 1,
    section: "A",
    isActive: true,
  });
  const [submitting, setSubmitting] = useState(false);

  // Edit existing Student Record Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editForm, setEditForm] = useState<StudentRecordFormState>({
    userId: 0,
    programId: "",
    departmentId: "",
    admissionAcademicYearId: "",
    academicYearId: "",
    registrationNumber: "",
    yearOfStudy: 1,
    section: "A",
    isActive: true,
  });

  // Bulk CSV Import Modal
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [importProgramId, setImportProgramId] = useState<string>("");
  const [importDepartmentId, setImportDepartmentId] = useState<string>("");
  const [importAcademicYearId, setImportAcademicYearId] = useState<string>("");
  const [importYearOfStudy, setImportYearOfStudy] = useState<number>(1);
  const [importSection, setImportSection] = useState<string>("A");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<BulkImportResult | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setPageError(null);
    try {
      const [stuRes, usrRes, progRes, deptRes, ayRes] = await Promise.all([
        academicApi.getAllStudents(),
        apiClient.get<ApiResponse<{ content: User[] }>>("/users", {
          params: { role: "ROLE_STUDENT", size: 500 },
        }),
        academicApi.getPrograms(),
        academicApi.getDepartments(),
        academicApi.getAcademicYears(),
      ]);

      const fetchedStudents = stuRes.data || [];
      setStudents(fetchedStudents);
      setStudentUsers(usrRes.data.data?.content || []);
      setPrograms(progRes.data || []);
      setDepartments(deptRes.data || []);
      setAcademicYears(ayRes.data || []);
      setSelectedIds((prev) => prev.filter((id) => fetchedStudents.some((s) => s.id === id)));
    } catch (err) {
      setPageError(extractErrorMessage(err, "Failed to load student records"));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const unassignedStudentUsers = useMemo(() => {
    const assignedIds = new Set(students.map((s) => s.userId));
    return studentUsers.filter((u) => !assignedIds.has(u.id));
  }, [students, studentUsers]);

  const scopedFilterDepartments = useMemo(() => {
    if (!programFilter) return departments;
    return departments.filter((d) => d.programId === Number(programFilter));
  }, [departments, programFilter]);

  const availableSections = useMemo(() => {
    return Array.from(
      new Set(students.map((s) => (s.section || "").trim().toUpperCase()).filter(Boolean))
    ).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchesSearch =
        !q ||
        s.registrationNumber.toLowerCase().includes(q) ||
        s.userFullName.toLowerCase().includes(q) ||
        s.userEmail.toLowerCase().includes(q);
      const matchesProg = !programFilter || s.programId === Number(programFilter);
      const matchesDept = !departmentFilter || s.departmentId === Number(departmentFilter);
      const matchesYear = !academicYearFilter || s.academicYearId === Number(academicYearFilter);
      const matchesLevel = !yearLevelFilter || s.yearOfStudy === Number(yearLevelFilter);
      const matchesSec =
        !sectionFilter || (s.section || "").trim().toUpperCase() === sectionFilter;
      const matchesStatus =
        !statusFilter ||
        (statusFilter === "ACTIVE" && s.isActive !== false) ||
        (statusFilter === "INACTIVE" && s.isActive === false);
      return (
        matchesSearch &&
        matchesProg &&
        matchesDept &&
        matchesYear &&
        matchesLevel &&
        matchesSec &&
        matchesStatus
      );
    });
  }, [
    students,
    search,
    programFilter,
    departmentFilter,
    academicYearFilter,
    yearLevelFilter,
    sectionFilter,
    statusFilter,
  ]);

  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredStudents.slice(start, start + pageSize);
  }, [filteredStudents, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredStudents.length / pageSize) || 1;

  const selectedStudents = useMemo(
    () => students.filter((s) => selectedIds.includes(s.id)),
    [students, selectedIds]
  );

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(paginatedStudents.map((s) => s.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openRegisterModal = () => {
    const defaultProg = programs.find((p) => p.isActive) || programs[0];
    const defaultDept = defaultProg
      ? departments.find((d) => d.programId === defaultProg.id)
      : departments[0];
    const defaultAy = academicYears.find((y) => y.isCurrent) || academicYears[0];

    setCreateMode(unassignedStudentUsers.length > 0 ? "existing_account" : "new_account");
    setFirstName("");
    setLastName("");
    setEmail("");
    setPassword("");
    setPhone("");
    setCreateForm({
      userId: unassignedStudentUsers[0]?.id || 0,
      programId: defaultProg?.id || "",
      departmentId: defaultDept?.id || "",
      admissionAcademicYearId: defaultAy?.id || "",
      academicYearId: defaultAy?.id || "",
      registrationNumber: unassignedStudentUsers[0]
        ? `STU-${String(unassignedStudentUsers[0].id).padStart(4, "0")}`
        : "",
      yearOfStudy: 1,
      section: "A",
      isActive: true,
    });
    setShowCreateModal(true);
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setPageError(null);
    setSuccess(null);

    if (!createForm.programId || !createForm.departmentId || !createForm.academicYearId) {
      toast.error("Program, Department, and Current Academic Year are required.");
      return;
    }

    setSubmitting(true);
    try {
      let targetUserId = createForm.userId;

      if (createMode === "new_account") {
        const userRes = await apiClient.post<ApiResponse<User>>("/users", {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
          roles: ["ROLE_STUDENT"],
        });
        if (!userRes.data.success || !userRes.data.data?.id) {
          throw new Error(userRes.data.message || "Failed to create student user account");
        }
        targetUserId = userRes.data.data.id;
      }

      if (!targetUserId) {
        toast.error("Please select or create a student user account.");
        setSubmitting(false);
        return;
      }

      const regNo =
        createForm.registrationNumber.trim().toUpperCase() ||
        `STU-${String(targetUserId).padStart(4, "0")}`;

      await academicApi.createStudent({
        userId: targetUserId,
        programId: Number(createForm.programId),
        departmentId: Number(createForm.departmentId),
        admissionAcademicYearId: Number(
          createForm.admissionAcademicYearId || createForm.academicYearId
        ),
        academicYearId: Number(createForm.academicYearId),
        registrationNumber: regNo,
        yearOfStudy: createForm.yearOfStudy || 1,
        section: (createForm.section || "A").trim().toUpperCase(),
        isActive: createForm.isActive,
      });

      setSuccess(`Student ${regNo} registered centrally.`);
      toast.success(`Student ${regNo} registered centrally`);
      setShowCreateModal(false);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to register student"));
    } finally {
      setSubmitting(false);
    }
  };

  const openEditStudentModal = (student: Student) => {
    setEditingStudent(student);
    setEditForm({
      userId: student.userId,
      programId: student.programId,
      departmentId: student.departmentId || "",
      admissionAcademicYearId: student.admissionAcademicYearId || student.academicYearId || "",
      academicYearId: student.academicYearId || "",
      registrationNumber: student.registrationNumber,
      yearOfStudy: student.yearOfStudy || 1,
      section: student.section || "A",
      isActive: student.isActive !== false,
    });
    setShowEditModal(true);
  };

  const handleSaveEditStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setSubmitting(true);
    try {
      await academicApi.updateStudent(editingStudent.id, {
        userId: editingStudent.userId,
        programId: Number(editForm.programId),
        departmentId: editForm.departmentId ? Number(editForm.departmentId) : null,
        admissionAcademicYearId: editForm.admissionAcademicYearId
          ? Number(editForm.admissionAcademicYearId)
          : null,
        academicYearId: editForm.academicYearId ? Number(editForm.academicYearId) : null,
        registrationNumber: editForm.registrationNumber.trim().toUpperCase(),
        yearOfStudy: editForm.yearOfStudy || 1,
        section: (editForm.section || "A").trim().toUpperCase(),
        isActive: editForm.isActive,
      });
      toast.success("Student academic record updated (historical enrollments preserved)");
      setShowEditModal(false);
      setEditingStudent(null);
      setSelectedIds([]);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to update student record"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSelectedStatuses = async (targetActive: boolean) => {
    const targets = selectedStudents.filter((s) => (s.isActive !== false) !== targetActive);
    if (targets.length === 0) return;

    try {
      await Promise.all(targets.map((s) => academicApi.toggleStudentStatus(s.id, targetActive)));
      toast.success(
        `${targets.length} student${targets.length === 1 ? "" : "s"} ${
          targetActive ? "activated" : "deactivated"
        }`
      );
      setSelectedIds([]);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to update student status"));
    }
  };

  const handleExecuteCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvFile) {
      toast.error("Please select a CSV file");
      return;
    }
    setImporting(true);
    try {
      const res = await academicApi.importStudentsCsv(csvFile, {
        programId: importProgramId ? Number(importProgramId) : undefined,
        departmentId: importDepartmentId ? Number(importDepartmentId) : undefined,
        academicYearId: importAcademicYearId ? Number(importAcademicYearId) : undefined,
        yearOfStudy: importYearOfStudy || 1,
        section: importSection.trim().toUpperCase() || "A",
      });
      setImportResult(res.data);
      toast.success(`Imported ${res.data.successfulRecords} student record(s)`);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to import students CSV"));
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadCsvTemplate = () => {
    const progCode =
      programs.find((p) => p.id === Number(importProgramId))?.code ||
      programs[0]?.code ||
      "CS";
    const deptCode =
      departments.find((d) => d.id === Number(importDepartmentId))?.code ||
      departments[0]?.code ||
      "COMP";
    const ayName =
      academicYears.find((y) => y.id === Number(importAcademicYearId))?.name ||
      academicYears[0]?.name ||
      "2026/2027";
    const csv =
      `email,firstName,lastName,registrationNumber,programCode,departmentCode,academicYearName,yearOfStudy,section\n` +
      `cs001@college.edu,Student,One,CS001,${progCode},${deptCode},${ayName},2,A\n` +
      `cs002@college.edu,Student,Two,CS002,${progCode},${deptCode},${ayName},2,A\n`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "students_import_template.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExport = () => {
    exportToCsv(
      "students_export",
      filteredStudents.map((s) => ({
        StudentID: s.registrationNumber,
        FullName: s.userFullName,
        Email: s.userEmail,
        Program: s.programName || s.programCode || "",
        Department: s.departmentName || "",
        AcademicYear: s.academicYearName || "",
        YearLevel: `Year ${s.yearOfStudy}`,
        Section: s.section || "A",
        Status: s.isActive !== false ? "Active" : "Inactive",
      })),
      [
        { key: "StudentID", label: "Student ID" },
        { key: "FullName", label: "Full Name" },
        { key: "Email", label: "Email" },
        { key: "Program", label: "Degree Program" },
        { key: "Department", label: "Department" },
        { key: "AcademicYear", label: "Current Academic Year" },
        { key: "YearLevel", label: "Year Level" },
        { key: "Section", label: "Section" },
        { key: "Status", label: "Status" },
      ]
    );
  };

  const createModalDepartments = useMemo(() => {
    if (!createForm.programId) return departments;
    return departments.filter((d) => d.programId === Number(createForm.programId));
  }, [departments, createForm.programId]);

  const importModalDepartments = useMemo(() => {
    if (!importProgramId) return departments;
    return departments.filter((d) => d.programId === Number(importProgramId));
  }, [departments, importProgramId]);

  const cornerActions = (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          setImportResult(null);
          setCsvFile(null);
          setImportProgramId(programs[0]?.id ? String(programs[0].id) : "");
          setImportDepartmentId(departments[0]?.id ? String(departments[0].id) : "");
          setImportAcademicYearId(academicYears[0]?.id ? String(academicYears[0].id) : "");
          setShowImportModal(true);
        }}
        className="h-9 border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100 text-xs font-semibold gap-1.5"
      >
        <UploadCloud className="w-3.5 h-3.5" />
        Bulk Import
      </Button>

      {selectedStudents.length > 0 && (
        <div className="inline-flex items-center gap-1.5 bg-blue-50/80 border border-blue-200 rounded-lg px-2 py-1 animate-in fade-in duration-150">
          <span className="text-[11px] font-semibold text-blue-800 px-1">
            {selectedStudents.length} selected
          </span>
          {selectedStudents.length === 1 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openEditStudentModal(selectedStudents[0])}
              title="Edit student record"
              aria-label="Edit student record"
              className="h-7 w-7 p-0 bg-white border-blue-200 text-blue-700 hover:bg-blue-100"
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
          )}
          {selectedStudents.some((s) => s.isActive !== false) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleToggleSelectedStatuses(false)}
              title="Deactivate selected student(s)"
              className="h-7 px-2 bg-white border-red-200 text-red-700 hover:bg-red-50 gap-1"
            >
              <PowerOff className="w-3.5 h-3.5" />
            </Button>
          )}
          {selectedStudents.some((s) => s.isActive === false) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleToggleSelectedStatuses(true)}
              title="Activate selected student(s)"
              className="h-7 px-2 bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-50 gap-1"
            >
              <Power className="w-3.5 h-3.5" />
            </Button>
          )}
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            aria-label="Clear selection"
            className="p-0.5 text-blue-600 hover:text-blue-900"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <DashboardShell allowedRoles={["ROLE_ADMIN", "ROLE_EXAM_OFFICER"]}>
      <div className="space-y-5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2.5">
              <GraduationCap className="w-6 h-6 text-blue-600" />
              Student Management
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Centralized student accounts and cohort placement (Program, Department, Academic Year, Year Level, and Section)
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-200">
              {students.length} Total Students
            </span>
            <span className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
              {students.filter((s) => s.isActive !== false).length} Active
            </span>
          </div>
        </div>

        <AdminPageToolbar
          title="Students"
          subtitle="Central academic student records"
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setCurrentPage(1);
          }}
          searchPlaceholder="Search Student ID, name, or email..."
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          primaryActionLabel="Register Student"
          onPrimaryAction={openRegisterModal}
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
                  aria-label="Filter by Degree Program"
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
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <select
                  value={academicYearFilter}
                  onChange={(e) => {
                    setAcademicYearFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by Academic Year"
                  className="bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="">All Academic Years</option>
                  {academicYears.map((ay) => (
                    <option key={ay.id} value={ay.id}>
                      {ay.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-800">
                <Layers className="w-3.5 h-3.5 text-slate-500" />
                <select
                  value={yearLevelFilter}
                  onChange={(e) => {
                    setYearLevelFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by Year Level"
                  className="bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="">All Year Levels</option>
                  {[1, 2, 3, 4, 5].map((yr) => (
                    <option key={yr} value={yr}>
                      Year {yr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-800">
                <span>Sec:</span>
                <select
                  value={sectionFilter}
                  onChange={(e) => {
                    setSectionFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by Section"
                  className="bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="">All</option>
                  {availableSections.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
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

              {(programFilter ||
                departmentFilter ||
                academicYearFilter ||
                yearLevelFilter ||
                sectionFilter ||
                statusFilter ||
                search) && (
                <button
                  type="button"
                  onClick={() => {
                    setProgramFilter("");
                    setDepartmentFilter("");
                    setAcademicYearFilter("");
                    setYearLevelFilter("");
                    setSectionFilter("");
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
                          paginatedStudents.length > 0 &&
                          paginatedStudents.every((s) => selectedIds.includes(s.id))
                        }
                        onChange={handleSelectAll}
                        aria-label="Select all students on page"
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                    </th>
                    <th className="py-3.5 px-4">Student ID</th>
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">Program</th>
                    <th className="py-3.5 px-4">Department</th>
                    <th className="py-3.5 px-4">Academic Year</th>
                    <th className="py-3.5 px-4">Year Level</th>
                    <th className="py-3.5 px-4">Section</th>
                    <th className="py-3.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {isLoading ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        Loading student records...
                      </td>
                    </tr>
                  ) : paginatedStudents.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-500">
                        No students match the current filters.
                      </td>
                    </tr>
                  ) : (
                    paginatedStudents.map((st) => {
                      const isSelected = selectedIds.includes(st.id);
                      return (
                        <tr
                          key={st.id}
                          onClick={() => router.push(`/admin/students/${st.id}`)}
                          className={`transition-colors cursor-pointer ${
                            isSelected ? "bg-blue-50/60" : "hover:bg-blue-50/40"
                          }`}
                        >
                          <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelect(st.id)}
                              aria-label={`Select student ${st.registrationNumber}`}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-blue-700">
                            {st.registrationNumber}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900">{st.userFullName}</div>
                          </td>
                          <td className="py-3.5 px-4 font-medium text-slate-800">
                            {st.programCode ? `${st.programCode} · ` : ""}
                            {st.programName || "—"}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">{st.departmentName || "—"}</td>
                          <td className="py-3.5 px-4 text-slate-700">
                            <div>{st.academicYearName || "—"}</div>
                            {st.admissionAcademicYearName &&
                              st.admissionAcademicYearName !== st.academicYearName && (
                                <div className="text-[10px] text-slate-400">
                                  Admitted: {st.admissionAcademicYearName}
                                </div>
                              )}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-800">
                            Year {st.yearOfStudy}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                              Sec {st.section || "A"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <Badge variant={st.isActive !== false ? "success" : "secondary"}>
                              {st.isActive !== false ? "Active" : "Inactive"}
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
              totalItems={filteredStudents.length}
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
            {paginatedStudents.map((st) => (
              <div
                key={st.id}
                onClick={() => router.push(`/admin/students/${st.id}`)}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:border-blue-400 hover:shadow-md transition-all space-y-2.5 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                    {st.registrationNumber}
                  </span>
                  <Badge variant={st.isActive !== false ? "success" : "secondary"}>
                    {st.isActive !== false ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div>
                  <div className="font-semibold text-slate-900 text-sm">{st.userFullName}</div>
                </div>
                <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                  <div>Program: {st.programName || "—"}</div>
                  <div>Department: {st.departmentName || "—"}</div>
                  <div>
                    Cohort: Year {st.yearOfStudy} · Sec {st.section || "A"} ({st.academicYearName || "—"})
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Register Student Modal (Create New Login + Student OR Link Existing) */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 text-slate-900 max-w-2xl w-full rounded-2xl shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-blue-600" />
                    Register Student Record
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    One central student account and academic placement across Program, Department, Academic Year, Year Level, and Section.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  aria-label="Close modal"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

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
                  Create New Account + Student Record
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
                  Link Existing Student User ({unassignedStudentUsers.length})
                </button>
              </div>

              <form onSubmit={handleCreateStudent} className="space-y-4">
                {createMode === "new_account" ? (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Student Login Credentials
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                          First Name
                        </label>
                        <Input
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="e.g. Abel"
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
                          placeholder="e.g. Tesfaye"
                          required
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                          Email Address
                        </label>
                        <Input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="student@college.edu"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                          Initial Password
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
                      Select Unassigned Student User Account
                    </label>
                    {unassignedStudentUsers.length === 0 ? (
                      <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                        No unassigned student user accounts remain. Switch to &quot;Create New Account + Student Record&quot; above.
                      </div>
                    ) : (
                      <select
                        value={createForm.userId || ""}
                        onChange={(e) => {
                          const uid = Number(e.target.value);
                          setCreateForm((prev) => ({
                            ...prev,
                            userId: uid,
                            registrationNumber: uid ? `STU-${String(uid).padStart(4, "0")}` : "",
                          }));
                        }}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900"
                        required
                      >
                        <option value="">-- Select Student User --</option>
                        {unassignedStudentUsers.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.firstName} {u.lastName} ({u.email})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                      Student ID / Reg No
                    </label>
                    <Input
                      value={createForm.registrationNumber}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          registrationNumber: e.target.value.toUpperCase(),
                        })
                      }
                      placeholder="e.g. CS001"
                      className="font-mono uppercase"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                      Year Level
                    </label>
                    <select
                      value={createForm.yearOfStudy}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, yearOfStudy: Number(e.target.value) })
                      }
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm"
                      required
                    >
                      {[1, 2, 3, 4, 5].map((yr) => (
                        <option key={yr} value={yr}>
                          Year {yr}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                      Section
                    </label>
                    <Input
                      value={createForm.section}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, section: e.target.value.toUpperCase() })
                      }
                      placeholder="e.g. A"
                      maxLength={20}
                      className="uppercase"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                      Degree Program
                    </label>
                    <select
                      value={createForm.programId}
                      onChange={(e) => {
                        const pid = e.target.value ? Number(e.target.value) : "";
                        const firstDept = pid
                          ? departments.find((d) => d.programId === pid)?.id || ""
                          : "";
                        setCreateForm({ ...createForm, programId: pid, departmentId: firstDept });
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
                      Department
                    </label>
                    <select
                      value={createForm.departmentId}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          departmentId: e.target.value ? Number(e.target.value) : "",
                        })
                      }
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm"
                      required
                    >
                      <option value="">Select Department</option>
                      {createModalDepartments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.code} — {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                      Admission Academic Year
                    </label>
                    <select
                      value={createForm.admissionAcademicYearId}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          admissionAcademicYearId: e.target.value ? Number(e.target.value) : "",
                        })
                      }
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm"
                    >
                      <option value="">Same as Current Academic Year</option>
                      {academicYears.map((ay) => (
                        <option key={ay.id} value={ay.id}>
                          {ay.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                      Current Academic Year
                    </label>
                    <select
                      value={createForm.academicYearId}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          academicYearId: e.target.value ? Number(e.target.value) : "",
                        })
                      }
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm"
                      required
                    >
                      <option value="">Select Academic Year</option>
                      {academicYears.map((ay) => (
                        <option key={ay.id} value={ay.id}>
                          {ay.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                  >
                    {submitting ? "Registering..." : "Register Student"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Student Modal */}
        <StudentCohortModal
          open={showEditModal}
          editingStudent={editingStudent}
          form={editForm}
          setForm={setEditForm}
          unassignedStudentUsers={unassignedStudentUsers}
          programs={programs}
          departments={departments}
          academicYears={academicYears}
          submitting={submitting}
          onClose={() => {
            setShowEditModal(false);
            setEditingStudent(null);
          }}
          onSubmit={handleSaveEditStudent}
        />

        {/* Bulk CSV Import Modal */}
        {showImportModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 text-slate-900 max-w-xl w-full rounded-2xl shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-blue-600" />
                    Bulk Import Students (CSV)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Creates central user accounts and student cohort placements in one transaction.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  aria-label="Close modal"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleExecuteCsvImport} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                    CSV File
                  </label>
                  <Input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                      Default Program (Fallback)
                    </label>
                    <select
                      value={importProgramId}
                      onChange={(e) => {
                        setImportProgramId(e.target.value);
                        setImportDepartmentId("");
                      }}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-sm"
                    >
                      <option value="">Use CSV column</option>
                      {programs.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code} — {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                      Default Department (Fallback)
                    </label>
                    <select
                      value={importDepartmentId}
                      onChange={(e) => setImportDepartmentId(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-sm"
                    >
                      <option value="">Use CSV column</option>
                      {importModalDepartments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.code} — {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                      Default Academic Year
                    </label>
                    <select
                      value={importAcademicYearId}
                      onChange={(e) => setImportAcademicYearId(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-sm"
                    >
                      <option value="">Use CSV column</option>
                      {academicYears.map((ay) => (
                        <option key={ay.id} value={ay.id}>
                          {ay.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                      Default Year Level
                    </label>
                    <select
                      value={importYearOfStudy}
                      onChange={(e) => setImportYearOfStudy(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-sm"
                    >
                      {[1, 2, 3, 4, 5].map((yr) => (
                        <option key={yr} value={yr}>
                          Year {yr}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                      Default Section
                    </label>
                    <Input
                      value={importSection}
                      onChange={(e) => setImportSection(e.target.value.toUpperCase())}
                      maxLength={20}
                      className="uppercase"
                    />
                  </div>
                </div>

                {importResult && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-2">
                    <div className="font-semibold text-slate-800">
                      Processed {importResult.totalRecords}:{" "}
                      <span className="text-emerald-700">
                        {importResult.successfulRecords} succeeded
                      </span>{" "}
                      ·{" "}
                      <span className="text-red-600">{importResult.failedRecords} failed</span>
                    </div>
                    {importResult.errors.length > 0 && (
                      <ul className="max-h-28 overflow-y-auto space-y-1 text-red-700">
                        {importResult.errors.map((err, i) => (
                          <li key={i}>
                            Row {err.rowNumber} ({err.identifier}): {err.message}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleDownloadCsvTemplate}
                    className="gap-1.5 text-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    CSV Template
                  </Button>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowImportModal(false)}
                    >
                      Close
                    </Button>
                    <Button
                      type="submit"
                      disabled={importing || !csvFile}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                    >
                      {importing ? "Importing..." : "Run Bulk Import"}
                    </Button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
