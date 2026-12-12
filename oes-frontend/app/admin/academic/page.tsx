"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { academicApi } from "@/lib/api/academic";
import { apiClient } from "@/lib/api/client";
import { ApiResponse, User } from "@/types/auth";
import {
  Department,
  Program,
  AcademicYear,
  Semester,
  Course,
  CourseOffering,
  Enrollment,
  Student,
  Instructor,
  BulkImportResult,
} from "@/types/academic";
import {
  AssignmentDetailsModal,
  AssignmentFormState,
  AssignmentModal,
  EnrollStudentModal,
  InstructorFormState,
  InstructorModal,
  ProgramFormState,
  ProgramModal,
  SemesterFormState,
  StudentCohortFormState,
  YearFormState,
  YearSemesterModal,
} from "@/components/admin/academic/AcademicHubModals";
import {
  FullScreenToggleButton,
  ListPagination,
  paginateItems,
} from "@/components/admin/academic/ListPagination";
import {
  AcademicHubFullScreenList,
  FullScreenListType,
} from "@/components/admin/academic/AcademicHubFullScreenList";
import { StudentScopeBadges } from "@/components/admin/academic/StudentScopeBadges";
import { ReviewCohortEnrollmentModal } from "@/components/admin/academic/ReviewCohortEnrollmentModal";
import {
  StudentCohortModal,
  StudentRecordFormState,
} from "@/components/admin/academic/StudentCohortModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  GraduationCap,
  BookOpen,
  Building2,
  Users,
  UploadCloud,
  FileSpreadsheet,
  Plus,
  CheckCircle2,
  AlertCircle,
  Download,
  Search,
  Filter,
  Eye,
  Edit2,
  Power,
  RefreshCw,
  UserPlus,
  UserMinus,
  X,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";

type RecordsTab = "students" | "instructors" | "bulk-import";

function formatDegreeType(degreeType?: string): string {
  if (!degreeType) return "Degree Program";
  return degreeType
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function getApiErrorMessage(err: unknown, fallback: string): string {
  const error = err as { response?: { data?: { message?: string } }; message?: string };
  return error?.response?.data?.message || error?.message || fallback;
}

function isSemesterActiveByDate(sem: Semester, todayIso: string): boolean {
  if (!todayIso) return Boolean(sem.isCurrent);
  return sem.startDate <= todayIso && sem.endDate >= todayIso;
}

export default function AdminAcademicHubPage() {
  // Core Institutional Reference Data
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [allInstructors, setAllInstructors] = useState<Instructor[]>([]);
  const [instructorUsers, setInstructorUsers] = useState<User[]>([]);
  const [studentUsers, setStudentUsers] = useState<User[]>([]);
  const [allRegisteredStudents, setAllRegisteredStudents] = useState<Student[]>([]);

  // Cascading Scope State — starts with NO Degree Program selected
  const [programSearch, setProgramSearch] = useState("");
  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(null);
  const [selectedSemesterId, setSelectedSemesterId] = useState<number | null>(null);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(null);
  const [selectedYearLevel, setSelectedYearLevel] = useState<number | null>(null);
  const [selectedOfferingId, setSelectedOfferingId] = useState<number | null>(null);
  const [recordsTab, setRecordsTab] = useState<RecordsTab>("students");
  const [recordSearch, setRecordSearch] = useState("");

  // Full-Screen List Mode
  const [fullscreenList, setFullscreenList] = useState<FullScreenListType | null>(null);

  // Pagination state (5 items per page across every list)
  const [programPage, setProgramPage] = useState(1);
  const [semesterPage, setSemesterPage] = useState(1);
  const [departmentPage, setDepartmentPage] = useState(1);
  const [coursePage, setCoursePage] = useState(1);
  const [studentPage, setStudentPage] = useState(1);
  const [facultyPage, setFacultyPage] = useState(1);

  // Client-only date keys (avoids Next.js prerender unstable Date error)
  const [todayIso, setTodayIso] = useState<string>("");
  const [tomorrowIso, setTomorrowIso] = useState<string>("");

  // Scoped Data (fetched from backend when scope changes)
  const [programOfferings, setProgramOfferings] = useState<CourseOffering[]>([]);
  const [programCourses, setProgramCourses] = useState<Course[]>([]);
  const [loadingOfferings, setLoadingOfferings] = useState(false);
  const [offeringsError, setOfferingsError] = useState<string | null>(null);

  const [programStudents, setProgramStudents] = useState<Student[]>([]);
  const [courseEnrollments, setCourseEnrollments] = useState<Enrollment[]>([]);
  const [scopedInstructors, setScopedInstructors] = useState<Instructor[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [recordsError, setRecordsError] = useState<string | null>(null);

  // Modals & Submitting State
  const [submitting, setSubmitting] = useState(false);
  const [showProgramModal, setShowProgramModal] = useState(false);
  const [editingProgram, setEditingProgram] = useState<Program | null>(null);
  const [deactivatingProgram, setDeactivatingProgram] = useState<Program | null>(null);
  const [showYearSemesterModal, setShowYearSemesterModal] = useState(false);
  const [yearSemesterMode, setYearSemesterMode] = useState<"semester" | "year">("semester");
  const [editingYear, setEditingYear] = useState<AcademicYear | null>(null);
  const [editingSemester, setEditingSemester] = useState<Semester | null>(null);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [editingOffering, setEditingOffering] = useState<CourseOffering | null>(null);
  const [viewingOffering, setViewingOffering] = useState<CourseOffering | null>(null);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showReviewCohortModal, setShowReviewCohortModal] = useState(false);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [selectedEnrollStudentKey, setSelectedEnrollStudentKey] = useState<string>("");
  const [showInstructorModal, setShowInstructorModal] = useState(false);
  const [studentYearFilter, setStudentYearFilter] = useState<string>("");
  const [studentSectionFilter, setStudentSectionFilter] = useState<string>("");
  const [studentStatusFilter, setStudentStatusFilter] = useState<string>("");

  // Forms
  const [programForm, setProgramForm] = useState<ProgramFormState>({
    name: "",
    code: "",
    degreeType: "Bachelor of Science",
    durationYears: 4,
    isActive: true,
  });

  const [yearForm, setYearForm] = useState<YearFormState>({
    name: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
  });

  const [semesterForm, setSemesterForm] = useState<SemesterFormState>({
    academicYearId: 0,
    name: "",
    semesterNumber: 1,
    startDate: "",
    endDate: "",
    isCurrent: false,
  });

  const [assignmentForm, setAssignmentForm] = useState<AssignmentFormState>({
    courseId: 0,
    programId: "",
    academicYearId: "",
    semesterId: 0,
    studentYearLevel: "1",
    instructorId: 0,
    section: "A",
    maxStudents: 50,
    isActive: true,
  });

  const [instructorForm, setInstructorForm] = useState<InstructorFormState>({
    userId: 0,
    departmentId: 0,
    employeeId: "",
    specialization: "General Faculty",
  });

  const [studentCohortForm, setStudentCohortForm] = useState<StudentCohortFormState>({
    departmentId: "",
    academicYearId: "",
    yearOfStudy: 1,
    registrationNumber: "",
  });

  const [studentRecordForm, setStudentRecordForm] = useState<StudentRecordFormState>({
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

  // Bulk CSV Import State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [autoEnrollOnImport, setAutoEnrollOnImport] = useState(false);
  const [importDepartmentId, setImportDepartmentId] = useState<number | "">("");
  const [importAcademicYearId, setImportAcademicYearId] = useState<number | "">("");
  const [importYearOfStudy, setImportYearOfStudy] = useState<number>(1);
  const [importSection, setImportSection] = useState<string>("A");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<BulkImportResult | null>(null);

  useEffect(() => {
    const now = new Date();
    const formatLocalIso = (d: Date) => {
      const yr = d.getFullYear();
      const mo = String(d.getMonth() + 1).padStart(2, "0");
      const da = String(d.getDate()).padStart(2, "0");
      return `${yr}-${mo}-${da}`;
    };
    setTodayIso(formatLocalIso(now));
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    setTomorrowIso(formatLocalIso(tomorrow));
  }, []);

  // Load initial structural metadata
  const loadFoundationData = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const [deptRes, progRes, yearRes, semRes, courseRes, insRes, allStudentsRes, usersRes] = await Promise.all([
        academicApi.getDepartments(),
        academicApi.getPrograms(),
        academicApi.getAcademicYears(),
        academicApi.getAllSemesters(),
        academicApi.getCourses(),
        academicApi.getAllInstructors(),
        academicApi.getAllStudents().catch(() => null),
        apiClient.get<ApiResponse<{ content: User[] }>>("/users", { params: { size: 200 } }).catch(() => null),
      ]);

      const depts = deptRes.data || [];
      const progs = progRes.data || [];
      const years = yearRes.data || [];
      const sems = semRes.data || [];
      const courseList = courseRes.data || [];
      const insList = insRes.data || [];

      setDepartments(depts);
      setPrograms(progs);
      setAcademicYears(years);
      setSemesters(sems);
      setCourses(courseList);
      setAllInstructors(insList);
      setAllRegisteredStudents(allStudentsRes?.data || []);

      if (usersRes?.data?.success && usersRes.data.data) {
        const allUsers = usersRes.data.data.content;
        const insUsers = allUsers.filter((u) => u.roles.includes("ROLE_INSTRUCTOR"));
        setInstructorUsers(insUsers);
        setStudentUsers(
          allUsers.filter((u) => u.roles.includes("ROLE_STUDENT") && u.isActive)
        );
        if (insUsers.length > 0 && depts.length > 0) {
          setInstructorForm((prev) => ({
            ...prev,
            userId: prev.userId || insUsers[0].id,
            departmentId: prev.departmentId || depts[0].id,
            employeeId: prev.employeeId || `INS-${String(insUsers[0].id).padStart(3, "0")}`,
          }));
        }
      }

      if (years.length > 0) {
        setSemesterForm((prev) => ({
          ...prev,
          academicYearId: prev.academicYearId || years[0].id,
        }));
      }

      // Preserve existing selection if valid; do NOT auto-select on first visit
      setSelectedProgramId((prev) => (prev && progs.some((p) => p.id === prev) ? prev : null));
    } catch (err) {
      console.error(err);
      const msg = getApiErrorMessage(err, "Failed to load academic hub data from backend");
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFoundationData();
  }, [loadFoundationData]);

  // Derived sorted Semesters — Active Term by date first, then startDate descending
  const orderedSemesters = useMemo(() => {
    return [...semesters].sort((a, b) => {
      const aActive = isSemesterActiveByDate(a, todayIso);
      const bActive = isSemesterActiveByDate(b, todayIso);
      if (aActive !== bActive) return aActive ? -1 : 1;
      const aTime = new Date(a.startDate).getTime();
      const bTime = new Date(b.startDate).getTime();
      return bTime - aTime;
    });
  }, [semesters, todayIso]);

  // Keep cascade clean when Degree Program is cleared; do NOT auto-skip drill-down levels
  useEffect(() => {
    if (!selectedProgramId) {
      setSelectedSemesterId(null);
      setSelectedDepartmentId(null);
      setSelectedYearLevel(null);
      setSelectedOfferingId(null);
    }
  }, [selectedProgramId]);

  const filteredPrograms = useMemo(() => {
    const q = programSearch.trim().toLowerCase();
    if (!q) return programs;
    return programs.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.degreeType.toLowerCase().includes(q)
    );
  }, [programs, programSearch]);

  const selectedProgram = useMemo(
    () => programs.find((p) => p.id === selectedProgramId) || null,
    [programs, selectedProgramId]
  );

  const selectedProgramDepartments = useMemo(
    () =>
      selectedProgram
        ? departments.filter((d) => d.programId === selectedProgram.id)
        : [],
    [departments, selectedProgram]
  );

  useEffect(() => {
    if (selectedDepartmentId && !selectedProgramDepartments.some((d) => d.id === selectedDepartmentId)) {
      setSelectedDepartmentId(null);
      setSelectedYearLevel(null);
      setSelectedOfferingId(null);
    }
  }, [selectedDepartmentId, selectedProgramDepartments]);

  const selectedDepartment = useMemo(
    () => selectedProgramDepartments.find((d) => d.id === selectedDepartmentId) || null,
    [selectedProgramDepartments, selectedDepartmentId]
  );

  const selectedSemester = useMemo(
    () => semesters.find((s) => s.id === selectedSemesterId) || null,
    [semesters, selectedSemesterId]
  );

  const yearLevelsList = useMemo(() => {
    const duration = selectedProgram?.durationYears && selectedProgram.durationYears > 0
      ? selectedProgram.durationYears
      : 4;
    return Array.from({ length: duration }, (_, idx) => idx + 1);
  }, [selectedProgram]);

  const courseCountByYearLevel = useMemo(() => {
    const counts = new Map<number, number>();
    for (const o of programOfferings) {
      if (selectedSemesterId && o.semesterId !== selectedSemesterId) continue;
      if (selectedDepartmentId && o.departmentId !== selectedDepartmentId) continue;
      const yr = o.studentYearLevel || 1;
      counts.set(yr, (counts.get(yr) || 0) + 1);
    }
    return counts;
  }, [programOfferings, selectedSemesterId, selectedDepartmentId]);

  const studentCountByYearLevel = useMemo(() => {
    const counts = new Map<number, number>();
    for (const st of programStudents) {
      if (selectedDepartmentId && st.departmentId !== selectedDepartmentId) continue;
      if (selectedSemester?.academicYearId && st.academicYearId !== selectedSemester.academicYearId) continue;
      if (st.isActive === false) continue;
      const yr = st.yearOfStudy || 1;
      counts.set(yr, (counts.get(yr) || 0) + 1);
    }
    return counts;
  }, [programStudents, selectedDepartmentId, selectedSemester]);

  const courseCountByDepartment = useMemo(() => {
    const counts = new Map<number, number>();
    for (const o of programOfferings) {
      if (selectedSemesterId && o.semesterId !== selectedSemesterId) continue;
      if (o.departmentId) {
        counts.set(o.departmentId, (counts.get(o.departmentId) || 0) + 1);
      }
    }
    return counts;
  }, [programOfferings, selectedSemesterId]);

  const termOfferings = useMemo(() => {
    return programOfferings.filter((o) => {
      if (selectedSemesterId && o.semesterId !== selectedSemesterId) return false;
      if (selectedDepartmentId && o.departmentId !== selectedDepartmentId) return false;
      if (selectedYearLevel && (o.studentYearLevel || 1) !== selectedYearLevel) return false;
      return true;
    });
  }, [programOfferings, selectedSemesterId, selectedDepartmentId, selectedYearLevel]);

  const selectedOffering = useMemo(
    () => termOfferings.find((o) => o.id === selectedOfferingId) || null,
    [termOfferings, selectedOfferingId]
  );

  const courseCountBySemester = useMemo(() => {
    const counts = new Map<number, number>();
    for (const o of programOfferings) {
      counts.set(o.semesterId, (counts.get(o.semesterId) || 0) + 1);
    }
    return counts;
  }, [programOfferings]);

  // Fetch backend-scoped Course Assignments whenever selectedProgramId changes
  const fetchProgramScopedOfferings = useCallback(
    async (programId: number, preserveSelectedOfferingId?: number | null) => {
      try {
        setLoadingOfferings(true);
        setOfferingsError(null);
        const [offeringsRes, scopedCoursesRes] = await Promise.all([
          academicApi.getCourseOfferings(undefined, programId),
          academicApi.getCourses({ programId }),
        ]);
        const list = offeringsRes.data || [];
        setProgramOfferings(list);
        setProgramCourses(scopedCoursesRes.data || []);

        if (preserveSelectedOfferingId !== undefined) {
          const stillExists = list.some((o) => o.id === preserveSelectedOfferingId);
          setSelectedOfferingId(stillExists ? preserveSelectedOfferingId : null);
        }
      } catch (err) {
        console.error(err);
        const msg = getApiErrorMessage(err, "Failed to load scoped course assignments");
        setOfferingsError(msg);
        setProgramOfferings([]);
      } finally {
        setLoadingOfferings(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!selectedProgramId) {
      setProgramOfferings([]);
      setProgramCourses([]);
      setSelectedOfferingId(null);
      return;
    }
    fetchProgramScopedOfferings(selectedProgramId);
  }, [selectedProgramId, fetchProgramScopedOfferings]);

  // Auto-select the first Course Assignment in the current (program, semester, department)
  useEffect(() => {
    if (!selectedProgramId || loadingOfferings) return;
    setSelectedOfferingId((prev) => {
      if (prev && termOfferings.some((o) => o.id === prev)) return prev;
      return termOfferings.length > 0 ? termOfferings[0].id : null;
    });
  }, [selectedProgramId, selectedSemesterId, selectedDepartmentId, termOfferings, loadingOfferings]);

  // Fetch backend-scoped Students & Faculty whenever Program, Department, or Course Assignment changes
  const fetchScopedRecords = useCallback(
    async (programId: number, offeringId: number | null, departmentId: number | null) => {
      try {
        setLoadingRecords(true);
        setRecordsError(null);

        const [studentsRes, enrollmentsRes, instructorsRes] = await Promise.all([
          academicApi.getAllStudents(programId),
          offeringId !== null
            ? academicApi.getOfferingEnrolledStudents(offeringId)
            : Promise.resolve(null),
          academicApi.getAllInstructors(
            offeringId !== null
              ? { courseOfferingId: offeringId }
              : departmentId !== null
                ? { departmentId }
                : { programId }
          ),
        ]);

        setProgramStudents(studentsRes.data || []);
        setCourseEnrollments(enrollmentsRes?.data || []);
        setScopedInstructors(instructorsRes.data || []);
      } catch (err) {
        console.error(err);
        const msg = getApiErrorMessage(err, "Failed to load scoped students and faculty");
        setRecordsError(msg);
        setCourseEnrollments([]);
        setScopedInstructors([]);
      } finally {
        setLoadingRecords(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!selectedProgramId) {
      setProgramStudents([]);
      setCourseEnrollments([]);
      setScopedInstructors([]);
      return;
    }
    fetchScopedRecords(selectedProgramId, selectedOfferingId, selectedDepartmentId);
  }, [selectedProgramId, selectedOfferingId, selectedDepartmentId, fetchScopedRecords]);

  // Filtered Lists for Step 4
  const displayedEnrollments = useMemo(() => {
    const q = recordSearch.trim().toLowerCase();
    if (!q) return courseEnrollments;
    return courseEnrollments.filter(
      (e) =>
        e.studentName.toLowerCase().includes(q) ||
        e.studentRegistrationNumber.toLowerCase().includes(q) ||
        e.studentEmail.toLowerCase().includes(q)
    );
  }, [courseEnrollments, recordSearch]);

  const displayedProgramStudents = useMemo(() => {
    const q = recordSearch.trim().toLowerCase();
    return programStudents.filter((st) => {
      if (selectedDepartmentId && st.departmentId && st.departmentId !== selectedDepartmentId) {
        return false;
      }
      if (selectedSemester?.academicYearId && st.academicYearId && st.academicYearId !== selectedSemester.academicYearId) {
        return false;
      }
      if (studentYearFilter && String(st.yearOfStudy) !== studentYearFilter) {
        return false;
      }
      if (
        studentSectionFilter &&
        (st.section || "A").toUpperCase() !== studentSectionFilter.toUpperCase()
      ) {
        return false;
      }
      if (studentStatusFilter === "ACTIVE" && st.isActive === false) return false;
      if (studentStatusFilter === "INACTIVE" && st.isActive !== false) return false;
      if (!q) return true;
      return (
        st.userFullName.toLowerCase().includes(q) ||
        st.registrationNumber.toLowerCase().includes(q) ||
        st.userEmail.toLowerCase().includes(q) ||
        (st.departmentName && st.departmentName.toLowerCase().includes(q)) ||
        (st.section && st.section.toLowerCase().includes(q))
      );
    });
  }, [
    programStudents,
    selectedDepartmentId,
    selectedSemester,
    studentYearFilter,
    studentSectionFilter,
    studentStatusFilter,
    recordSearch,
  ]);

  const displayedInstructors = useMemo(() => {
    const q = recordSearch.trim().toLowerCase();
    if (!q) return scopedInstructors;
    return scopedInstructors.filter(
      (ins) =>
        ins.userFullName.toLowerCase().includes(q) ||
        ins.employeeId.toLowerCase().includes(q) ||
        ins.userEmail.toLowerCase().includes(q) ||
        (ins.departmentName && ins.departmentName.toLowerCase().includes(q))
    );
  }, [scopedInstructors, recordSearch]);

  const availableStudentsToEnroll = useMemo(() => {
    const activeStudentIds = new Set(
      courseEnrollments.filter((e) => e.status === "ACTIVE").map((e) => e.studentId)
    );
    return programStudents.filter((st) => !activeStudentIds.has(st.id));
  }, [programStudents, courseEnrollments]);

  useEffect(() => {
    setImportDepartmentId(selectedDepartmentId || selectedProgramDepartments[0]?.id || "");
  }, [selectedDepartmentId, selectedProgramDepartments]);

  useEffect(() => {
    setImportAcademicYearId(selectedSemester?.academicYearId || academicYears[0]?.id || "");
  }, [selectedSemester, academicYears]);

  const unassignedStudentUsers = useMemo(() => {
    const registeredUserIds = new Set(allRegisteredStudents.map((st) => st.userId));
    return studentUsers.filter((u) => !registeredUserIds.has(u.id));
  }, [studentUsers, allRegisteredStudents]);

  // Reset pagination cleanly when search or scope changes
  useEffect(() => {
    setProgramPage(1);
  }, [programSearch]);

  useEffect(() => {
    setSemesterPage(1);
    setDepartmentPage(1);
    setCoursePage(1);
    setStudentPage(1);
    setFacultyPage(1);
  }, [selectedProgramId]);

  useEffect(() => {
    setCoursePage(1);
    setStudentPage(1);
    setFacultyPage(1);
  }, [selectedSemesterId, selectedDepartmentId, selectedYearLevel]);

  useEffect(() => {
    setStudentPage(1);
    setFacultyPage(1);
  }, [selectedOfferingId, recordSearch]);

  // Paginated Slices (5 items per page across every list)
  const pagedPrograms = useMemo(
    () => paginateItems(filteredPrograms, programPage),
    [filteredPrograms, programPage]
  );
  const pagedSemesters = useMemo(
    () => paginateItems(orderedSemesters, semesterPage),
    [orderedSemesters, semesterPage]
  );
  const pagedDepartments = useMemo(
    () => paginateItems(selectedProgramDepartments, departmentPage),
    [selectedProgramDepartments, departmentPage]
  );
  const pagedOfferings = useMemo(
    () => paginateItems(termOfferings, coursePage),
    [termOfferings, coursePage]
  );
  const pagedEnrollments = useMemo(
    () => paginateItems(displayedEnrollments, studentPage),
    [displayedEnrollments, studentPage]
  );
  const pagedProgramStudents = useMemo(
    () => paginateItems(displayedProgramStudents, studentPage),
    [displayedProgramStudents, studentPage]
  );
  const pagedInstructors = useMemo(
    () => paginateItems(displayedInstructors, facultyPage),
    [displayedInstructors, facultyPage]
  );

  // Scope Switch Handlers (Drill-Down Navigation)
  const handleSelectProgram = (programId: number) => {
    setSelectedProgramId(programId);
    setSelectedSemesterId(null);
    setSelectedDepartmentId(null);
    setSelectedYearLevel(null);
    setSelectedOfferingId(null);
    setRecordSearch("");
    setImportResult(null);
  };

  const handleSelectSemester = (semesterId: number) => {
    setSelectedSemesterId(semesterId);
    setSelectedDepartmentId(null);
    setSelectedYearLevel(null);
    setSelectedOfferingId(null);
    setRecordSearch("");
  };

  const handleSelectDepartment = (departmentId: number) => {
    setSelectedDepartmentId(departmentId);
    setSelectedYearLevel(null);
    setSelectedOfferingId(null);
    setRecordSearch("");
  };

  const handleSelectYearLevel = (yr: number) => {
    setSelectedYearLevel(yr);
    setSelectedOfferingId(null);
    setRecordSearch("");
  };

  const handleSelectOffering = (offeringId: number) => {
    setSelectedOfferingId(offeringId);
    setRecordsTab("students");
    setRecordSearch("");
  };

  const handleBackStep = () => {
    setRecordSearch("");
    if (selectedOfferingId !== null) {
      setSelectedOfferingId(null);
    } else if (selectedYearLevel !== null) {
      setSelectedYearLevel(null);
    } else if (selectedDepartmentId !== null) {
      setSelectedDepartmentId(null);
    } else if (selectedSemesterId !== null) {
      setSelectedSemesterId(null);
    } else if (selectedProgramId !== null) {
      setSelectedProgramId(null);
    }
  };

  // Modal Open Helpers
  const openCreateProgramModal = () => {
    setEditingProgram(null);
    setProgramForm({
      name: "",
      code: "",
      degreeType: "Bachelor of Science",
      durationYears: 4,
      isActive: true,
    });
    setShowProgramModal(true);
  };

  const openEditProgramModal = (program: Program) => {
    setEditingProgram(program);
    setProgramForm({
      name: program.name,
      code: program.code,
      degreeType: program.degreeType,
      durationYears: program.durationYears,
      isActive: program.isActive,
    });
    setShowProgramModal(true);
  };

  const openYearSemesterModal = () => {
    setEditingYear(null);
    setEditingSemester(null);
    setYearSemesterMode(academicYears.length === 0 ? "year" : "semester");
    setYearForm({ name: "", startDate: "", endDate: "", isCurrent: false });
    setSemesterForm((prev) => ({
      ...prev,
      academicYearId:
        selectedSemester?.academicYearId ||
        prev.academicYearId ||
        academicYears[0]?.id ||
        0,
      name: "",
      semesterNumber: 1,
      startDate: "",
      endDate: "",
      isCurrent: false,
    }));
    setShowYearSemesterModal(true);
  };

  const openEditYearModal = (yr: AcademicYear) => {
    setEditingSemester(null);
    setEditingYear(yr);
    setYearSemesterMode("year");
    setYearForm({
      name: yr.name,
      startDate: yr.startDate,
      endDate: yr.endDate,
      isCurrent: yr.isCurrent,
    });
    setShowYearSemesterModal(true);
  };

  const openEditSemesterModal = (sem: Semester) => {
    setEditingYear(null);
    setEditingSemester(sem);
    setYearSemesterMode("semester");
    setSemesterForm({
      academicYearId: sem.academicYearId,
      name: sem.name,
      semesterNumber: sem.semesterNumber,
      startDate: sem.startDate,
      endDate: sem.endDate,
      isCurrent: sem.isCurrent,
    });
    setShowYearSemesterModal(true);
  };

  const openCreateStudentModal = () => {
    const firstUid = unassignedStudentUsers[0]?.id || 0;
    const defaultYearId = selectedSemester?.academicYearId || academicYears[0]?.id || "";
    setEditingStudent(null);
    setStudentRecordForm({
      userId: firstUid,
      programId: selectedProgramId || programs[0]?.id || "",
      departmentId: selectedDepartmentId || selectedProgramDepartments[0]?.id || "",
      admissionAcademicYearId: defaultYearId,
      academicYearId: defaultYearId,
      registrationNumber: firstUid ? `STU-${String(firstUid).padStart(4, "0")}` : "",
      yearOfStudy: selectedOffering?.studentYearLevel || 1,
      section: selectedOffering?.section || "A",
      isActive: true,
    });
    setShowStudentModal(true);
  };

  const openEditStudentModal = (st: Student) => {
    setEditingStudent(st);
    setStudentRecordForm({
      userId: st.userId,
      programId: st.programId,
      departmentId: st.departmentId || "",
      admissionAcademicYearId: st.admissionAcademicYearId || st.academicYearId || "",
      academicYearId: st.academicYearId || "",
      registrationNumber: st.registrationNumber,
      yearOfStudy: st.yearOfStudy || 1,
      section: st.section || "A",
      isActive: st.isActive !== false,
    });
    setShowStudentModal(true);
  };

  const openAssignCourseModal = () => {
    const targetYearId = selectedSemester?.academicYearId ?? academicYears[0]?.id;
    const deptCourses = selectedDepartmentId
      ? programCourses.filter((c) => c.departmentId === selectedDepartmentId)
      : selectedProgram
        ? programCourses.filter((c) => c.programId === selectedProgram.id)
        : courses;
    const yearMatchedCourses = selectedYearLevel
      ? deptCourses.filter((c) => (c.yearLevel || 1) === selectedYearLevel)
      : deptCourses;
    const defaultCourse = yearMatchedCourses[0] || deptCourses[0];
    const defaultCourseId = defaultCourse?.id || 0;

    setEditingOffering(null);
    setAssignmentForm({
      courseId: defaultCourseId,
      programId: selectedProgram ? String(selectedProgram.id) : "",
      academicYearId: targetYearId ? String(targetYearId) : "",
      semesterId: selectedSemesterId || semesters[0]?.id || 0,
      studentYearLevel: selectedYearLevel
        ? String(selectedYearLevel)
        : String(defaultCourse?.yearLevel || 1),
      instructorId: 0,
      section: "A",
      maxStudents: 50,
      isActive: true,
    });
    setShowAssignmentModal(true);
  };

  const openEditAssignmentModal = (offering: CourseOffering) => {
    const semObj = semesters.find((s) => s.id === offering.semesterId);
    const yearId =
      offering.academicYearId ?? semObj?.academicYearId ?? academicYears[0]?.id;

    setEditingOffering(offering);
    setAssignmentForm({
      courseId: offering.courseId,
      programId: offering.programId
        ? String(offering.programId)
        : selectedProgram
          ? String(selectedProgram.id)
          : "",
      academicYearId: yearId ? String(yearId) : "",
      semesterId: offering.semesterId,
      studentYearLevel: offering.studentYearLevel ? String(offering.studentYearLevel) : "",
      instructorId: offering.instructorId,
      section: offering.section,
      maxStudents: offering.maxStudents || 50,
      isActive: offering.isActive,
    });
    setShowAssignmentModal(true);
  };

  const openEnrollStudentModal = () => {
    const defaultKey =
      selectedOffering && availableStudentsToEnroll[0]
        ? `student:${availableStudentsToEnroll[0].id}`
        : unassignedStudentUsers[0]
          ? `user:${unassignedStudentUsers[0].id}`
          : "";
    const defaultUid = unassignedStudentUsers[0]?.id;
    setStudentCohortForm({
      departmentId: selectedDepartmentId || selectedProgramDepartments[0]?.id || "",
      academicYearId: selectedSemester?.academicYearId || academicYears[0]?.id || "",
      yearOfStudy: selectedOffering?.studentYearLevel || 1,
      registrationNumber: defaultUid ? `STU-${String(defaultUid).padStart(4, "0")}` : "",
    });
    setSelectedEnrollStudentKey(defaultKey);
    setShowEnrollModal(true);
  };

  const openAddInstructorModal = () => {
    setInstructorForm((prev) => ({
      ...prev,
      departmentId:
        selectedDepartmentId ||
        selectedProgramDepartments[0]?.id ||
        prev.departmentId ||
        departments[0]?.id ||
        0,
    }));
    setShowInstructorModal(true);
  };

  // Mutation Handlers
  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      if (editingProgram) {
        await academicApi.updateProgram(editingProgram.id, programForm);
        toast.success("Degree program updated successfully");
      } else {
        const res = await academicApi.createProgram(programForm);
        toast.success("Degree program created successfully");
        if (res.data?.id) {
          setSelectedProgramId(res.data.id);
        }
      }
      setShowProgramModal(false);
      setEditingProgram(null);
      await loadFoundationData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to save degree program"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleProgramStatus = async (program: Program) => {
    if (program.isActive) {
      setDeactivatingProgram(program);
      return;
    }

    try {
      setSubmitting(true);
      await academicApi.updateProgram(program.id, {
        name: program.name,
        code: program.code,
        degreeType: program.degreeType,
        durationYears: program.durationYears,
        isActive: true,
      });
      toast.success(`Degree program "${program.code}" activated`);
      await loadFoundationData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to activate degree program"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDeactivateProgram = async () => {
    if (!deactivatingProgram) return;
    try {
      setSubmitting(true);
      await academicApi.deleteProgram(deactivatingProgram.id);
      toast.success(`Degree program "${deactivatingProgram.code}" deactivated`);
      setDeactivatingProgram(null);
      await loadFoundationData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to deactivate degree program"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateYear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingYear && todayIso && yearForm.startDate < todayIso) {
      toast.error("Academic years cannot start in the past (start date must be today or later)");
      return;
    }
    if (yearForm.endDate <= yearForm.startDate) {
      toast.error("Academic year end date must be after start date");
      return;
    }
    try {
      setSubmitting(true);
      if (editingYear) {
        await academicApi.updateAcademicYear(editingYear.id, yearForm);
        toast.success("Academic year updated successfully");
        setShowYearSemesterModal(false);
        setEditingYear(null);
      } else {
        const res = await academicApi.createAcademicYear({ ...yearForm, isCurrent: false });
        toast.success("Academic year created successfully");
        if (res.data?.id) {
          setSemesterForm((prev) => ({ ...prev, academicYearId: res.data.id }));
          setYearSemesterMode("semester");
        } else {
          setShowYearSemesterModal(false);
        }
      }
      setYearForm({ name: "", startDate: "", endDate: "", isCurrent: false });
      await loadFoundationData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to save academic year"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateSemester = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSemester && todayIso && semesterForm.startDate < todayIso) {
      toast.error("Semesters cannot start in the past (start date must be today or later)");
      return;
    }
    if (semesterForm.endDate <= semesterForm.startDate) {
      toast.error("Semester end date must be after start date");
      return;
    }
    try {
      setSubmitting(true);
      if (editingSemester) {
        await academicApi.updateSemester(editingSemester.id, semesterForm);
        toast.success("Semester updated successfully");
        setEditingSemester(null);
      } else {
        const res = await academicApi.createSemester(semesterForm.academicYearId, {
          ...semesterForm,
          isCurrent: false,
        });
        toast.success("Semester created successfully");
        if (res.data?.id) {
          setSelectedSemesterId(res.data.id);
        }
      }
      setShowYearSemesterModal(false);
      await loadFoundationData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to save semester"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleYearStatus = async (yr: AcademicYear) => {
    try {
      const next = yr.isActive === false;
      await academicApi.toggleAcademicYearStatus(yr.id, next);
      toast.success(next ? `Academic year ${yr.name} activated` : `Academic year ${yr.name} deactivated`);
      await loadFoundationData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update academic year status"));
    }
  };

  const handleToggleSemesterStatus = async (sem: Semester) => {
    try {
      const next = sem.isActive === false;
      await academicApi.toggleSemesterStatus(sem.id, next);
      toast.success(next ? `${sem.name} activated` : `${sem.name} deactivated`);
      await loadFoundationData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update semester status"));
    }
  };

  const handleSaveStudentRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentRecordForm.programId || !studentRecordForm.departmentId || !studentRecordForm.academicYearId) {
      toast.error("Please select Program, Department, and Current Academic Year");
      return;
    }
    try {
      setSubmitting(true);
      const payload: Partial<Student> = {
        userId: studentRecordForm.userId,
        programId: Number(studentRecordForm.programId),
        departmentId: Number(studentRecordForm.departmentId),
        admissionAcademicYearId: studentRecordForm.admissionAcademicYearId
          ? Number(studentRecordForm.admissionAcademicYearId)
          : Number(studentRecordForm.academicYearId),
        academicYearId: Number(studentRecordForm.academicYearId),
        registrationNumber: studentRecordForm.registrationNumber.trim().toUpperCase(),
        yearOfStudy: studentRecordForm.yearOfStudy,
        section: studentRecordForm.section.trim().toUpperCase() || "A",
        isActive: studentRecordForm.isActive,
      };
      if (editingStudent) {
        await academicApi.updateStudent(editingStudent.id, payload);
        toast.success("Student academic record updated");
      } else {
        await academicApi.createStudent(payload);
        toast.success("Student registered centrally");
      }
      setShowStudentModal(false);
      setEditingStudent(null);
      if (selectedProgramId) {
        await Promise.all([
          fetchScopedRecords(selectedProgramId, selectedOfferingId, selectedDepartmentId),
          academicApi
            .getAllStudents()
            .then((allRes) => setAllRegisteredStudents(allRes.data || []))
            .catch(() => null),
        ]);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to save student record"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStudentStatus = async (st: Student) => {
    try {
      const next = st.isActive === false;
      await academicApi.toggleStudentStatus(st.id, next);
      toast.success(
        next ? `${st.registrationNumber} activated` : `${st.registrationNumber} deactivated`
      );
      if (selectedProgramId) {
        await fetchScopedRecords(selectedProgramId, selectedOfferingId, selectedDepartmentId);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update student status"));
    }
  };

  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignmentForm.courseId) {
      toast.error("Please select a course from the catalog");
      return;
    }
    if (!assignmentForm.instructorId) {
      toast.error("Please select an instructor for this course");
      return;
    }
    const payload: Partial<CourseOffering> = {
      courseId: assignmentForm.courseId,
      semesterId: assignmentForm.semesterId,
      instructorId: assignmentForm.instructorId,
      programId: assignmentForm.programId ? Number(assignmentForm.programId) : null,
      studentYearLevel: assignmentForm.studentYearLevel
        ? Number(assignmentForm.studentYearLevel)
        : null,
      section: assignmentForm.section.trim().toUpperCase(),
      maxStudents: assignmentForm.maxStudents,
      isActive: assignmentForm.isActive,
    };

    try {
      setSubmitting(true);
      let savedId: number | undefined;
      if (editingOffering) {
        const res = await academicApi.updateOffering(editingOffering.id, payload);
        savedId = res.data?.id;
        toast.success("Course assignment updated successfully");
      } else {
        const res = await academicApi.createOffering(payload);
        savedId = res.data?.id;
        toast.success("Course assigned successfully");
      }

      setShowAssignmentModal(false);
      setEditingOffering(null);

      if (payload.semesterId && payload.semesterId !== selectedSemesterId) {
        setSelectedSemesterId(payload.semesterId);
      }
      if (selectedProgramId) {
        await fetchProgramScopedOfferings(selectedProgramId, savedId ?? selectedOfferingId);
        await fetchScopedRecords(selectedProgramId, savedId ?? selectedOfferingId, selectedDepartmentId);
      }
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          editingOffering ? "Failed to update course assignment" : "Failed to create course assignment"
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleOfferingStatus = async (offering: CourseOffering) => {
    try {
      const nextStatus = !offering.isActive;
      await academicApi.toggleOfferingStatus(offering.id, nextStatus);
      toast.success(nextStatus ? "Course assignment activated" : "Course assignment deactivated");
      if (selectedProgramId) {
        await fetchProgramScopedOfferings(selectedProgramId, selectedOfferingId);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update course assignment status"));
    }
  };

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProgram || !selectedEnrollStudentKey) return;

    try {
      setSubmitting(true);
      let targetStudentId: number;

      if (selectedEnrollStudentKey.startsWith("user:")) {
        if (!studentCohortForm.departmentId || !studentCohortForm.academicYearId) {
          toast.error("Please select both a Department and a Calendar Academic Year for this student");
          setSubmitting(false);
          return;
        }
        const userId = Number(selectedEnrollStudentKey.slice(5));
        const studentRes = await academicApi.createStudent({
          userId,
          programId: selectedProgram.id,
          departmentId: Number(studentCohortForm.departmentId),
          academicYearId: Number(studentCohortForm.academicYearId),
          registrationNumber:
            studentCohortForm.registrationNumber.trim() || `STU-${String(userId).padStart(4, "0")}`,
          yearOfStudy: studentCohortForm.yearOfStudy || 1,
        });
        targetStudentId = studentRes.data.id;

        if (selectedOffering) {
          const existingRes = await academicApi.getOfferingEnrolledStudents(selectedOffering.id);
          const alreadyInOffering = existingRes.data?.some((enr) => enr.studentId === targetStudentId);
          if (!alreadyInOffering) {
            await academicApi.enrollStudent(targetStudentId, selectedOffering.id);
          }
          toast.success("Student registered and enrolled in course assignment");
        } else {
          toast.success("Student registered centrally to department cohort");
        }
      } else {
        if (!selectedOffering) return;
        targetStudentId = Number(selectedEnrollStudentKey.slice(8));
        await academicApi.enrollStudent(targetStudentId, selectedOffering.id);
        toast.success("Student enrolled in course assignment");
      }

      setShowEnrollModal(false);
      await Promise.all([
        fetchProgramScopedOfferings(selectedProgram.id, selectedOffering?.id ?? null),
        fetchScopedRecords(selectedProgram.id, selectedOffering?.id ?? null, selectedDepartmentId),
        academicApi
          .getAllStudents()
          .then((res) => setAllRegisteredStudents(res.data || []))
          .catch(() => null),
      ]);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to enroll student"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDropEnrollment = async (enrollment: Enrollment) => {
    try {
      await academicApi.dropEnrollment(enrollment.id);
      toast.success(`Deactivated ${enrollment.studentName} in ${enrollment.courseCode}`);
      if (selectedProgramId) {
        await Promise.all([
          fetchProgramScopedOfferings(selectedProgramId, selectedOfferingId),
          fetchScopedRecords(selectedProgramId, selectedOfferingId, selectedDepartmentId),
        ]);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to deactivate enrollment"));
    }
  };

  const handleReactivateEnrollment = async (enrollment: Enrollment) => {
    try {
      await academicApi.enrollStudent(enrollment.studentId, enrollment.courseOfferingId);
      toast.success(`Activated ${enrollment.studentName} in ${enrollment.courseCode}`);
      if (selectedProgramId) {
        await Promise.all([
          fetchProgramScopedOfferings(selectedProgramId, selectedOfferingId),
          fetchScopedRecords(selectedProgramId, selectedOfferingId, selectedDepartmentId),
        ]);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to activate enrollment"));
    }
  };

  const handleCreateInstructor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await academicApi.createInstructor(instructorForm);
      toast.success("Faculty instructor profile created successfully");
      setShowInstructorModal(false);
      await loadFoundationData();
      if (selectedProgramId) {
        await fetchScopedRecords(selectedProgramId, selectedOfferingId, selectedDepartmentId);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to create instructor profile"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please select a valid CSV file");
      return;
    }

    try {
      setImporting(true);
      const res = await academicApi.importStudentsCsv(selectedFile, {
        programId: selectedProgramId ?? undefined,
        departmentId: importDepartmentId ? Number(importDepartmentId) : undefined,
        academicYearId: importAcademicYearId ? Number(importAcademicYearId) : undefined,
        yearOfStudy: importYearOfStudy || 1,
        section: importSection.trim().toUpperCase() || "A",
        courseOfferingId:
          selectedOffering && autoEnrollOnImport ? selectedOffering.id : undefined,
      });
      setImportResult(res.data);
      if (res.data.successfulRecords > 0) {
        toast.success(`Successfully imported ${res.data.successfulRecords} students`);
        if (selectedProgramId) {
          await Promise.all([
            fetchProgramScopedOfferings(selectedProgramId, selectedOfferingId),
            fetchScopedRecords(selectedProgramId, selectedOfferingId, selectedDepartmentId),
            academicApi
              .getAllStudents()
              .then((allRes) => setAllRegisteredStudents(allRes.data || []))
              .catch(() => null),
          ]);
        }
      } else {
        toast.error("CSV import completed with errors. Inspect row details below.");
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to process CSV file"));
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadSampleCsv = () => {
    const progCode = selectedProgram?.code || "program";
    const csvContent =
      "registrationNumber,firstName,lastName,email,programCode,yearOfStudy,departmentCode,academicYearName,section\n";

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${progCode.toLowerCase()}_students_import_template.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Date-based Term Status Badge
  const renderTermBadge = (sem: Semester) => {
    if (sem.isActive === false) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          Inactive
        </span>
      );
    }
    if (isSemesterActiveByDate(sem, todayIso)) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          Active Term
        </span>
      );
    }
    if (todayIso && sem.startDate > todayIso) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
          Scheduled
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
        Completed
      </span>
    );
  };

  const displayedStudentCount = selectedOffering
    ? courseEnrollments.filter((e) => e.status === "ACTIVE").length
    : displayedProgramStudents.length;
  const displayedFacultyCount = scopedInstructors.length;

  const scopeBreadcrumb = selectedProgram
    ? selectedOffering && selectedSemester
      ? `${selectedProgram.name} → ${selectedSemester.academicYearName || "Academic Year"} · ${selectedSemester.name}${selectedDepartment ? ` → ${selectedDepartment.name}` : ""} → ${selectedOffering.courseCode} ${selectedOffering.courseName}`
      : selectedSemester && selectedDepartment
        ? `${selectedProgram.name} → ${selectedSemester.academicYearName || "Academic Year"} · ${selectedSemester.name} → ${selectedDepartment.name}`
        : selectedSemester
          ? `${selectedProgram.name} → ${selectedSemester.academicYearName || "Academic Year"} · ${selectedSemester.name} (All Program Records)`
          : `${selectedProgram.name} (All Program Records)`
    : "Select a Degree Program";

  return (
    <DashboardShell allowedRoles={["ROLE_ADMIN"]}>
      <div className="space-y-5">
        {loadError && (
          <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-900">
            <AlertCircle className="w-4 h-4" />
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>{loadError}</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={loadFoundationData}
                className="h-7 text-xs bg-white border-red-200 text-red-700 hover:bg-red-50 gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {fullscreenList ? (
          <AcademicHubFullScreenList
            listType={fullscreenList}
            onExit={() => setFullscreenList(null)}
            formatDegreeType={formatDegreeType}
            renderTermBadge={renderTermBadge}
            selectedProgram={selectedProgram}
            selectedSemester={selectedSemester}
            selectedDepartment={selectedDepartment}
            selectedOffering={selectedOffering}
            programSearch={programSearch}
            setProgramSearch={setProgramSearch}
            filteredPrograms={filteredPrograms}
            orderedSemesters={orderedSemesters}
            courseCountBySemester={courseCountBySemester}
            termOfferings={termOfferings}
            recordSearch={recordSearch}
            setRecordSearch={setRecordSearch}
            displayedEnrollments={displayedEnrollments}
            displayedProgramStudents={displayedProgramStudents}
            displayedInstructors={displayedInstructors}
            programPage={programPage}
            setProgramPage={setProgramPage}
            semesterPage={semesterPage}
            setSemesterPage={setSemesterPage}
            coursePage={coursePage}
            setCoursePage={setCoursePage}
            studentPage={studentPage}
            setStudentPage={setStudentPage}
            facultyPage={facultyPage}
            setFacultyPage={setFacultyPage}
            onSelectProgramFromFullScreen={(id) => {
              handleSelectProgram(id);
              setFullscreenList(null);
            }}
            onOpenCreateProgram={openCreateProgramModal}
            onOpenEditProgram={openEditProgramModal}
            onToggleProgramStatus={handleToggleProgramStatus}
            onSelectSemesterFromFullScreen={(id) => {
              handleSelectSemester(id);
              setFullscreenList(null);
            }}
            onOpenYearSemesterModal={openYearSemesterModal}
            onSelectOfferingFromFullScreen={(id) => {
              setSelectedOfferingId(id);
              setRecordsTab("students");
              setFullscreenList(null);
            }}
            onOpenAssignCourse={openAssignCourseModal}
            onViewOffering={setViewingOffering}
            onEditOffering={openEditAssignmentModal}
            onToggleOfferingStatus={handleToggleOfferingStatus}
            onOpenEnrollStudent={openEnrollStudentModal}
            onDropEnrollment={handleDropEnrollment}
            onReactivateEnrollment={handleReactivateEnrollment}
            onOpenBulkImport={() => {
              setRecordsTab("bulk-import");
              setFullscreenList(null);
            }}
            onOpenAddInstructor={openAddInstructorModal}
          />
        ) : (
          <div className="space-y-5">
            {/* TOP BACK + CLICKABLE BREADCRUMB NAVIGATION BAR (Levels 1 -> 4) */}
            {selectedProgram && (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs px-4 py-3 flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-150">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleBackStep}
                    className="h-8 px-3 bg-white border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 font-semibold gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </Button>

                  <nav aria-label="Academic drill-down breadcrumb" className="flex flex-wrap items-center gap-1.5 pl-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProgramId(null);
                        setSelectedSemesterId(null);
                        setSelectedDepartmentId(null);
                        setSelectedYearLevel(null);
                        setSelectedOfferingId(null);
                        setRecordSearch("");
                      }}
                      className="text-blue-600 hover:text-blue-800 hover:underline font-semibold cursor-pointer"
                    >
                      Programs
                    </button>

                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {selectedSemester ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSemesterId(null);
                          setSelectedDepartmentId(null);
                          setSelectedYearLevel(null);
                          setSelectedOfferingId(null);
                          setRecordSearch("");
                        }}
                        className="text-blue-600 hover:text-blue-800 hover:underline font-semibold cursor-pointer"
                      >
                        {selectedProgram.name}
                      </button>
                    ) : (
                      <span className="font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                        {selectedProgram.name}
                      </span>
                    )}

                    {selectedSemester && (
                      <>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {selectedDepartment ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDepartmentId(null);
                              setSelectedYearLevel(null);
                              setSelectedOfferingId(null);
                              setRecordSearch("");
                            }}
                            className="text-blue-600 hover:text-blue-800 hover:underline font-semibold cursor-pointer"
                          >
                            {selectedSemester.academicYearName
                              ? `${selectedSemester.academicYearName} - ${selectedSemester.name}`
                              : selectedSemester.name}
                          </button>
                        ) : (
                          <span className="font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                            {selectedSemester.academicYearName
                              ? `${selectedSemester.academicYearName} - ${selectedSemester.name}`
                              : selectedSemester.name}
                          </span>
                        )}
                      </>
                    )}

                    {selectedDepartment && (
                      <>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {selectedYearLevel ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedYearLevel(null);
                              setSelectedOfferingId(null);
                              setRecordSearch("");
                            }}
                            className="text-blue-600 hover:text-blue-800 hover:underline font-semibold cursor-pointer"
                          >
                            {selectedDepartment.name}
                          </button>
                        ) : (
                          <span className="font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                            {selectedDepartment.name}
                          </span>
                        )}
                      </>
                    )}

                    {selectedYearLevel && (
                      <>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {selectedOffering ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOfferingId(null);
                              setRecordSearch("");
                            }}
                            className="text-blue-600 hover:text-blue-800 hover:underline font-semibold cursor-pointer"
                          >
                            Year {selectedYearLevel}
                          </button>
                        ) : (
                          <span className="font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                            Year {selectedYearLevel}
                          </span>
                        )}
                      </>
                    )}

                    {selectedOffering && (
                      <>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                          {selectedOffering.courseCode} · {selectedOffering.courseName} (Sec{" "}
                          {selectedOffering.section})
                        </span>
                      </>
                    )}
                  </nav>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedProgramId(null)}
                  className="text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 h-8 gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  All Programs
                </Button>
              </div>
            )}

            {/* LEVEL 0: ONLY DEGREE PROGRAMS UNTIL ONE IS SELECTED */}
            {!selectedProgram ? (
              <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4 animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900">1. Select Degree Program</h2>
                      <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        {programs.length}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Choose a degree program to browse its Academic Years &amp; Semesters, Departments, Course Assignments, Students, and Instructors.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <Input
                        value={programSearch}
                        onChange={(e) => setProgramSearch(e.target.value)}
                        placeholder="Search programs or codes..."
                        className="pl-9 h-9 w-52 bg-slate-50/70 border-slate-200 text-xs focus:bg-white"
                      />
                    </div>
                    <FullScreenToggleButton
                      isFullScreen={false}
                      onToggle={() => setFullscreenList("programs")}
                      title="Open Degree Programs in Full Screen"
                    />
                    <Button
                      type="button"
                      onClick={openCreateProgramModal}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs h-9 px-3.5 rounded-xl shadow-xs gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Add Program
                    </Button>
                  </div>
                </div>

                {loading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {[1, 2, 3].map((idx) => (
                      <div
                        key={idx}
                        className="h-28 rounded-xl bg-slate-100 animate-pulse border border-slate-200/60"
                      />
                    ))}
                  </div>
                ) : pagedPrograms.items.length === 0 ? (
                  <div className="py-12 px-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 space-y-2">
                    <GraduationCap className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="text-sm font-semibold text-slate-700">
                      {programs.length === 0 ? "No Degree Programs Found" : "No Matching Programs"}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                    {pagedPrograms.items.map((p) => (
                      <div
                        key={p.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelectProgram(p.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleSelectProgram(p.id);
                          }
                        }}
                        className="text-left rounded-xl p-4 border border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/35 hover:shadow-xs transition-all cursor-pointer group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                            {p.code}
                          </span>
                          <div className="flex items-center gap-1">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                p.isActive
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-slate-100 text-slate-600 border border-slate-200"
                              }`}
                            >
                              {p.isActive ? "Active" : "Inactive"}
                            </span>
                            <button
                              type="button"
                              title={`Edit ${p.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditProgramModal(p);
                              }}
                              className="p-1 rounded-md text-slate-400 hover:text-blue-700 hover:bg-blue-100/70 transition-colors"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title={p.isActive ? `Deactivate ${p.name}` : `Activate ${p.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleProgramStatus(p);
                              }}
                              className={`p-1 rounded-md transition-colors ${
                                p.isActive
                                  ? "text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                  : "text-emerald-600 hover:bg-emerald-50"
                              }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-sm font-bold text-slate-900 mt-2.5 leading-snug">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">
                          {formatDegreeType(p.degreeType)} &middot; {p.durationYears}{" "}
                          {p.durationYears === 1 ? "Year" : "Years"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <ListPagination
                  currentPage={pagedPrograms.currentPage}
                  totalPages={pagedPrograms.totalPages}
                  totalItems={pagedPrograms.totalItems}
                  startIndex={pagedPrograms.startIndex}
                  endIndex={pagedPrograms.endIndex}
                  onPageChange={setProgramPage}
                />
              </section>
            ) : !selectedSemester ? (
              <div className="space-y-5 animate-in fade-in duration-200">
                {/* LEVEL 1: Selected Degree Program Header + Academic Years & Semesters */}
                <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                          {selectedProgram.code}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            selectedProgram.isActive
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              selectedProgram.isActive ? "bg-emerald-500" : "bg-slate-400"
                            }`}
                          />
                          {selectedProgram.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-2">
                        {selectedProgram.name}
                      </h1>
                      <p className="text-xs text-slate-500 mt-1">
                        {selectedProgramDepartments.length > 0
                          ? `${selectedProgramDepartments.length} ${
                              selectedProgramDepartments.length === 1 ? "Department" : "Departments"
                            }: ${selectedProgramDepartments.map((d) => d.code).join(", ")}`
                          : "No departments created inside this program yet"}{" "}
                        &middot; {formatDegreeType(selectedProgram.degreeType)} &middot;{" "}
                        {selectedProgram.durationYears}{" "}
                        {selectedProgram.durationYears === 1 ? "Year" : "Years"} Duration
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => openEditProgramModal(selectedProgram)}
                        className="bg-white border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 font-semibold text-xs h-9 gap-1.5"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        Edit Program
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleToggleProgramStatus(selectedProgram)}
                        disabled={submitting}
                        className={`bg-white font-semibold text-xs h-9 gap-1.5 ${
                          selectedProgram.isActive
                            ? "border-red-200 text-red-700 hover:bg-red-50 hover:border-red-300"
                            : "border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300"
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        {selectedProgram.isActive ? "Deactivate" : "Activate"}
                      </Button>
                    </div>
                  </div>
                </section>

                {/* Academic Year & Semester Picker */}
                <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          2. Select Year &amp; Semester
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Choose an academic year and semester in {selectedProgram.name} to view its courses
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <FullScreenToggleButton
                          isFullScreen={false}
                          onToggle={() => setFullscreenList("semesters")}
                          title="Open Year & Semester list in Full Screen"
                        />
                        <Button
                          type="button"
                          onClick={openYearSemesterModal}
                          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs h-8 rounded-lg shadow-xs gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Year &amp; Semester
                        </Button>
                      </div>
                    </div>

                    {academicYears.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pb-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                          Years:
                        </span>
                        {academicYears.map((ay) => (
                          <div
                            key={ay.id}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-all ${
                              ay.isActive === false
                                ? "bg-slate-50 border-slate-200 text-slate-400"
                                : ay.isCurrent
                                  ? "bg-blue-50/70 border-blue-200 text-blue-800"
                                  : "bg-white border-slate-200 text-slate-700"
                            }`}
                          >
                            <span className="font-semibold">{ay.name}</span>
                            <span className="text-[10px] font-mono text-slate-400">
                              ({ay.startDate}→{ay.endDate})
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditYearModal(ay)}
                              title={`Edit ${ay.name}`}
                              className="p-0.5 rounded hover:bg-blue-100 text-slate-400 hover:text-blue-700 transition-colors cursor-pointer"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleYearStatus(ay)}
                              title={ay.isActive === false ? `Activate ${ay.name}` : `Deactivate ${ay.name}`}
                              className={`p-0.5 rounded transition-colors cursor-pointer ${
                                ay.isActive === false
                                  ? "text-emerald-600 hover:bg-emerald-50"
                                  : "text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              }`}
                            >
                              <Power className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {pagedSemesters.items.length === 0 ? (
                      <div className="py-8 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-xs text-slate-500">
                        No Academic Years or Semesters registered yet. Click &ldquo;+ Add Year &amp; Semester&rdquo; to schedule a future term.
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                          {pagedSemesters.items.map((sem) => {
                            const isSelected = sem.id === selectedSemesterId;
                            const courseCount = courseCountBySemester.get(sem.id) || 0;
                            return (
                              <div
                                key={sem.id}
                                onClick={() => handleSelectSemester(sem.id)}
                                className={`text-left rounded-xl p-3.5 border transition-all cursor-pointer ${
                                  isSelected
                                    ? "border-blue-500 bg-blue-50/75 ring-1 ring-blue-500/20 shadow-2xs"
                                    : "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/30"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-medium text-slate-500">
                                    {sem.academicYearName || `Year #${sem.academicYearId}`}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    {renderTermBadge(sem)}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openEditSemesterModal(sem);
                                      }}
                                      title="Edit semester"
                                      className="p-1 rounded-md text-slate-400 hover:text-blue-700 hover:bg-blue-100/70 transition-colors cursor-pointer"
                                    >
                                      <Edit2 className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleSemesterStatus(sem);
                                      }}
                                      title={sem.isActive === false ? "Activate semester" : "Deactivate semester"}
                                      className={`p-1 rounded-md transition-colors cursor-pointer ${
                                        sem.isActive === false
                                          ? "text-emerald-600 hover:bg-emerald-50"
                                          : "text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                      }`}
                                    >
                                      <Power className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                                <p className="text-sm font-bold text-slate-900 mt-1.5">
                                  {sem.name}
                                </p>
                                <p className="text-[11px] font-mono text-slate-500 mt-1">
                                  {sem.startDate} &rarr; {sem.endDate} &middot;{" "}
                                  <span className="font-sans font-medium text-slate-600">
                                    {courseCount} {courseCount === 1 ? "Course" : "Courses"}
                                  </span>
                                </p>
                              </div>
                            );
                          })}
                        </div>

                        <ListPagination
                          currentPage={pagedSemesters.currentPage}
                          totalPages={pagedSemesters.totalPages}
                          totalItems={pagedSemesters.totalItems}
                          startIndex={pagedSemesters.startIndex}
                          endIndex={pagedSemesters.endIndex}
                          onPageChange={setSemesterPage}
                        />
                      </>
                    )}
                  </section>
              </div>
            ) : !selectedDepartment ? (
              <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4 animate-in fade-in duration-200">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          3. Select Department
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Choose a department in {selectedProgram.name} to view its courses for{" "}
                          {selectedSemester
                            ? `${selectedSemester.academicYearName || ""} · ${selectedSemester.name}`
                            : "the selected term"}
                        </p>
                      </div>
                      <Link
                        href="/admin/departments"
                        className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100 text-xs font-semibold shrink-0"
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        Manage Departments
                      </Link>
                    </div>

                    {pagedDepartments.items.length === 0 ? (
                      <div className="py-8 px-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 space-y-2">
                        <Building2 className="w-7 h-7 text-slate-300 mx-auto" />
                        <p className="text-xs font-semibold text-slate-700">
                          No departments created inside {selectedProgram.code} yet.
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Create a department under{" "}
                          <Link href="/admin/departments" className="underline font-semibold text-blue-600">
                            Departments
                          </Link>{" "}
                          for {selectedProgram.name} before assigning courses.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                          {pagedDepartments.items.map((dept) => {
                            const isSelected = dept.id === selectedDepartmentId;
                            const deptCourseCount = courseCountByDepartment.get(dept.id) || 0;
                            return (
                              <button
                                key={dept.id}
                                type="button"
                                onClick={() => handleSelectDepartment(dept.id)}
                                className={`text-left rounded-xl p-3.5 border transition-all cursor-pointer ${
                                  isSelected
                                    ? "border-blue-500 bg-blue-50/75 ring-1 ring-blue-500/20 shadow-2xs"
                                    : "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/30"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-md ${
                                      isSelected
                                        ? "bg-blue-600 text-white"
                                        : "bg-slate-100 text-slate-700"
                                    }`}
                                  >
                                    {dept.code}
                                  </span>
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                      dept.isActive
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                        : "bg-slate-100 text-slate-600 border border-slate-200"
                                    }`}
                                  >
                                    {dept.isActive ? "Active" : "Inactive"}
                                  </span>
                                </div>
                                <p className="text-sm font-bold text-slate-900 mt-1.5">
                                  {dept.name}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-1">
                                  {deptCourseCount}{" "}
                                  {deptCourseCount === 1 ? "Assigned Course" : "Assigned Courses"}
                                </p>
                              </button>
                            );
                          })}
                        </div>

                        <ListPagination
                          currentPage={pagedDepartments.currentPage}
                          totalPages={pagedDepartments.totalPages}
                          totalItems={pagedDepartments.totalItems}
                          startIndex={pagedDepartments.startIndex}
                          endIndex={pagedDepartments.endIndex}
                          onPageChange={setDepartmentPage}
                        />
                      </>
                    )}
                  </section>
            ) : !selectedYearLevel ? (
              <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4 animate-in fade-in duration-200">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          4. Select Student Year Level — {selectedDepartment.name}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Choose a study year ({selectedProgram.code} · {selectedSemester?.academicYearName || ""} · {selectedSemester?.name || ""}) to view its courses and matching students
                        </p>
                      </div>
                      <Link
                        href="/admin/students"
                        className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100 text-xs font-semibold shrink-0"
                      >
                        <Users className="w-3.5 h-3.5" />
                        Manage Students
                      </Link>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      {yearLevelsList.map((yr) => {
                        const yrCourseCount = courseCountByYearLevel.get(yr) || 0;
                        const yrStudentCount = studentCountByYearLevel.get(yr) || 0;
                        return (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => handleSelectYearLevel(yr)}
                            className="text-left rounded-xl p-4 border border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/35 hover:shadow-xs transition-all cursor-pointer group"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                Year {yr}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-500">
                                {yrStudentCount} {yrStudentCount === 1 ? "Student" : "Students"}
                              </span>
                            </div>
                            <p className="text-sm font-bold text-slate-900 mt-2.5">
                              Year {yr} Cohort
                            </p>
                            <p className="text-[11px] text-slate-500 mt-1">
                              {yrCourseCount} {yrCourseCount === 1 ? "Assigned Course" : "Assigned Courses"}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </section>
            ) : !selectedOffering ? (
              <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4 animate-in fade-in duration-200">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          5. Select Course
                          {selectedDepartment ? ` — ${selectedDepartment.name}` : ""}
                          {selectedYearLevel ? ` · Year ${selectedYearLevel}` : ""}
                          {selectedSemester
                            ? ` (${selectedSemester.academicYearName || ""} · ${selectedSemester.name})`
                            : ""}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {selectedDepartment
                            ? `Year ${selectedYearLevel || 1} courses in ${selectedDepartment.name} (${selectedProgram.code}) for ${selectedSemester?.name || "this term"}`
                            : `Select a department in ${selectedProgram.name} to view its courses`}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <FullScreenToggleButton
                          isFullScreen={false}
                          onToggle={() => setFullscreenList("courses")}
                          title="Open Course Assignments in Full Screen"
                        />
                        <Button
                          type="button"
                          onClick={openAssignCourseModal}
                          disabled={semesters.length === 0 || !selectedDepartment}
                          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs h-8 rounded-lg shadow-xs gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Assign Course
                        </Button>
                      </div>
                    </div>

                    {offeringsError && (
                      <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-900">
                        <AlertCircle className="w-4 h-4" />
                        <AlertDescription className="text-xs">{offeringsError}</AlertDescription>
                      </Alert>
                    )}

                    {loadingOfferings ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {[1, 2].map((idx) => (
                          <div
                            key={idx}
                            className="h-24 rounded-xl bg-slate-100 animate-pulse border border-slate-200/60"
                          />
                        ))}
                      </div>
                    ) : pagedOfferings.items.length === 0 ? (
                      <div className="py-8 px-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 space-y-2">
                        <BookOpen className="w-7 h-7 text-slate-300 mx-auto" />
                        <p className="text-xs font-semibold text-slate-700">
                          No Course Assignments in {selectedProgram.code} for{" "}
                          {selectedSemester?.name || "this term"}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Click &ldquo;+ Assign Course&rdquo; to assign a catalog subject to this program and semester.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {pagedOfferings.items.map((o) => {
                            const isSelected = o.id === selectedOfferingId;
                            const enrolledCount = o.enrolledStudentsCount || 0;
                            return (
                                <div
                                  key={o.id}
                                  role="button"
                                  tabIndex={0}
                                  onClick={() => handleSelectOffering(o.id)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                      e.preventDefault();
                                      handleSelectOffering(o.id);
                                    }
                                  }}
                                className={`rounded-xl p-4 border transition-all cursor-pointer ${
                                  isSelected
                                    ? "border-blue-500 bg-blue-50/75 ring-1 ring-blue-500/20 shadow-2xs"
                                    : "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/30"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`font-mono text-xs font-bold px-2.5 py-0.5 rounded-md ${
                                        isSelected
                                          ? "bg-blue-600 text-white"
                                          : "bg-blue-50 text-blue-700 border border-blue-200"
                                      }`}
                                    >
                                      {o.courseCode}
                                    </span>
                                    {!o.isActive && (
                                      <Badge variant="secondary" className="text-[10px]">
                                        Inactive
                                      </Badge>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs text-slate-500 font-medium mr-1">
                                      Section {o.section} &middot; {enrolledCount} /{" "}
                                      {o.maxStudents}
                                    </span>
                                    <button
                                      type="button"
                                      title="View Course Assignment Details"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setViewingOffering(o);
                                      }}
                                      className="p-1 rounded-md text-slate-400 hover:text-blue-700 hover:bg-white/90 transition-colors"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      title="Edit Course Assignment"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openEditAssignmentModal(o);
                                      }}
                                      className="p-1 rounded-md text-slate-400 hover:text-blue-700 hover:bg-white/90 transition-colors"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      title={
                                        o.isActive
                                          ? "Deactivate Course Assignment"
                                          : "Activate Course Assignment"
                                      }
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleOfferingStatus(o);
                                      }}
                                      className={`p-1 rounded-md transition-colors ${
                                        o.isActive
                                          ? "text-slate-400 hover:text-amber-700 hover:bg-amber-50"
                                          : "text-emerald-600 hover:bg-emerald-50"
                                      }`}
                                    >
                                      <Power className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                <p className="text-sm font-bold text-slate-900 mt-2.5">
                                  {o.courseName}
                                </p>
                                <p className="text-xs text-slate-500 mt-1">
                                  {o.studentYearLevel ? `Year ${o.studentYearLevel}` : "All Years"}{" "}
                                  &middot; {enrolledCount}{" "}
                                  {enrolledCount === 1 ? "Student" : "Students"} &middot;{" "}
                                  {o.instructorName}
                                </p>
                              </div>
                            );
                          })}
                        </div>

                        <ListPagination
                          currentPage={pagedOfferings.currentPage}
                          totalPages={pagedOfferings.totalPages}
                          totalItems={pagedOfferings.totalItems}
                          startIndex={pagedOfferings.startIndex}
                          endIndex={pagedOfferings.endIndex}
                          onPageChange={setCoursePage}
                        />
                      </>
                    )}
                  </section>
            ) : (
              <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-5 animate-in fade-in duration-200">
                    <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <Filter className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span className="font-semibold text-slate-700">
                            6. Showing Students &amp; Instructors for:
                          </span>
                          <span className="font-semibold text-blue-700">{scopeBreadcrumb}</span>
                        </div>
                        <div className="text-xs text-slate-600 font-medium mt-1 flex flex-wrap items-center gap-3">
                          <span>
                            Students:{" "}
                            <strong className="text-slate-900">{displayedStudentCount}</strong>
                          </span>
                          <span>
                            Faculty:{" "}
                            <strong className="text-slate-900">{displayedFacultyCount}</strong>
                          </span>
                        </div>
                      </div>

                      {selectedOffering && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedOfferingId(null)}
                          className="bg-white border-blue-200 text-blue-700 hover:bg-blue-50 text-xs h-8 shrink-0 gap-1"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          Change Course
                        </Button>
                      )}
                    </div>

                    {/* Pill Sub-Tabs (Switch Menu: Student List / Instructors / Bulk CSV) */}
                    <div className="inline-flex flex-wrap items-center gap-1.5 bg-slate-100/90 p-1 rounded-xl">
                      {[
                        { id: "students", label: "Student List", icon: Users },
                        { id: "instructors", label: "Instructors", icon: GraduationCap },
                        { id: "bulk-import", label: "Bulk CSV Import", icon: FileSpreadsheet },
                      ].map((tab) => {
                        const Icon = tab.icon;
                        const isActive = recordsTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setRecordsTab(tab.id as RecordsTab)}
                            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                              isActive
                                ? "bg-blue-600 text-white shadow-xs"
                                : "text-slate-600 hover:text-blue-700 hover:bg-white/70"
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    {recordsError && (
                      <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-900">
                        <AlertCircle className="w-4 h-4" />
                        <AlertDescription className="flex items-center justify-between gap-2 text-xs">
                          <span>{recordsError}</span>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              selectedProgramId &&
                              fetchScopedRecords(selectedProgramId, selectedOfferingId, selectedDepartmentId)
                            }
                            className="h-7 text-xs bg-white border-red-200 text-red-700"
                          >
                            Retry
                          </Button>
                        </AlertDescription>
                      </Alert>
                    )}

                    {/* SUB-TAB A: STUDENT RECORDS (5 per page + Full Screen) */}
                    {recordsTab === "students" && (
                      <div className="space-y-4">
                        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-3">
                          <div>
                            <h3 className="text-base font-bold text-slate-900">
                              {selectedOffering
                                ? `Enrolled Students — ${selectedOffering.courseCode}`
                                : `Program Students — ${selectedProgram.code}`}
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {selectedOffering
                                ? `Students enrolled in ${selectedOffering.courseCode} (${selectedProgram.name}, ${selectedSemester?.academicYearName || ""} · ${selectedSemester?.name || ""})`
                                : `Students registered in ${selectedProgram.name}`}
                            </p>
                            <StudentScopeBadges
                              program={selectedProgram}
                              semester={selectedSemester}
                              department={selectedDepartment}
                              offering={selectedOffering}
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                              <Input
                                value={recordSearch}
                                onChange={(e) => setRecordSearch(e.target.value)}
                                placeholder="Filter students..."
                                className="pl-8 h-8 w-40 sm:w-44 text-xs bg-slate-50/70 border-slate-200 focus:bg-white"
                              />
                            </div>
                            {!selectedOffering && (
                              <>
                                <select
                                  value={studentYearFilter}
                                  onChange={(e) => setStudentYearFilter(e.target.value)}
                                  aria-label="Filter by Year Level"
                                  className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700"
                                >
                                  <option value="">All Years</option>
                                  {[1, 2, 3, 4, 5].map((y) => (
                                    <option key={y} value={String(y)}>
                                      Year {y}
                                    </option>
                                  ))}
                                </select>
                                <select
                                  value={studentSectionFilter}
                                  onChange={(e) => setStudentSectionFilter(e.target.value)}
                                  aria-label="Filter by Section"
                                  className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700"
                                >
                                  <option value="">All Sections</option>
                                  {["A", "B", "C", "D"].map((sec) => (
                                    <option key={sec} value={sec}>
                                      Sec {sec}
                                    </option>
                                  ))}
                                </select>
                                <select
                                  value={studentStatusFilter}
                                  onChange={(e) => setStudentStatusFilter(e.target.value)}
                                  aria-label="Filter by Status"
                                  className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700"
                                >
                                  <option value="">All Status</option>
                                  <option value="ACTIVE">Active</option>
                                  <option value="INACTIVE">Inactive</option>
                                </select>
                              </>
                            )}
                            {selectedOffering ? (
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => setShowReviewCohortModal(true)}
                                className="h-8 text-xs border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100 font-semibold gap-1.5 transition-all"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                Review &amp; Enroll Cohort
                              </Button>
                            ) : (
                              selectedProgram && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={openCreateStudentModal}
                                  className="h-8 text-xs border-blue-200 text-blue-700 hover:bg-blue-50 font-semibold gap-1.5 transition-all"
                                >
                                  <UserPlus className="w-3.5 h-3.5" />
                                  Register Student
                                </Button>
                              )
                            )}
                            <Button
                              type="button"
                              onClick={() => setRecordsTab("bulk-import")}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs h-8 gap-1.5"
                            >
                              <UploadCloud className="w-3.5 h-3.5" />
                              Bulk Import Students
                            </Button>
                            <FullScreenToggleButton
                              isFullScreen={false}
                              onToggle={() => setFullscreenList("students")}
                              title="Open Student Records in Full Screen"
                            />
                          </div>
                        </div>

                        <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                          <table className="w-full text-left text-sm border-collapse bg-white">
                            <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                              <tr>
                                <th className="py-3 px-4">Registration No</th>
                                <th className="py-3 px-4">Student Name</th>
                                <th className="py-3 px-4">Email Address</th>
                                <th className="py-3 px-4">Cohort</th>
                                <th className="py-3 px-4">Year &amp; Sec</th>
                                <th className="py-3 px-4">{selectedOffering ? "Source & Status" : "Status"}</th>
                                <th className="py-3 px-4 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                              {loadingRecords ? (
                                <tr>
                                  <td
                                    colSpan={7}
                                    className="py-10 text-center text-slate-400"
                                  >
                                    Loading scoped student records...
                                  </td>
                                </tr>
                              ) : selectedOffering ? (
                                pagedEnrollments.items.length === 0 ? (
                                  <tr>
                                    <td colSpan={7} className="py-10 text-center text-slate-500">
                                      No students enrolled in{" "}
                                      <strong>{selectedOffering.courseCode}</strong> yet. Click{" "}
                                      <strong>Review &amp; Enroll Cohort</strong> above to review eligible students.
                                    </td>
                                  </tr>
                                ) : (
                                  pagedEnrollments.items.map((enr) => {
                                    const isActiveEnrollment = enr.status === "ACTIVE";
                                    return (
                                      <tr
                                        key={enr.id}
                                        className="hover:bg-blue-50/35 transition-colors"
                                      >
                                        <td className="py-3 px-4 font-mono font-semibold text-blue-700">
                                          {enr.studentRegistrationNumber}
                                        </td>
                                        <td className="py-3 px-4 font-semibold text-slate-900">
                                          {enr.studentName}
                                        </td>
                                        <td className="py-3 px-4 font-mono text-slate-600">
                                          {enr.studentEmail}
                                        </td>
                                        <td className="py-3 px-4 text-slate-600">
                                          {enr.studentDepartmentName || selectedProgram.code}
                                          {enr.studentAcademicYearName
                                            ? ` · ${enr.studentAcademicYearName}`
                                            : ""}
                                        </td>
                                        <td className="py-3 px-4 font-medium text-slate-700">
                                          Year {enr.studentYearOfStudy || 1} · Sec{" "}
                                          {enr.studentSection || "A"}
                                        </td>
                                        <td className="py-3 px-4">
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            <Badge variant={isActiveEnrollment ? "success" : "secondary"}>
                                              {isActiveEnrollment ? "Active" : "Deactivated"}
                                            </Badge>
                                            {enr.enrollmentSource && (
                                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                                                {enr.enrollmentSource === "AUTOMATIC_REVIEW"
                                                  ? "Cohort Review"
                                                  : enr.enrollmentSource === "BULK_CSV"
                                                    ? "CSV"
                                                    : "Manual"}
                                              </span>
                                            )}
                                          </div>
                                          {enr.reason && (
                                            <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[180px]" title={enr.reason}>
                                              {enr.reason}
                                            </p>
                                          )}
                                        </td>
                                        <td className="py-3 px-4 text-right">
                                          {isActiveEnrollment ? (
                                            <Button
                                              type="button"
                                              variant="ghost"
                                              size="sm"
                                              title="Deactivate Student in This Course"
                                              onClick={() => handleDropEnrollment(enr)}
                                              className="h-7 px-2 text-xs text-slate-500 hover:text-red-600 hover:bg-red-50 gap-1"
                                            >
                                              <UserMinus className="w-3.5 h-3.5" />
                                              Deactivate
                                            </Button>
                                          ) : (
                                            <Button
                                              type="button"
                                              variant="ghost"
                                              size="sm"
                                              title="Activate Student in This Course"
                                              onClick={() => handleReactivateEnrollment(enr)}
                                              className="h-7 px-2 text-xs text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50 gap-1"
                                            >
                                              <UserPlus className="w-3.5 h-3.5" />
                                              Activate
                                            </Button>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })
                                )
                              ) : pagedProgramStudents.items.length === 0 ? (
                                <tr>
                                  <td colSpan={7} className="py-10 text-center text-slate-500">
                                    No students registered in{" "}
                                    <strong>{selectedProgram.name}</strong> matching filters yet.
                                  </td>
                                </tr>
                              ) : (
                                pagedProgramStudents.items.map((st) => {
                                  const isActiveStudent = st.isActive !== false;
                                  return (
                                    <tr
                                      key={st.id}
                                      className="hover:bg-blue-50/35 transition-colors"
                                    >
                                      <td className="py-3 px-4 font-mono font-semibold text-blue-700">
                                        {st.registrationNumber}
                                      </td>
                                      <td className="py-3 px-4 font-semibold text-slate-900">
                                        {st.userFullName}
                                      </td>
                                      <td className="py-3 px-4 font-mono text-slate-600">
                                        {st.userEmail}
                                      </td>
                                      <td className="py-3 px-4 text-slate-600">
                                        {st.departmentName || st.programCode || "Program"}
                                        {st.academicYearName ? ` · ${st.academicYearName}` : ""}
                                      </td>
                                      <td className="py-3 px-4 font-medium text-slate-700">
                                        Year {st.yearOfStudy} · Sec {st.section || "A"}
                                      </td>
                                      <td className="py-3 px-4">
                                        <Badge variant={isActiveStudent ? "success" : "secondary"}>
                                          {isActiveStudent ? "Active" : "Inactive"}
                                        </Badge>
                                      </td>
                                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => openEditStudentModal(st)}
                                          title="Edit Student Record"
                                          className="h-7 px-2 text-xs text-slate-600 hover:text-blue-700 hover:bg-blue-50"
                                        >
                                          <Edit2 className="w-3.5 h-3.5" />
                                        </Button>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => handleToggleStudentStatus(st)}
                                          title={isActiveStudent ? "Deactivate Student" : "Activate Student"}
                                          className={`h-7 px-2 text-xs ${
                                            isActiveStudent
                                              ? "text-slate-500 hover:text-red-600 hover:bg-red-50"
                                              : "text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50"
                                          }`}
                                        >
                                          <Power className="w-3.5 h-3.5" />
                                        </Button>
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>

                        <ListPagination
                          currentPage={
                            selectedOffering
                              ? pagedEnrollments.currentPage
                              : pagedProgramStudents.currentPage
                          }
                          totalPages={
                            selectedOffering
                              ? pagedEnrollments.totalPages
                              : pagedProgramStudents.totalPages
                          }
                          totalItems={
                            selectedOffering
                              ? pagedEnrollments.totalItems
                              : pagedProgramStudents.totalItems
                          }
                          startIndex={
                            selectedOffering
                              ? pagedEnrollments.startIndex
                              : pagedProgramStudents.startIndex
                          }
                          endIndex={
                            selectedOffering
                              ? pagedEnrollments.endIndex
                              : pagedProgramStudents.endIndex
                          }
                          onPageChange={setStudentPage}
                        />
                      </div>
                    )}

                    {/* SUB-TAB B: FACULTY RECORDS (5 per page + Full Screen) */}
                    {recordsTab === "instructors" && (
                      <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <h3 className="text-base font-bold text-slate-900">
                              {selectedOffering
                                ? `Assigned Faculty — ${selectedOffering.courseCode}`
                                : `Department & Program Faculty — ${selectedProgram.code}`}
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {selectedOffering
                                ? `Instructor assigned to ${selectedOffering.courseCode} (Section ${selectedOffering.section})`
                                : `Teaching faculty associated with ${selectedProgram.name}`}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                              <Input
                                value={recordSearch}
                                onChange={(e) => setRecordSearch(e.target.value)}
                                placeholder="Filter faculty..."
                                className="pl-8 h-8 w-40 sm:w-44 text-xs bg-slate-50/70 border-slate-200 focus:bg-white"
                              />
                            </div>
                            <Button
                              type="button"
                              onClick={openAddInstructorModal}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs h-8 gap-1.5"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Add Faculty Profile
                            </Button>
                            <FullScreenToggleButton
                              isFullScreen={false}
                              onToggle={() => setFullscreenList("instructors")}
                              title="Open Faculty Records in Full Screen"
                            />
                          </div>
                        </div>

                        <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                          <table className="w-full text-left text-sm border-collapse bg-white">
                            <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                              <tr>
                                <th className="py-3 px-4">Employee ID</th>
                                <th className="py-3 px-4">Faculty Name</th>
                                <th className="py-3 px-4">Email Address</th>
                                <th className="py-3 px-4">Department</th>
                                <th className="py-3 px-4">Specialization</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                              {loadingRecords ? (
                                <tr>
                                  <td colSpan={5} className="py-10 text-center text-slate-400">
                                    Loading scoped faculty records...
                                  </td>
                                </tr>
                              ) : pagedInstructors.items.length === 0 ? (
                                <tr>
                                  <td colSpan={5} className="py-10 text-center text-slate-500">
                                    No faculty instructors found for this scope yet.
                                  </td>
                                </tr>
                              ) : (
                                pagedInstructors.items.map((ins) => (
                                  <tr
                                    key={ins.id}
                                    className="hover:bg-blue-50/35 transition-colors"
                                  >
                                    <td className="py-3 px-4 font-mono font-semibold text-blue-700">
                                      {ins.employeeId}
                                    </td>
                                    <td className="py-3 px-4 font-semibold text-slate-900">
                                      {ins.userFullName}
                                    </td>
                                    <td className="py-3 px-4 font-mono text-slate-600">
                                      {ins.userEmail}
                                    </td>
                                    <td className="py-3 px-4 font-medium text-slate-700">
                                      {ins.departmentName || "Academic Dept"}
                                    </td>
                                    <td className="py-3 px-4 text-slate-600">
                                      {ins.specialization || "General"}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>

                        <ListPagination
                          currentPage={pagedInstructors.currentPage}
                          totalPages={pagedInstructors.totalPages}
                          totalItems={pagedInstructors.totalItems}
                          startIndex={pagedInstructors.startIndex}
                          endIndex={pagedInstructors.endIndex}
                          onPageChange={setFacultyPage}
                        />
                      </div>
                    )}

                    {/* SUB-TAB C: BULK CSV IMPORT */}
                    {recordsTab === "bulk-import" && (
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                        <form
                          onSubmit={handleCsvImport}
                          className="bg-slate-50/70 rounded-xl border border-slate-200/80 p-5 space-y-4 lg:col-span-1"
                        >
                          <div>
                            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                              <UploadCloud className="w-4 h-4 text-blue-600" />
                              CSV Student Uploader
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                              Scoped to{" "}
                              <strong className="text-blue-700">
                                {selectedProgram.code} — {selectedProgram.name}
                              </strong>
                            </p>
                          </div>

                          <div className="border-2 border-dashed border-blue-200 bg-white rounded-xl p-5 text-center hover:border-blue-400 transition-colors">
                            <FileSpreadsheet className="w-9 h-9 text-blue-600 mx-auto mb-2" />
                            <p className="text-xs font-semibold text-slate-800">
                              Select Student CSV File
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              UTF-8 encoded .csv format
                            </p>
                            <input
                              type="file"
                              accept=".csv,text/csv"
                              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                              className="mt-3 block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
                            />
                          </div>

                          {selectedFile && (
                            <div className="text-xs text-blue-900 bg-blue-50 p-2.5 rounded-lg border border-blue-200">
                              <span className="font-semibold text-blue-700">Selected:</span>{" "}
                              {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                            </div>
                          )}

                          <div className="space-y-2.5 bg-white p-3 rounded-lg border border-slate-200">
                            <p className="text-[11px] font-bold text-slate-700 uppercase">
                              Default Cohort Auto-Enrollment
                            </p>
                            <div>
                              <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                                Department
                              </label>
                              <select
                                value={importDepartmentId}
                                onChange={(e) =>
                                  setImportDepartmentId(e.target.value ? Number(e.target.value) : "")
                                }
                                className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-xs text-slate-900"
                              >
                                <option value="">None (Use CSV column if provided)</option>
                                {selectedProgramDepartments.map((d) => (
                                  <option key={d.id} value={d.id}>
                                    {d.code} — {d.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                                  Academic Year
                                </label>
                                <select
                                  value={importAcademicYearId}
                                  onChange={(e) =>
                                    setImportAcademicYearId(
                                      e.target.value ? Number(e.target.value) : ""
                                    )
                                  }
                                  className="w-full bg-white border border-slate-300 rounded-md px-2 py-1.5 text-xs text-slate-900"
                                >
                                  <option value="">None</option>
                                  {academicYears.map((ay) => (
                                    <option key={ay.id} value={ay.id}>
                                      {ay.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                                  Year Level
                                </label>
                                <select
                                  value={importYearOfStudy}
                                  onChange={(e) => setImportYearOfStudy(Number(e.target.value))}
                                  className="w-full bg-white border border-slate-300 rounded-md px-2 py-1.5 text-xs text-slate-900"
                                >
                                  {[1, 2, 3, 4, 5].map((yr) => (
                                    <option key={yr} value={yr}>
                                      Year {yr}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                                  Section
                                </label>
                                <Input
                                  value={importSection}
                                  onChange={(e) => setImportSection(e.target.value.toUpperCase())}
                                  maxLength={20}
                                  placeholder="A"
                                  className="bg-white border-slate-300 h-[30px] text-xs uppercase"
                                />
                              </div>
                            </div>
                          </div>

                          {selectedOffering && (
                            <label className="flex items-start gap-2 text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={autoEnrollOnImport}
                                onChange={(e) => setAutoEnrollOnImport(e.target.checked)}
                                className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                              />
                              <span>
                                Also enroll imported students into{" "}
                                <strong>
                                  {selectedOffering.courseCode} (Section {selectedOffering.section})
                                </strong>
                              </span>
                            </label>
                          )}

                          <Button
                            type="submit"
                            disabled={!selectedFile || importing}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs h-9"
                          >
                            {importing ? "Processing CSV Batch..." : "Execute Bulk Import"}
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            onClick={handleDownloadSampleCsv}
                            className="w-full border-blue-200 text-blue-700 hover:bg-blue-50 bg-white font-semibold text-xs h-9 gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download CSV Template
                          </Button>
                        </form>

                        <div className="lg:col-span-2 space-y-4">
                          <div className="bg-slate-50/70 rounded-xl border border-slate-200/80 p-5 space-y-3">
                            <h4 className="text-sm font-bold text-slate-900">
                              CSV Specification &amp; Validation Rules
                            </h4>
                            <p className="text-xs text-slate-600">
                              Required CSV column headers in row 1:
                            </p>
                            <code className="block bg-white p-3 rounded-lg border border-blue-200 text-blue-900 font-mono text-xs font-semibold">
                              registrationNumber,firstName,lastName,email,programCode,yearOfStudy
                            </code>
                            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 pt-1">
                              <li>
                                <strong className="text-slate-900">registrationNumber:</strong>{" "}
                                Unique student identifier (e.g. STU-2026-101).
                              </li>
                              <li>
                                <strong className="text-slate-900">programCode:</strong> Must match
                                the scoped program code{" "}
                                <code className="text-blue-700 font-mono font-semibold">
                                  {selectedProgram.code}
                                </code>
                                . Cross-program rows are rejected on the backend.
                              </li>
                              <li>
                                <strong className="text-slate-900">email:</strong> Standard valid
                                email. New user accounts are automatically provisioned with default
                                password <code className="text-blue-700 font-mono">Student@123</code>
                                .
                              </li>
                            </ul>
                          </div>

                          {importResult && (
                            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                                <span className="font-bold text-slate-900 text-sm">
                                  Import Execution Summary
                                </span>
                                <div className="flex gap-2">
                                  <Badge variant="secondary">
                                    Total: {importResult.totalRecords}
                                  </Badge>
                                  <Badge variant="success">
                                    Success: {importResult.successfulRecords}
                                  </Badge>
                                  <Badge variant="destructive">
                                    Failed: {importResult.failedRecords}
                                  </Badge>
                                </div>
                              </div>

                              {importResult.errors.length === 0 ? (
                                <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl text-emerald-900 text-xs font-medium">
                                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                                  <span>
                                    All {importResult.successfulRecords} student records were
                                    validated and imported with 0 errors.
                                  </span>
                                </div>
                              ) : (
                                <div className="overflow-x-auto rounded-lg border border-red-200 max-h-60 overflow-y-auto">
                                  <table className="w-full text-left text-xs bg-white">
                                    <thead className="bg-red-50 text-red-900 uppercase">
                                      <tr>
                                        <th className="p-2.5">Row</th>
                                        <th className="p-2.5">Identifier</th>
                                        <th className="p-2.5">Error Reason</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-red-100">
                                      {importResult.errors.map((err, idx) => (
                                        <tr key={idx} className="hover:bg-red-50/50">
                                          <td className="p-2.5 font-bold text-red-700">
                                            Line {err.rowNumber}
                                          </td>
                                          <td className="p-2.5 font-mono text-slate-800">
                                            {err.identifier}
                                          </td>
                                          <td className="p-2.5 text-red-600 font-medium">
                                            {err.message}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </section>
            )}
          </div>
        )}

        {/* Modals */}
        <ProgramModal
          open={showProgramModal}
          editingProgram={editingProgram}
          form={programForm}
          setForm={setProgramForm}
          submitting={submitting}
          onClose={() => {
            setShowProgramModal(false);
            setEditingProgram(null);
          }}
          onSubmit={handleSaveProgram}
        />

        <YearSemesterModal
          open={showYearSemesterModal}
          mode={yearSemesterMode}
          setMode={setYearSemesterMode}
          editingYear={editingYear}
          editingSemester={editingSemester}
          minFutureDate={todayIso || tomorrowIso}
          academicYears={academicYears}
          yearForm={yearForm}
          setYearForm={setYearForm}
          semesterForm={semesterForm}
          setSemesterForm={setSemesterForm}
          submitting={submitting}
          onClose={() => {
            setShowYearSemesterModal(false);
            setEditingYear(null);
            setEditingSemester(null);
          }}
          onCreateYear={handleCreateYear}
          onCreateSemester={handleCreateSemester}
        />

        <AssignmentModal
          open={showAssignmentModal}
          editingOffering={editingOffering}
          form={assignmentForm}
          setForm={setAssignmentForm}
          courses={
            selectedProgramId && assignmentForm.programId === String(selectedProgramId)
              ? programCourses
              : courses
          }
          programs={programs}
          departments={departments}
          selectedDepartmentId={selectedDepartmentId}
          academicYears={academicYears}
          semesters={semesters}
          instructors={allInstructors}
          submitting={submitting}
          onClose={() => {
            setShowAssignmentModal(false);
            setEditingOffering(null);
          }}
          onSubmit={handleSaveAssignment}
        />

        <AssignmentDetailsModal
          offering={viewingOffering}
          semesters={semesters}
          onClose={() => setViewingOffering(null)}
          onEdit={openEditAssignmentModal}
        />

        <EnrollStudentModal
          open={showEnrollModal}
          offering={selectedOffering}
          program={selectedProgram}
          departments={selectedProgramDepartments}
          academicYears={academicYears}
          availableStudents={availableStudentsToEnroll}
          unassignedStudentUsers={unassignedStudentUsers}
          selectedStudentKey={selectedEnrollStudentKey}
          setSelectedStudentKey={setSelectedEnrollStudentKey}
          cohortForm={studentCohortForm}
          setCohortForm={setStudentCohortForm}
          submitting={submitting}
          onClose={() => setShowEnrollModal(false)}
          onSubmit={handleEnrollStudent}
        />

        <InstructorModal
          open={showInstructorModal}
          form={instructorForm}
          setForm={setInstructorForm}
          instructorUsers={instructorUsers}
          departments={departments}
          submitting={submitting}
          onClose={() => setShowInstructorModal(false)}
          onSubmit={handleCreateInstructor}
        />

        <StudentCohortModal
          open={showStudentModal}
          editingStudent={editingStudent}
          form={studentRecordForm}
          setForm={setStudentRecordForm}
          unassignedStudentUsers={unassignedStudentUsers}
          programs={programs}
          departments={departments}
          academicYears={academicYears}
          submitting={submitting}
          onClose={() => {
            setShowStudentModal(false);
            setEditingStudent(null);
          }}
          onSubmit={handleSaveStudentRecord}
        />

        <ReviewCohortEnrollmentModal
          open={showReviewCohortModal}
          offering={selectedOffering}
          onClose={() => setShowReviewCohortModal(false)}
          onConfirmed={async () => {
            if (selectedProgramId) {
              await Promise.all([
                fetchProgramScopedOfferings(selectedProgramId, selectedOffering?.id ?? null),
                fetchScopedRecords(selectedProgramId, selectedOffering?.id ?? null, selectedDepartmentId),
              ]);
            }
          }}
        />

        {deactivatingProgram && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                  <Power className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Deactivate Degree Program
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Are you sure you want to deactivate {deactivatingProgram.code} —{" "}
                    {deactivatingProgram.name}?
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                Deactivated programs are marked as Inactive and retained for existing records.
                You can reactivate this program later via Edit Program or Activate.
              </p>

              <div className="flex items-center justify-end gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeactivatingProgram(null)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirmDeactivateProgram}
                  disabled={submitting}
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold"
                >
                  {submitting ? "Deactivating..." : "Deactivate"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
