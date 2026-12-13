"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { CourseExamExplorer } from "@/components/admin/CourseExamExplorer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { examApi } from "@/lib/api/exam";
import { academicApi } from "@/lib/api/academic";
import { Examination } from "@/types/exam";
import {
  AcademicYear,
  CourseOffering,
  Department,
  Instructor,
  Program,
  Semester,
} from "@/types/academic";
import {
  Award,
  BookOpen,
  Building2,
  ChevronRight,
  FileSpreadsheet,
  GraduationCap,
  Search,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

export default function AdminResultsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [offerings, setOfferings] = useState<CourseOffering[]>([]);
  const [exams, setExams] = useState<Examination[]>([]);
  const [loading, setLoading] = useState(true);

  const [programFilter, setProgramFilter] = useState<string>("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("");
  const [academicYearFilter, setAcademicYearFilter] = useState<string>("");
  const [semesterFilter, setSemesterFilter] = useState<string>("");
  const [instructorFilter, setInstructorFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedOffering, setSelectedOffering] = useState<CourseOffering | null>(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      academicApi.getPrograms().catch(() => null),
      academicApi.getDepartments().catch(() => null),
      academicApi.getAcademicYears().catch(() => null),
      academicApi.getAllSemesters().catch(() => null),
      academicApi.getAllInstructors().catch(() => null),
      academicApi.getCourseOfferings().catch(() => null),
      examApi.getExaminations({ size: 200 }).catch(() => null),
    ])
      .then(([pRes, dRes, yRes, sRes, iRes, oRes, exRes]) => {
        if (pRes?.data) setPrograms(pRes.data);
        if (dRes?.data) setDepartments(dRes.data);
        if (yRes?.data) setAcademicYears(yRes.data);
        if (sRes?.data) setSemesters(sRes.data);
        if (iRes?.data) setInstructors(iRes.data);
        if (oRes?.data) setOfferings(oRes.data);
        if (exRes?.data?.content) setExams(exRes.data.content);
      })
      .catch(() => {
        toast.error("Failed to load institutional courses and examination metadata.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const examCountByOffering = useMemo(() => {
    const map = new Map<number, number>();
    exams.forEach((ex) => {
      map.set(ex.courseOfferingId, (map.get(ex.courseOfferingId) || 0) + 1);
    });
    return map;
  }, [exams]);

  const filteredDepartments = useMemo(() => {
    if (!programFilter) return departments;
    return departments.filter((d) => d.programId === Number(programFilter));
  }, [departments, programFilter]);

  const filteredSemesters = useMemo(() => {
    if (!academicYearFilter) return semesters;
    return semesters.filter((s) => s.academicYearId === Number(academicYearFilter));
  }, [semesters, academicYearFilter]);

  const filteredOfferings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return offerings.filter((co) => {
      if (programFilter && co.programId !== Number(programFilter)) return false;
      if (departmentFilter && co.departmentId !== Number(departmentFilter)) return false;
      if (academicYearFilter && co.academicYearId !== Number(academicYearFilter)) return false;
      if (semesterFilter && co.semesterId !== Number(semesterFilter)) return false;
      if (instructorFilter && co.instructorId !== Number(instructorFilter)) return false;
      if (
        q &&
        !co.courseCode.toLowerCase().includes(q) &&
        !co.courseName.toLowerCase().includes(q) &&
        !co.instructorName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    offerings,
    programFilter,
    departmentFilter,
    academicYearFilter,
    semesterFilter,
    instructorFilter,
    searchQuery,
  ]);

  const hasFilters = Boolean(
    programFilter ||
      departmentFilter ||
      academicYearFilter ||
      semesterFilter ||
      instructorFilter ||
      searchQuery
  );

  return (
    <ProtectedRoute allowedRoles={["ROLE_ADMIN"]}>
      <DashboardShell>
        <div className="space-y-6 max-w-7xl mx-auto pb-12">
          {/* Header */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-3">
                <Award className="h-7 w-7 text-blue-600" />
                Institutional Results &amp; Interactive Review
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Select a course assignment to explore examinations, participating student rosters, and question-level answers.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                {offerings.length} Course Assignments
              </span>
              <span className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                {exams.length} Examinations
              </span>
            </div>
          </div>

          {selectedOffering ? (
            <CourseExamExplorer
              mode="course-roster"
              courseOfferingId={selectedOffering.id}
              courseCode={selectedOffering.courseCode}
              courseName={selectedOffering.courseName}
              section={selectedOffering.section}
              semesterName={`${
                selectedOffering.academicYearName ? selectedOffering.academicYearName + " · " : ""
              }${selectedOffering.semesterName}`}
              instructorName={selectedOffering.instructorName}
              onBackToCourses={() => setSelectedOffering(null)}
              backToCoursesLabel="Back to All Course Assignments"
            />
          ) : (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Filter Bar */}
              <Card className="border-slate-200 bg-white shadow-xs">
                <CardContent className="pt-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                    <div className="lg:col-span-2 relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <Input
                        placeholder="Search course code, name, or instructor..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-8 h-9 text-xs bg-white border-slate-200"
                      />
                    </div>

                    <select
                      value={programFilter}
                      onChange={(e) => {
                        setProgramFilter(e.target.value);
                        setDepartmentFilter("");
                      }}
                      aria-label="Filter by Degree Program"
                      className="h-9 text-xs rounded-lg border border-slate-200 bg-white px-2.5 text-slate-800"
                    >
                      <option value="">All Programs</option>
                      {programs.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code} — {p.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={departmentFilter}
                      onChange={(e) => setDepartmentFilter(e.target.value)}
                      aria-label="Filter by Department"
                      className="h-9 text-xs rounded-lg border border-slate-200 bg-white px-2.5 text-slate-800"
                    >
                      <option value="">All Departments</option>
                      {filteredDepartments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.code} — {d.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={academicYearFilter}
                      onChange={(e) => {
                        setAcademicYearFilter(e.target.value);
                        setSemesterFilter("");
                      }}
                      aria-label="Filter by Academic Year"
                      className="h-9 text-xs rounded-lg border border-slate-200 bg-white px-2.5 text-slate-800"
                    >
                      <option value="">All Academic Years</option>
                      {academicYears.map((ay) => (
                        <option key={ay.id} value={ay.id}>
                          {ay.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={semesterFilter}
                      onChange={(e) => setSemesterFilter(e.target.value)}
                      aria-label="Filter by Semester"
                      className="h-9 text-xs rounded-lg border border-slate-200 bg-white px-2.5 text-slate-800"
                    >
                      <option value="">All Semesters</option>
                      {filteredSemesters.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.academicYearName})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-500 font-medium">Instructor:</span>
                      <select
                        value={instructorFilter}
                        onChange={(e) => setInstructorFilter(e.target.value)}
                        aria-label="Filter by Instructor"
                        className="h-8 text-xs rounded-lg border border-slate-200 bg-white px-2.5 text-slate-800"
                      >
                        <option value="">All Instructors</option>
                        {instructors.map((ins) => (
                          <option key={ins.id} value={ins.id}>
                            {ins.userFullName} ({ins.employeeId})
                          </option>
                        ))}
                      </select>
                    </div>

                    {hasFilters && (
                      <button
                        type="button"
                        onClick={() => {
                          setProgramFilter("");
                          setDepartmentFilter("");
                          setAcademicYearFilter("");
                          setSemesterFilter("");
                          setInstructorFilter("");
                          setSearchQuery("");
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-800 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Reset Filters
                      </button>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Clickable Course Assignments Grid */}
              {loading ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center space-y-3">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto" />
                  <p className="text-xs text-slate-500">Loading course assignments and examination results...</p>
                </div>
              ) : filteredOfferings.length === 0 ? (
                <Card className="border-dashed border-2 border-slate-200 py-16 text-center bg-white rounded-2xl">
                  <CardContent className="space-y-2">
                    <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
                    <h3 className="text-sm font-bold text-slate-800">No Matching Course Assignments</h3>
                    <p className="text-xs text-slate-500">
                      Adjust your filters above to locate a course assignment.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredOfferings.map((co) => {
                    const examCount = examCountByOffering.get(co.id) || 0;
                    return (
                      <button
                        key={co.id}
                        type="button"
                        onClick={() => setSelectedOffering(co)}
                        className="text-left bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:border-blue-400 hover:shadow-md transition-all space-y-3 cursor-pointer group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                              {co.courseCode}
                            </span>
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                              Sec {co.section}
                            </span>
                            {co.studentYearLevel && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700">
                                Year {co.studentYearLevel}
                              </span>
                            )}
                          </div>
                          <Badge
                            className={`text-[10px] border shrink-0 ${
                              examCount > 0
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                          >
                            <FileSpreadsheet className="w-3 h-3 mr-1" />
                            {examCount} Exam{examCount === 1 ? "" : "s"}
                          </Badge>
                        </div>

                        <div>
                          <h3 className="font-bold text-slate-900 text-sm line-clamp-2">
                            {co.courseName}
                          </h3>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-1">
                            {co.programCode && (
                              <span className="inline-flex items-center gap-1">
                                <GraduationCap className="w-3 h-3 text-blue-600" />
                                {co.programCode}
                              </span>
                            )}
                            {co.departmentName && (
                              <span className="inline-flex items-center gap-1">
                                <Building2 className="w-3 h-3 text-slate-400" />
                                {co.departmentName}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            {co.academicYearName ? `${co.academicYearName} · ` : ""}
                            {co.semesterName} · Instructor: {co.instructorName}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                          <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                            <Users className="w-3.5 h-3.5 text-slate-400" />
                            {co.enrolledStudentsCount} enrolled
                          </span>
                          <span className="inline-flex items-center gap-1 text-blue-600 font-semibold group-hover:translate-x-0.5 transition-transform">
                            Explore Results
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </DashboardShell>
    </ProtectedRoute>
  );
}
