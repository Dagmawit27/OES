"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ExamAnswerReview } from "@/components/exam/ExamAnswerReview";
import { AdminTablePagination } from "@/components/admin/AdminTablePagination";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { examApi } from "@/lib/api/exam";
import { academicApi } from "@/lib/api/academic";
import { resultApi } from "@/lib/api/result";
import { Examination } from "@/types/exam";
import { CourseOffering, Department, Program } from "@/types/academic";
import {
  AttemptGrading,
  CourseExamRosterItem,
  isGradingCompleted,
  isResultPublished,
} from "@/types/result";
import {
  ArrowLeft,
  Award,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  Search,
} from "lucide-react";
import { toast } from "sonner";

interface InstitutionalResultRow extends CourseExamRosterItem {
  examId: number;
  examTitleResolved: string;
  courseOfferingId: number;
  courseCodeResolved: string;
  courseNameResolved: string;
  programIdResolved?: number;
  departmentIdResolved?: number;
}

export default function AdminResultsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [offerings, setOfferings] = useState<CourseOffering[]>([]);
  const [exams, setExams] = useState<Examination[]>([]);

  // 2x2 Filter State
  const [selectedProgramId, setSelectedProgramId] = useState<string>("");
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>("");
  const [selectedOfferingId, setSelectedOfferingId] = useState<string>("");
  const [selectedExamId, setSelectedExamId] = useState<string>("");

  const [rows, setRows] = useState<InstitutionalResultRow[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyAttempted, setOnlyAttempted] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [loadingMetadata, setLoadingMetadata] = useState(true);
  const [loadingResults, setLoadingResults] = useState(false);

  // Answer Sheet Inspection State
  const [selectedGrading, setSelectedGrading] = useState<AttemptGrading | null>(null);
  const [inspectedRow, setInspectedRow] = useState<InstitutionalResultRow | null>(null);
  const [loadingAttempt, setLoadingAttempt] = useState(false);

  // Load Foundation Academic Metadata & Examinations
  useEffect(() => {
    setLoadingMetadata(true);
    Promise.all([
      academicApi.getPrograms().catch(() => null),
      academicApi.getDepartments().catch(() => null),
      academicApi.getCourseOfferings().catch(() => null),
      examApi.getExaminations({ size: 200 }).catch(() => null),
    ])
      .then(([pRes, dRes, oRes, exRes]) => {
        if (pRes?.data) setPrograms(pRes.data);
        if (dRes?.data) setDepartments(dRes.data);
        if (oRes?.data) setOfferings(oRes.data);
        if (exRes?.data?.content) setExams(exRes.data.content);
      })
      .catch(() => {
        toast.error("Failed to load institutional metadata.");
      })
      .finally(() => {
        setLoadingMetadata(false);
      });
  }, []);

  // Cascading Filter Options
  const filteredDepartments = useMemo(() => {
    if (!selectedProgramId) return departments;
    return departments.filter((d) => d.programId === Number(selectedProgramId));
  }, [departments, selectedProgramId]);

  const filteredOfferings = useMemo(() => {
    return offerings.filter((co) => {
      if (selectedProgramId && co.programId !== Number(selectedProgramId)) return false;
      if (selectedDepartmentId && co.departmentId !== Number(selectedDepartmentId)) return false;
      return true;
    });
  }, [offerings, selectedProgramId, selectedDepartmentId]);

  const filteredExams = useMemo(() => {
    return exams.filter((ex) => {
      if (selectedProgramId && ex.programId !== Number(selectedProgramId)) return false;
      if (selectedDepartmentId && ex.departmentId !== Number(selectedDepartmentId)) return false;
      if (selectedOfferingId && ex.courseOfferingId !== Number(selectedOfferingId)) return false;
      return true;
    });
  }, [exams, selectedProgramId, selectedDepartmentId, selectedOfferingId]);

  // Active Filter Labels for Breadcrumb
  const selectedProgram = useMemo(
    () => programs.find((p) => String(p.id) === selectedProgramId) || null,
    [programs, selectedProgramId]
  );
  const selectedDepartment = useMemo(
    () => departments.find((d) => String(d.id) === selectedDepartmentId) || null,
    [departments, selectedDepartmentId]
  );
  const selectedOffering = useMemo(
    () => offerings.find((o) => String(o.id) === selectedOfferingId) || null,
    [offerings, selectedOfferingId]
  );
  const selectedExam = useMemo(
    () => exams.find((e) => String(e.id) === selectedExamId) || null,
    [exams, selectedExamId]
  );

  const hasAllFourSelected = Boolean(
    selectedProgramId && selectedDepartmentId && selectedOfferingId && selectedExamId
  );

  // Load Student Result Rows only when all 4 options (Program, Department, Course, Exam) are selected
  const loadResultsTable = useCallback(async () => {
    if (
      loadingMetadata ||
      !selectedProgramId ||
      !selectedDepartmentId ||
      !selectedOfferingId ||
      !selectedExamId
    ) {
      setRows([]);
      return;
    }

    const exam = exams.find((e) => String(e.id) === selectedExamId);
    if (!exam) {
      setRows([]);
      return;
    }

    setLoadingResults(true);
    try {
      const res = await resultApi.getOfficerExamResults(exam.id);
      if (res.success && res.data) {
        setRows(
          res.data.map<InstitutionalResultRow>((item) => ({
            ...item,
            examId: exam.id,
            examTitleResolved: exam.title,
            courseOfferingId: exam.courseOfferingId,
            courseCodeResolved: exam.courseCode || "",
            courseNameResolved: exam.courseName || "Course",
            programIdResolved: exam.programId,
            departmentIdResolved: exam.departmentId,
          }))
        );
      } else {
        setRows([]);
      }
    } catch {
      toast.error("Failed to load examination results.");
      setRows([]);
    } finally {
      setLoadingResults(false);
    }
  }, [
    loadingMetadata,
    selectedProgramId,
    selectedDepartmentId,
    selectedOfferingId,
    selectedExamId,
    exams,
  ]);

  useEffect(() => {
    loadResultsTable();
    setCurrentPage(1);
  }, [loadResultsTable]);

  // Filter Handlers (Hierarchical Cascading)
  const handleProgramChange = (value: string) => {
    setSelectedProgramId(value);
    setSelectedDepartmentId("");
    setSelectedOfferingId("");
    setSelectedExamId("");
    setSelectedGrading(null);
    setInspectedRow(null);
  };

  const handleDepartmentChange = (value: string) => {
    setSelectedDepartmentId(value);
    if (value) {
      const dept = departments.find((d) => String(d.id) === value);
      if (dept?.programId) {
        setSelectedProgramId(String(dept.programId));
      }
    }
    setSelectedOfferingId("");
    setSelectedExamId("");
    setSelectedGrading(null);
    setInspectedRow(null);
  };

  const handleOfferingChange = (value: string) => {
    setSelectedOfferingId(value);
    if (value) {
      const off = offerings.find((o) => String(o.id) === value);
      if (off?.programId) setSelectedProgramId(String(off.programId));
      if (off?.departmentId) setSelectedDepartmentId(String(off.departmentId));
    }
    setSelectedExamId("");
    setSelectedGrading(null);
    setInspectedRow(null);
  };

  const handleExamChange = (value: string) => {
    setSelectedExamId(value);
    if (value) {
      const ex = exams.find((e) => String(e.id) === value);
      if (ex?.programId) setSelectedProgramId(String(ex.programId));
      if (ex?.departmentId) setSelectedDepartmentId(String(ex.departmentId));
      if (ex?.courseOfferingId) setSelectedOfferingId(String(ex.courseOfferingId));
    }
    setSelectedGrading(null);
    setInspectedRow(null);
  };

  const handleResetFilters = () => {
    setSelectedProgramId("");
    setSelectedDepartmentId("");
    setSelectedOfferingId("");
    setSelectedExamId("");
    setSearchQuery("");
    setOnlyAttempted(false);
    setSelectedGrading(null);
    setInspectedRow(null);
  };

  const handleInspectStudentAttempt = async (row: InstitutionalResultRow) => {
    if (!row.attemptId) {
      toast.info("This candidate has not started this examination yet.");
      return;
    }
    setLoadingAttempt(true);
    setInspectedRow(row);
    try {
      const res = await resultApi.getAttemptGrading(row.attemptId);
      if (res.success && res.data) {
        setSelectedGrading(res.data);
      } else {
        toast.error("Unable to load answer review for this sitting.");
        setInspectedRow(null);
      }
    } catch {
      toast.error("Failed to load candidate question and answer breakdown.");
      setInspectedRow(null);
    } finally {
      setLoadingAttempt(false);
    }
  };

  const handleExportCsv = async () => {
    if (!selectedExam) {
      toast.info("Select a specific Exam in the filter card above to download its official CSV report.");
      return;
    }
    try {
      toast.info("Generating official CSV results export...");
      await resultApi.downloadResultsCsv(selectedExam.id, selectedExam.title);
      toast.success("CSV export downloaded successfully.");
    } catch {
      toast.error("Failed to export results CSV.");
    }
  };

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      if (onlyAttempted && !r.attemptId) return false;
      if (!q) return true;
      return (
        r.studentName.toLowerCase().includes(q) ||
        r.registrationNumber.toLowerCase().includes(q) ||
        r.courseCodeResolved.toLowerCase().includes(q) ||
        r.courseNameResolved.toLowerCase().includes(q) ||
        r.examTitleResolved.toLowerCase().includes(q)
      );
    });
  }, [rows, searchQuery, onlyAttempted]);

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredRows.length / pageSize) || 1;

  const summaryStats = useMemo(() => {
    const total = rows.length;
    const submitted = rows.filter((r) => Boolean(r.attemptId)).length;
    const completed = rows.filter((r) => isGradingCompleted(r.gradingStatus)).length;
    const published = rows.filter((r) => isResultPublished(r.publicationStatus)).length;
    return { total, submitted, completed, published };
  }, [rows]);

  // Determine the final active breadcrumb badge
  const activeLeafKey = inspectedRow
    ? "student"
    : selectedExam
      ? "exam"
      : selectedOffering
        ? "course"
        : selectedDepartment
          ? "department"
          : selectedProgram
            ? "program"
            : "root";

  return (
    <ProtectedRoute allowedRoles={["ROLE_ADMIN"]}>
      <DashboardShell>
        <div className="space-y-6 max-w-7xl mx-auto pb-12">
          {/* Interactive Hierarchical Breadcrumb Bar */}
          <nav
            aria-label="Institutional results breadcrumb"
            className="flex flex-wrap items-center gap-1.5 px-4 py-3 shadow-2xs text-xs"
          >
            

            {selectedProgram && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <button
                  type="button"
                  onClick={() => handleProgramChange(String(selectedProgram.id))}
                  className={`px-2.5 py-1 rounded-full font-semibold transition-all cursor-pointer ${
                    activeLeafKey === "program"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-blue-700 hover:bg-blue-50"
                  }`}
                >
                  {selectedProgram.name}
                </button>
              </>
            )}

            {selectedDepartment && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <button
                  type="button"
                  onClick={() => handleDepartmentChange(String(selectedDepartment.id))}
                  className={`px-2.5 py-1 rounded-full font-semibold transition-all cursor-pointer ${
                    activeLeafKey === "department"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-blue-700 hover:bg-blue-50"
                  }`}
                >
                  {selectedDepartment.name}
                </button>
              </>
            )}

            {selectedOffering && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <button
                  type="button"
                  onClick={() => handleOfferingChange(String(selectedOffering.id))}
                  className={`px-2.5 py-1 rounded-full font-semibold transition-all cursor-pointer ${
                    activeLeafKey === "course"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-blue-700 hover:bg-blue-50"
                  }`}
                >
                  {selectedOffering.courseCode} · {selectedOffering.courseName}
                </button>
              </>
            )}

            {selectedExam && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGrading(null);
                    setInspectedRow(null);
                  }}
                  className={`px-2.5 py-1 rounded-full font-semibold transition-all cursor-pointer ${
                    activeLeafKey === "exam"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-blue-700 hover:bg-blue-50"
                  }`}
                >
                  {selectedExam.title} · Student results
                </button>
              </>
            )}

            {inspectedRow && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="px-2.5 py-1 rounded-full font-semibold bg-blue-600 text-white shadow-xs">
                  {inspectedRow.studentName}
                </span>
              </>
            )}
          </nav>

          {/* Header Section */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            
            {selectedExam && !selectedGrading && (
              <Button
                type="button"
                variant="outline"
                onClick={handleExportCsv}
                disabled={rows.length === 0}
                className="gap-2 border-blue-200 text-blue-700 hover:bg-blue-50 bg-white self-start sm:self-auto text-xs font-semibold"
              >
                <Download className="h-4 w-4" />
                Export RFC 4180 CSV
              </Button>
            )}
          </div>

          {/* 2x2 Cascading Filter Form Card */}
          <Card className="border-slate-200/90 bg-white rounded-2xl shadow-xs ml-auto mr-auto w-[700px]">
            <CardContent className="p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Program */}
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1.5">
                    Program
                  </label>
                  <div className="relative">
                    <select
                      value={selectedProgramId}
                      onChange={(e) => handleProgramChange(e.target.value)}
                      aria-label="Filter by Program"
                      className={`w-full appearance-none rounded-xl border bg-white px-3.5 py-2.5 pr-9 text-sm text-slate-800 focus:outline-none transition-all cursor-pointer ${
                        activeLeafKey === "program"
                          ? "border-2 border-blue-600 font-medium"
                          : "border-slate-200 hover:border-slate-300 focus:border-blue-600"
                      }`}
                    >
                      <option value="">Select program</option>
                      {programs.map((p) => (
                        <option key={p.id} value={String(p.id)}>
                          {p.name} ({p.code})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Department */}
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1.5">
                    Department
                  </label>
                  <div className="relative">
                    <select
                      value={selectedDepartmentId}
                      disabled={!selectedProgramId}
                      onChange={(e) => handleDepartmentChange(e.target.value)}
                      aria-label="Filter by Department"
                      className={`w-full appearance-none rounded-xl border bg-white px-3.5 py-2.5 pr-9 text-sm text-slate-800 focus:outline-none transition-all disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer ${
                        activeLeafKey === "department"
                          ? "border-2 border-blue-600 font-medium"
                          : "border-slate-200 hover:border-slate-300 focus:border-blue-600"
                      }`}
                    >
                      <option value="">
                        {selectedProgramId ? "Select department" : "Select program first"}
                      </option>
                      {filteredDepartments.map((d) => (
                        <option key={d.id} value={String(d.id)}>
                          {d.name} ({d.code})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Course */}
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1.5">
                    Course
                  </label>
                  <div className="relative">
                    <select
                      value={selectedOfferingId}
                      disabled={!selectedDepartmentId}
                      onChange={(e) => handleOfferingChange(e.target.value)}
                      aria-label="Filter by Course"
                      className={`w-full appearance-none rounded-xl border bg-white px-3.5 py-2.5 pr-9 text-sm text-slate-800 focus:outline-none transition-all disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer ${
                        activeLeafKey === "course"
                          ? "border-2 border-blue-600 font-medium"
                          : "border-slate-200 hover:border-slate-300 focus:border-blue-600"
                      }`}
                    >
                      <option value="">
                        {selectedDepartmentId ? "Select course" : "Select department first"}
                      </option>
                      {filteredOfferings.map((co) => (
                        <option key={co.id} value={String(co.id)}>
                          {co.courseCode} · {co.courseName} (
                          {co.section === "ALL" ? "All Sections" : `Sec ${co.section}`})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Exam */}
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1.5">
                    Exam
                  </label>
                  <div className="relative">
                    <select
                      value={selectedExamId}
                      disabled={!selectedOfferingId}
                      onChange={(e) => handleExamChange(e.target.value)}
                      aria-label="Filter by Exam"
                      className={`w-full appearance-none rounded-xl border bg-white px-3.5 py-2.5 pr-9 text-sm text-slate-800 focus:outline-none transition-all disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer ${
                        activeLeafKey === "exam" || selectedExamId
                          ? "border-2 border-blue-600 font-medium"
                          : "border-slate-200 hover:border-slate-300 focus:border-blue-600"
                      }`}
                    >
                      <option value="">
                        {selectedOfferingId ? "Select exam" : "Select course first"}
                      </option>
                      {filteredExams.map((ex) => (
                        <option key={ex.id} value={String(ex.id)}>
                          {ex.courseCode ? `${ex.courseCode} · ` : ""}
                          {ex.title}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-900 underline underline-offset-4 cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Answer Sheet Detail View when a Candidate is Clicked */}
          {loadingAttempt ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center space-y-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto" />
              <p className="text-xs text-slate-500">Loading candidate question answers and answer key...</p>
            </div>
          ) : selectedGrading && inspectedRow ? (
            <div className="space-y-4 animate-in fade-in duration-200">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedGrading(null);
                  setInspectedRow(null);
                }}
                className="gap-1.5 bg-white border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700 text-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Results Table
              </Button>

              <ExamAnswerReview
                title={selectedGrading.examinationTitle || inspectedRow.examTitleResolved}
                courseCode={inspectedRow.courseCodeResolved}
                courseName={inspectedRow.courseNameResolved}
                studentName={selectedGrading.studentName}
                registrationNumber={
                  selectedGrading.studentRegistrationNumber || inspectedRow.registrationNumber
                }
                statusBadgeText={
                  selectedGrading.publicationStatus === "PUBLISHED"
                    ? "Published Official Result"
                    : selectedGrading.gradingStatus === "COMPLETED"
                      ? "Grading Completed (Draft)"
                      : "Submitted Review"
                }
                earnedMarks={
                  selectedGrading.currentEarnedMarks !== undefined
                    ? selectedGrading.currentEarnedMarks
                    : (selectedGrading.earnedMarks ?? null)
                }
                totalMarks={Number(selectedGrading.totalMarks ?? inspectedRow.totalMarks ?? 0)}
                gradedAt={selectedGrading.gradedAt}
                questions={selectedGrading.questions}
              />
            </div>
          ) : !hasAllFourSelected ? (
            <Card className="border-dashed border-2 border-slate-200 bg-white rounded-2xl py-14 text-center shadow-2xs animate-in fade-in duration-200">
              <CardContent className="space-y-3 max-w-lg mx-auto">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Select Program, Department, Course, and Exam
                </h3>
                <p className="text-xs text-slate-500">
                  Choose all 4 filters above to load and display the student examination results table.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] font-semibold">
                  {[
                    { label: "1. Program", done: Boolean(selectedProgramId) },
                    { label: "2. Department", done: Boolean(selectedDepartmentId) },
                    { label: "3. Course", done: Boolean(selectedOfferingId) },
                    { label: "4. Exam", done: Boolean(selectedExamId) },
                  ].map((step) => (
                    <span
                      key={step.label}
                      className={`px-2.5 py-1 rounded-full border ${
                        step.done
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : "bg-slate-50 text-slate-500 border-slate-200"
                      }`}
                    >
                      {step.label}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-5 animate-in fade-in duration-200">
              
             

              {/* Results Table */}
              <Card className="border-slate-200 bg-white shadow-xs overflow-hidden">
                <CardHeader className="bg-slate-50/70 border-b border-slate-100 py-3.5 px-5 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-blue-600" />
                    Student Results 
                  </CardTitle>
                  <div className="relative w-full sm:w-80">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      placeholder="Search student name, ID, course, or exam..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="pl-8 h-9 text-xs bg-white border-slate-200"
                    />
                  </div>
                </CardHeader>

                <CardContent className="p-0">
                  {loadingMetadata || loadingResults ? (
                    <div className="py-16 text-center space-y-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto" />
                      <p className="text-xs text-slate-500">Loading student examination outcomes...</p>
                    </div>
                  ) : filteredRows.length === 0 ? (
                    <div className="py-16 text-center text-xs text-slate-500">
                      No examination results found for the selected filters.
                    </div>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              <th className="py-3.5 px-5">Student ID</th>
                              <th className="py-3.5 px-5">Student Name</th>
                              <th className="py-3.5 px-5">Course</th>
                              <th className="py-3.5 px-5">Exam</th>
                              <th className="py-3.5 px-5">Submission Status</th>
                              <th className="py-3.5 px-5">Grading Status</th>
                              <th className="py-3.5 px-5">Earned Marks</th>
                              <th className="py-3.5 px-5">Publication</th>
                              <th className="py-3.5 px-5 text-right">Review</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {paginatedRows.map((item) => {
                              const canInspect = Boolean(item.attemptId);
                              const graded = isGradingCompleted(item.gradingStatus);
                              const published = isResultPublished(item.publicationStatus);

                              return (
                                <tr
                                  key={`${item.examId}-${item.studentId}`}
                                  onClick={() => canInspect && handleInspectStudentAttempt(item)}
                                  className={`transition-colors ${
                                    canInspect
                                      ? "hover:bg-blue-50/50 cursor-pointer"
                                      : "opacity-75 bg-slate-50/30"
                                  }`}
                                >
                                  <td className="py-3.5 px-5 font-mono font-bold text-blue-700">
                                    {item.registrationNumber}
                                  </td>
                                  <td className="py-3.5 px-5 font-semibold text-slate-900">
                                    {item.studentName}
                                  </td>
                                  <td className="py-3.5 px-5 text-slate-700">
                                    <span className="font-mono font-semibold text-slate-900">
                                      {item.courseCodeResolved}
                                    </span>{" "}
                                    <span className="text-slate-500 hidden lg:inline">
                                      · {item.courseNameResolved}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-5 font-medium text-slate-800">
                                    {item.examTitleResolved}
                                  </td>
                                  <td className="py-3.5 px-5">
                                    <Badge
                                      variant="outline"
                                      className={
                                        item.attemptId
                                          ? "bg-blue-50 text-blue-700 border-blue-200"
                                          : "bg-slate-100 text-slate-500 border-slate-200"
                                      }
                                    >
                                      {item.attemptStatus || "Not Attempted"}
                                    </Badge>
                                  </td>
                                  <td className="py-3.5 px-5">
                                    <Badge
                                      className={
                                        graded
                                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 border"
                                          : "bg-amber-50 text-amber-700 border-amber-200 border"
                                      }
                                    >
                                      {item.gradingStatus || "Pending"}
                                    </Badge>
                                  </td>
                                  <td className="py-3.5 px-5 font-mono font-bold text-slate-900">
                                    {item.earnedMarks !== null && item.earnedMarks !== undefined
                                      ? `${Number(item.earnedMarks).toFixed(2)} / ${Number(
                                          item.totalMarks ?? 0
                                        ).toFixed(2)}`
                                      : item.attemptId
                                        ? "Pending"
                                        : "—"}
                                  </td>
                                  <td className="py-3.5 px-5">
                                    <Badge
                                      className={
                                        published
                                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 border"
                                          : "bg-slate-100 text-slate-600 border-slate-200 border"
                                      }
                                    >
                                      {item.publicationStatus || "Draft"}
                                    </Badge>
                                  </td>
                                  <td className="py-3.5 px-5 text-right">
                                    {canInspect ? (
                                      <span className="inline-flex items-center gap-1 text-blue-600 font-semibold">
                                        <Eye className="w-3.5 h-3.5" />
                                        Inspect
                                      </span>
                                    ) : (
                                      <span className="text-slate-400">—</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <AdminTablePagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        totalItems={filteredRows.length}
                        pageSize={pageSize}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={(size) => {
                          setPageSize(size);
                          setCurrentPage(1);
                        }}
                      />
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </DashboardShell>
    </ProtectedRoute>
  );
}
