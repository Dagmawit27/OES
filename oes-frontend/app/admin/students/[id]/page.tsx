"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CourseExamExplorer } from "@/components/admin/CourseExamExplorer";
import { academicApi } from "@/lib/api/academic";
import { Enrollment, Student } from "@/types/academic";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Calendar,
  ChevronRight,
  GraduationCap,
  Layers,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

export default function AdminStudentDetailPage() {
  const params = useParams();
  const studentId = params?.id ? Number(params.id) : null;

  const [student, setStudent] = useState<Student | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEnrollment, setSelectedEnrollment] = useState<Enrollment | null>(null);

  const loadStudentDetails = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    try {
      const [stuRes, enrRes] = await Promise.all([
        academicApi.getStudentById(studentId),
        academicApi.getEnrollments(undefined, { studentId }),
      ]);
      if (stuRes.success && stuRes.data) {
        setStudent(stuRes.data);
      }
      if (enrRes.success && enrRes.data) {
        setEnrollments(enrRes.data);
      }
    } catch {
      toast.error("Failed to load student academic profile and enrollments.");
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    loadStudentDetails();
  }, [loadStudentDetails]);

  return (
    <DashboardShell allowedRoles={["ROLE_ADMIN", "ROLE_EXAM_OFFICER"]}>
      <div className="space-y-6 max-w-6xl mx-auto pb-12">
        {/* Top Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/admin/students">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5 bg-white border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700 text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Students
            </Button>
          </Link>

          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Link href="/admin/students" className="hover:text-blue-600">
              Students
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <button
              type="button"
              onClick={() => setSelectedEnrollment(null)}
              className={`cursor-pointer ${
                selectedEnrollment ? "hover:text-blue-600" : "text-blue-700 font-semibold"
              }`}
            >
              {student?.userFullName || `Student #${studentId}`}
            </button>
            {selectedEnrollment && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-blue-700 font-semibold">
                  {selectedEnrollment.courseCode}
                </span>
              </>
            )}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center space-y-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto" />
            <p className="text-xs text-slate-500">Loading student academic profile...</p>
          </div>
        ) : !student ? (
          <Card className="border-dashed border-2 border-slate-200 py-16 text-center bg-white rounded-2xl">
            <CardContent className="space-y-2">
              <h3 className="text-base font-bold text-slate-900">Student Record Not Found</h3>
              <p className="text-xs text-slate-500">
                Could not find the requested student profile.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Student Academic Header */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0">
                    {student.userFullName
                      .split(" ")
                      .map((n) => n.charAt(0))
                      .slice(0, 2)
                      .join("")}
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                        {student.registrationNumber}
                      </span>
                      <Badge variant={student.isActive !== false ? "success" : "secondary"}>
                        {student.isActive !== false ? "Active Student" : "Inactive"}
                      </Badge>
                    </div>
                    <h1 className="text-xl font-bold text-slate-900 mt-1">
                      {student.userFullName}
                    </h1>
                  </div>
                </div>

                <div className="px-4 py-2.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs">
                  <span className="text-blue-700 font-semibold">
                    {enrollments.length} Enrolled Course{enrollments.length === 1 ? "" : "s"}
                  </span>
                </div>
              </div>

              {/* Academic Placement Summary Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-4 border-t border-slate-100 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold text-[11px] uppercase">
                    <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                    Program
                  </div>
                  <div className="font-bold text-slate-900 mt-1">
                    {student.programCode ? `${student.programCode} · ` : ""}
                    {student.programName || "—"}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold text-[11px] uppercase">
                    <Building2 className="w-3.5 h-3.5 text-blue-600" />
                    Department
                  </div>
                  <div className="font-bold text-slate-900 mt-1">
                    {student.departmentName || "—"}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold text-[11px] uppercase">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    Academic Year
                  </div>
                  <div className="font-bold text-slate-900 mt-1">
                    {student.academicYearName || "—"}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold text-[11px] uppercase">
                    <Layers className="w-3.5 h-3.5 text-blue-600" />
                    Year Level
                  </div>
                  <div className="font-bold text-slate-900 mt-1">Year {student.yearOfStudy}</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold text-[11px] uppercase">
                    <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                    Section
                  </div>
                  <div className="font-bold text-blue-700 mt-1">Section {student.section || "A"}</div>
                </div>
              </div>
            </div>

            {/* Drill-down Content: Enrolled Courses -> Course Exams Taken -> Answer Review */}
            {selectedEnrollment ? (
              <CourseExamExplorer
                mode="student"
                courseOfferingId={selectedEnrollment.courseOfferingId}
                courseCode={selectedEnrollment.courseCode}
                courseName={selectedEnrollment.courseName}
                section={selectedEnrollment.section}
                semesterName={selectedEnrollment.semesterName}
                instructorName={selectedEnrollment.instructorName}
                studentId={student.id}
                studentName={student.userFullName}
                studentRegNo={student.registrationNumber}
                onBackToCourses={() => setSelectedEnrollment(null)}
                backToCoursesLabel="Back to Enrolled Courses"
              />
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-blue-600" />
                      Enrolled Courses
                    </h2>
                    <p className="text-xs text-slate-500">
                      Select an enrolled course to view examinations taken by {student.userFullName} and inspect answer sheets.
                    </p>
                  </div>
                </div>

                {enrollments.length === 0 ? (
                  <Card className="border-dashed border-2 border-slate-200 py-14 text-center bg-white rounded-2xl">
                    <CardContent className="space-y-2">
                      <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
                      <h3 className="text-sm font-bold text-slate-800">No Enrolled Courses Yet</h3>
                      <p className="text-xs text-slate-500">
                        This student has not been enrolled into any course assignments yet.
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {enrollments.map((enr) => (
                      <button
                        key={enr.id}
                        type="button"
                        onClick={() => setSelectedEnrollment(enr)}
                        className="text-left bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:border-blue-400 hover:shadow-md transition-all space-y-3 cursor-pointer group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                            {enr.courseCode}
                          </span>
                          <Badge
                            variant={enr.status === "ACTIVE" ? "success" : "secondary"}
                            className="text-[10px]"
                          >
                            {enr.status}
                          </Badge>
                        </div>

                        <div>
                          <h3 className="font-bold text-slate-900 text-sm line-clamp-2">
                            {enr.courseName}
                          </h3>
                          <p className="text-xs text-slate-500 mt-1">
                            {enr.semesterName} · Section {enr.section}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Instructor: {enr.instructorName}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                          <span className="text-slate-500">
                            Enrolled: {enr.enrolledDate || "—"}
                          </span>
                          <span className="inline-flex items-center gap-1 text-blue-600 font-semibold group-hover:translate-x-0.5 transition-transform">
                            View Exams
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </DashboardShell>
  );
}
