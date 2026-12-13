"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ExamAnswerReview } from "@/components/exam/ExamAnswerReview";
import { examApi } from "@/lib/api/exam";
import { resultApi } from "@/lib/api/result";
import { Examination } from "@/types/exam";
import {
  AttemptGrading,
  CourseExamRosterItem,
  isGradingCompleted,
  isResultPublished,
} from "@/types/result";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  HelpCircle,
  Search,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

export interface CourseExamExplorerProps {
  mode: "student" | "course-roster";
  courseOfferingId: number;
  courseCode?: string;
  courseName?: string;
  section?: string;
  semesterName?: string;
  instructorName?: string;
  studentId?: number;
  studentName?: string;
  studentRegNo?: string;
  onBackToCourses?: () => void;
  backToCoursesLabel?: string;
}

interface StudentExamSummary {
  exam: Examination;
  rosterItem: CourseExamRosterItem | null;
}

function getExamStatusBadgeClass(status: string): string {
  switch (status) {
    case "COMPLETED":
    case "APPROVED":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "SCHEDULED":
    case "ONGOING":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "SUBMITTED":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "REJECTED":
    case "CANCELLED":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export function CourseExamExplorer({
  mode,
  courseOfferingId,
  courseCode,
  courseName,
  section,
  semesterName,
  instructorName,
  studentId,
  studentName,
  studentRegNo,
  onBackToCourses,
  backToCoursesLabel = "Back to Courses",
}: CourseExamExplorerProps) {
  const [exams, setExams] = useState<Examination[]>([]);
  const [studentExamMap, setStudentExamMap] = useState<Record<number, CourseExamRosterItem | null>>({});
  const [loadingExams, setLoadingExams] = useState(true);

  const [selectedExam, setSelectedExam] = useState<Examination | null>(null);
  const [roster, setRoster] = useState<CourseExamRosterItem[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [rosterSearch, setRosterSearch] = useState("");
  const [onlyAttempted, setOnlyAttempted] = useState(false);

  const [selectedGrading, setSelectedGrading] = useState<AttemptGrading | null>(null);
  const [loadingAttempt, setLoadingAttempt] = useState(false);

  const loadCourseExams = useCallback(async () => {
    setLoadingExams(true);
    setSelectedExam(null);
    setSelectedGrading(null);
    setRoster([]);
    try {
      const res = await examApi.getExaminations({
        courseOfferingId,
        size: 100,
      });
      const list = res.success && res.data ? res.data.content : [];
      setExams(list);

      if (mode === "student" && studentId && list.length > 0) {
        const rosterEntries = await Promise.all(
          list.map(async (exam) => {
            try {
              const rRes = await resultApi.getOfficerExamResults(exam.id);
              const match =
                rRes.success && rRes.data
                  ? rRes.data.find((item) => item.studentId === studentId) || null
                  : null;
              return [exam.id, match] as const;
            } catch {
              return [exam.id, null] as const;
            }
          })
        );
        const mapped: Record<number, CourseExamRosterItem | null> = {};
        rosterEntries.forEach(([examId, item]) => {
          mapped[examId] = item;
        });
        setStudentExamMap(mapped);
      }
    } catch {
      toast.error("Failed to load course examinations.");
    } finally {
      setLoadingExams(false);
    }
  }, [courseOfferingId, mode, studentId]);

  useEffect(() => {
    loadCourseExams();
  }, [loadCourseExams]);

  const handleOpenAttemptReview = async (attemptId: number, exam: Examination) => {
    setLoadingAttempt(true);
    setSelectedExam(exam);
    try {
      const res = await resultApi.getAttemptGrading(attemptId);
      if (res.success && res.data) {
        setSelectedGrading(res.data);
      } else {
        toast.error("Could not load attempt answer breakdown.");
      }
    } catch {
      toast.error("Failed to load student question and answer review.");
    } finally {
      setLoadingAttempt(false);
    }
  };

  const handleSelectExamForRoster = async (exam: Examination) => {
    setSelectedExam(exam);
    setSelectedGrading(null);
    setRosterSearch("");
    setLoadingRoster(true);
    try {
      const res = await resultApi.getOfficerExamResults(exam.id);
      if (res.success && res.data) {
        setRoster(res.data);
      } else {
        setRoster([]);
      }
    } catch {
      toast.error("Failed to load students who took this examination.");
      setRoster([]);
    } finally {
      setLoadingRoster(false);
    }
  };

  const handleExportCsv = async () => {
    if (!selectedExam) return;
    try {
      toast.info("Generating official CSV results export...");
      await resultApi.downloadResultsCsv(selectedExam.id, selectedExam.title);
      toast.success("CSV export downloaded successfully.");
    } catch {
      toast.error("Failed to export results CSV.");
    }
  };

  const studentExamSummaries = useMemo<StudentExamSummary[]>(() => {
    const items = exams.map((exam) => ({
      exam,
      rosterItem: studentExamMap[exam.id] || null,
    }));
    // Prioritize attempted examinations first so taken exams appear immediately at the top
    return items.sort((a, b) => {
      const aTaken = a.rosterItem?.attemptId ? 1 : 0;
      const bTaken = b.rosterItem?.attemptId ? 1 : 0;
      if (aTaken !== bTaken) return bTaken - aTaken;
      return b.exam.id - a.exam.id;
    });
  }, [exams, studentExamMap]);

  const filteredRoster = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    return roster.filter((item) => {
      if (onlyAttempted && !item.attemptId) return false;
      return (
        !q ||
        item.studentName.toLowerCase().includes(q) ||
        item.registrationNumber.toLowerCase().includes(q)
      );
    });
  }, [roster, rosterSearch, onlyAttempted]);

  const rosterStats = useMemo(() => {
    const total = roster.length;
    const attempted = roster.filter((r) => Boolean(r.attemptId)).length;
    const completed = roster.filter((r) => isGradingCompleted(r.gradingStatus)).length;
    const published = roster.filter((r) => isResultPublished(r.publicationStatus)).length;
    return { total, attempted, completed, published };
  }, [roster]);

  // View 3: Full Question & Answer Review Screen (Shared ExamAnswerReview component)
  if (loadingAttempt) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center space-y-3 animate-in fade-in duration-150">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto" />
        <p className="text-xs text-slate-500">Loading candidate question answers and key...</p>
      </div>
    );
  }

  if (selectedGrading && selectedExam) {
    const backTargetLabel =
      mode === "student" ? "Back to Course Examinations" : "Back to Exam Candidates";
    const resolvedEarnedMarks =
      selectedGrading.currentEarnedMarks !== undefined
        ? selectedGrading.currentEarnedMarks
        : (selectedGrading.earnedMarks ?? null);

    return (
      <div className="space-y-4 animate-in fade-in duration-200">
        {/* Sub-navigation & Clickable Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-2xs">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSelectedGrading(null);
              if (mode === "student") {
                setSelectedExam(null);
              }
            }}
            className="gap-1.5 border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700 text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {backTargetLabel}
          </Button>

          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            {onBackToCourses && (
              <>
                <button
                  type="button"
                  onClick={onBackToCourses}
                  className="hover:text-blue-600 font-medium cursor-pointer"
                >
                  Courses
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedGrading(null);
                setSelectedExam(null);
              }}
              className="hover:text-blue-600 font-medium cursor-pointer"
            >
              {courseCode || "Course"}
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            {mode === "course-roster" ? (
              <button
                type="button"
                onClick={() => setSelectedGrading(null)}
                className="hover:text-blue-600 font-medium cursor-pointer"
              >
                {selectedExam.title}
              </button>
            ) : (
              <span className="font-medium text-slate-700">{selectedExam.title}</span>
            )}
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-blue-700 font-semibold">
              {selectedGrading.studentName}
            </span>
          </div>
        </div>

        <ExamAnswerReview
          title={selectedGrading.examinationTitle || selectedGrading.examTitle || selectedExam.title}
          courseCode={courseCode || selectedExam.courseCode}
          courseName={courseName || selectedExam.courseName}
          studentName={selectedGrading.studentName}
          registrationNumber={
            selectedGrading.studentRegistrationNumber || selectedGrading.registrationNumber
          }
          statusBadgeText={
            selectedGrading.publicationStatus === "PUBLISHED"
              ? "Published Official Result"
              : selectedGrading.gradingStatus === "COMPLETED"
                ? "Grading Completed (Draft)"
                : "Submitted Attempt Review"
          }
          earnedMarks={resolvedEarnedMarks}
          totalMarks={Number(selectedGrading.totalMarks ?? selectedExam.totalMarks ?? 0)}
          gradedAt={selectedGrading.gradedAt}
          questions={selectedGrading.questions}
        />
      </div>
    );
  }

  // View 2 (course-roster mode): Selected Exam -> Students who took that exam
  if (mode === "course-roster" && selectedExam) {
    return (
      <div className="space-y-5 animate-in fade-in duration-200">
        {/* Exam Header Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedExam(null)}
                className="gap-1.5 border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700 text-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Course Exams
              </Button>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                {onBackToCourses && (
                  <>
                    <button
                      type="button"
                      onClick={onBackToCourses}
                      className="hover:text-blue-600 font-medium cursor-pointer"
                    >
                      Courses
                    </button>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedExam(null)}
                  className="hover:text-blue-600 font-medium cursor-pointer"
                >
                  {courseCode} {section ? `· Sec ${section}` : ""}
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-blue-700 font-semibold">{selectedExam.title}</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={roster.length === 0}
              className="gap-1.5 border-blue-200 text-blue-700 hover:bg-blue-50 text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </Button>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">{selectedExam.title}</h3>
                <Badge className={`text-[10px] border ${getExamStatusBadgeClass(selectedExam.status)}`}>
                  {selectedExam.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {courseCode} — {courseName}
                {section ? ` · Section ${section}` : ""}
                {selectedExam.durationMinutes ? ` · ${selectedExam.durationMinutes} min` : ""} · Total{" "}
                {Number(selectedExam.totalMarks).toFixed(2)} marks
              </p>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-bold uppercase text-slate-500">Enrolled</div>
                <div className="text-base font-bold text-slate-900">{rosterStats.total}</div>
              </div>
              <div className="px-3 py-2 rounded-xl bg-blue-50/70 border border-blue-200">
                <div className="text-[10px] font-bold uppercase text-blue-700">Attempted</div>
                <div className="text-base font-bold text-blue-700">{rosterStats.attempted}</div>
              </div>
              <div className="px-3 py-2 rounded-xl bg-indigo-50/70 border border-indigo-200">
                <div className="text-[10px] font-bold uppercase text-indigo-700">Graded</div>
                <div className="text-base font-bold text-indigo-700">{rosterStats.completed}</div>
              </div>
              <div className="px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <div className="text-[10px] font-bold uppercase text-emerald-700">Published</div>
                <div className="text-base font-bold text-emerald-700">{rosterStats.published}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Search & Attempted Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search student name or ID..."
              value={rosterSearch}
              onChange={(e) => setRosterSearch(e.target.value)}
              className="pl-8 h-9 text-xs bg-white border-slate-200"
            />
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setOnlyAttempted(false)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                !onlyAttempted ? "bg-white text-blue-700 shadow-2xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All Candidates ({roster.length})
            </button>
            <button
              type="button"
              onClick={() => setOnlyAttempted(true)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                onlyAttempted ? "bg-white text-blue-700 shadow-2xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Attempted Only ({rosterStats.attempted})
            </button>
          </div>
        </div>

        {/* Students Table */}
        <Card className="border-slate-200 bg-white shadow-xs overflow-hidden">
          <CardHeader className="bg-slate-50/70 border-b border-slate-100 py-3.5 px-5 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              Candidates in {selectedExam.title}
            </CardTitle>
            <span className="text-[11px] text-slate-500">
              Click any attempted candidate to inspect questions, selections &amp; answer key
            </span>
          </CardHeader>
          <CardContent className="p-0">
            {loadingRoster ? (
              <div className="py-14 text-center space-y-2">
                <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-blue-600 mx-auto" />
                <p className="text-xs text-slate-500">Loading examination candidate roster...</p>
              </div>
            ) : filteredRoster.length === 0 ? (
              <div className="py-14 text-center text-xs text-slate-500">
                No candidates match the selected filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-5">Student ID</th>
                      <th className="py-3 px-5">Student Name</th>
                      <th className="py-3 px-5">Attempt Status</th>
                      <th className="py-3 px-5">Grading Status</th>
                      <th className="py-3 px-5">Earned Marks</th>
                      <th className="py-3 px-5">Publication</th>
                      <th className="py-3 px-5 text-right">Review</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRoster.map((item) => {
                      const canInspect = Boolean(item.attemptId);
                      const graded = isGradingCompleted(item.gradingStatus);
                      const published = isResultPublished(item.publicationStatus);

                      return (
                        <tr
                          key={item.studentId}
                          onClick={() => {
                            if (item.attemptId) {
                              handleOpenAttemptReview(item.attemptId, selectedExam);
                            }
                          }}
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
                                  item.totalMarks ?? selectedExam.totalMarks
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
                                Inspect Answers
                              </span>
                            ) : (
                              <span className="text-slate-400">No attempt</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // View 1: Course Examinations List (shared by both Student course click and Instructor course click)
  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Course Banner & Breadcrumb */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {onBackToCourses && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onBackToCourses}
              className="gap-1.5 border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700 text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {backToCoursesLabel}
            </Button>
          )}
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            {onBackToCourses && (
              <>
                <button
                  type="button"
                  onClick={onBackToCourses}
                  className="hover:text-blue-600 font-medium cursor-pointer"
                >
                  {mode === "student" ? "Enrolled Courses" : "Courses"}
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </>
            )}
            <span className="text-blue-700 font-semibold">
              {courseCode || "Course"} {section ? `· Sec ${section}` : ""}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              {courseCode && (
                <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                  {courseCode}
                </span>
              )}
              {section && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                  Section {section}
                </span>
              )}
              {semesterName && (
                <span className="text-xs text-slate-500 font-medium">{semesterName}</span>
              )}
            </div>
            <h3 className="text-lg font-bold text-slate-900 mt-1.5">
              {courseName || "Course Examinations"}
            </h3>
            {mode === "student" && studentName ? (
              <p className="text-xs text-slate-500">
                Examinations taken by <strong className="text-slate-700">{studentName}</strong>{" "}
                {studentRegNo ? `(${studentRegNo})` : ""}
              </p>
            ) : instructorName ? (
              <p className="text-xs text-slate-500">
                Instructor: <strong className="text-slate-700">{instructorName}</strong> · Click any
                examination to see all participating students and their answer sheets
              </p>
            ) : null}
          </div>

          <Badge className="bg-blue-50 text-blue-700 border border-blue-200 text-xs self-start sm:self-center">
            {exams.length} Examination{exams.length === 1 ? "" : "s"}
          </Badge>
        </div>
      </div>

      {/* Examinations List */}
      {loadingExams ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-14 text-center space-y-2">
          <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-blue-600 mx-auto" />
          <p className="text-xs text-slate-500">Loading course examinations...</p>
        </div>
      ) : exams.length === 0 ? (
        <Card className="border-dashed border-2 border-slate-200 py-14 text-center bg-white rounded-2xl">
          <CardContent className="space-y-2">
            <HelpCircle className="w-8 h-8 text-slate-300 mx-auto" />
            <h4 className="text-sm font-bold text-slate-800">No Examinations Found</h4>
            <p className="text-xs text-slate-500">
              No examinations have been created under this course assignment yet.
            </p>
          </CardContent>
        </Card>
      ) : mode === "student" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {studentExamSummaries.map(({ exam, rosterItem }) => {
            const hasAttempt = Boolean(rosterItem?.attemptId);
            return (
              <div
                key={exam.id}
                onClick={() => {
                  if (rosterItem?.attemptId) {
                    handleOpenAttemptReview(rosterItem.attemptId, exam);
                  } else {
                    toast.info("This student has not attempted this examination yet.");
                  }
                }}
                className={`bg-white rounded-2xl border p-5 shadow-2xs transition-all space-y-3 ${
                  hasAttempt
                    ? "border-slate-200 hover:border-blue-400 hover:shadow-md cursor-pointer"
                    : "border-slate-200/80 opacity-80 bg-slate-50/40"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{exam.title}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {exam.questionCount} questions · {exam.durationMinutes} min · Max{" "}
                      {Number(exam.totalMarks).toFixed(2)} marks
                    </p>
                  </div>
                  <Badge
                    className={`text-[11px] border ${
                      hasAttempt
                        ? "bg-blue-50 text-blue-700 border-blue-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    {rosterItem?.attemptStatus || "Not Attempted"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-4">
                    <span>
                      Score:{" "}
                      <strong className="font-mono text-slate-900">
                        {rosterItem?.earnedMarks !== null && rosterItem?.earnedMarks !== undefined
                          ? `${Number(rosterItem.earnedMarks).toFixed(2)} / ${Number(
                              exam.totalMarks
                            ).toFixed(2)}`
                          : hasAttempt
                            ? "Pending Grading"
                            : "—"}
                      </strong>
                    </span>
                    {rosterItem?.publicationStatus && (
                      <Badge
                        className={`text-[10px] border ${
                          isResultPublished(rosterItem.publicationStatus)
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        {rosterItem.publicationStatus}
                      </Badge>
                    )}
                  </div>

                  {hasAttempt ? (
                    <span className="inline-flex items-center gap-1 text-blue-600 font-semibold">
                      View Q&amp;A
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <span className="text-slate-400">No attempt recorded</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {exams.map((exam) => (
            <button
              key={exam.id}
              type="button"
              onClick={() => handleSelectExamForRoster(exam)}
              className="text-left bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:border-blue-400 hover:shadow-md transition-all space-y-3 cursor-pointer group"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm line-clamp-1">
                      {exam.title}
                    </h4>
                    <span className="text-[11px] text-slate-500">
                      {exam.questionCount} questions · {exam.durationMinutes} min
                    </span>
                  </div>
                </div>
                <Badge className={`text-[10px] border shrink-0 ${getExamStatusBadgeClass(exam.status)}`}>
                  {exam.status}
                </Badge>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                <span className="font-mono font-semibold text-slate-700">
                  Total Marks: {Number(exam.totalMarks).toFixed(2)}
                </span>
                <span className="inline-flex items-center gap-1 text-blue-600 font-semibold group-hover:translate-x-0.5 transition-transform">
                  View Students
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
