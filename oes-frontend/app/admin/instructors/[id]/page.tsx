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
import { CourseOffering, Instructor } from "@/types/academic";
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  Building2,
  ChevronRight,
  GraduationCap,
  Users,
} from "lucide-react";
import { toast } from "sonner";

export default function AdminInstructorDetailPage() {
  const params = useParams();
  const instructorId = params?.id ? Number(params.id) : null;

  const [instructor, setInstructor] = useState<Instructor | null>(null);
  const [offerings, setOfferings] = useState<CourseOffering[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOffering, setSelectedOffering] = useState<CourseOffering | null>(null);

  const loadInstructorDetails = useCallback(async () => {
    if (!instructorId) return;
    setLoading(true);
    try {
      const [insRes, offRes] = await Promise.all([
        academicApi.getInstructorById(instructorId),
        academicApi.getCourseOfferings(undefined, undefined, undefined, instructorId),
      ]);
      if (insRes.success && insRes.data) {
        setInstructor(insRes.data);
      }
      if (offRes.success && offRes.data) {
        setOfferings(offRes.data);
      }
    } catch {
      toast.error("Failed to load instructor profile and assigned courses.");
    } finally {
      setLoading(false);
    }
  }, [instructorId]);

  useEffect(() => {
    loadInstructorDetails();
  }, [loadInstructorDetails]);

  return (
    <DashboardShell allowedRoles={["ROLE_ADMIN", "ROLE_EXAM_OFFICER"]}>
      <div className="space-y-6 max-w-6xl mx-auto pb-12">
        {/* Top Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/admin/instructors">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5 bg-white border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700 text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Instructors
            </Button>
          </Link>

          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Link href="/admin/instructors" className="hover:text-blue-600">
              Instructors
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <button
              type="button"
              onClick={() => setSelectedOffering(null)}
              className={`cursor-pointer ${
                selectedOffering ? "hover:text-blue-600" : "text-blue-700 font-semibold"
              }`}
            >
              {instructor?.userFullName || `Instructor #${instructorId}`}
            </button>
            {selectedOffering && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-blue-700 font-semibold">
                  {selectedOffering.courseCode} · Sec {selectedOffering.section}
                </span>
              </>
            )}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center space-y-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto" />
            <p className="text-xs text-slate-500">Loading instructor profile and assigned courses...</p>
          </div>
        ) : !instructor ? (
          <Card className="border-dashed border-2 border-slate-200 py-16 text-center bg-white rounded-2xl">
            <CardContent className="space-y-2">
              <h3 className="text-base font-bold text-slate-900">Instructor Profile Not Found</h3>
              <p className="text-xs text-slate-500">
                Could not find the requested instructor record.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Instructor Header Card */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0">
                    {instructor.userFullName
                      .split(" ")
                      .map((n) => n.charAt(0))
                      .slice(0, 2)
                      .join("")}
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                        {instructor.employeeId}
                      </span>
                      <Badge variant={instructor.isActive !== false ? "success" : "secondary"}>
                        {instructor.isActive !== false ? "Active Faculty" : "Inactive"}
                      </Badge>
                    </div>
                    <h1 className="text-xl font-bold text-slate-900 mt-1">
                      {instructor.userFullName}
                    </h1>
                  </div>
                </div>

                <div className="px-4 py-2.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs">
                  <span className="text-blue-700 font-semibold">
                    {offerings.length} Assigned Course{offerings.length === 1 ? "" : "s"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold text-[11px] uppercase">
                    <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                    Degree Program
                  </div>
                  <div className="font-bold text-slate-900 mt-1">
                    {instructor.programCode ? `${instructor.programCode} · ` : ""}
                    {instructor.programName || "—"}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold text-[11px] uppercase">
                    <Building2 className="w-3.5 h-3.5 text-blue-600" />
                    Department
                  </div>
                  <div className="font-bold text-slate-900 mt-1">
                    {instructor.departmentName || "—"}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold text-[11px] uppercase">
                    <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                    Specialization
                  </div>
                  <div className="font-bold text-slate-900 mt-1">
                    {instructor.specialization || "General Faculty"}
                  </div>
                </div>
              </div>
            </div>

            {/* Drill-down Content: Assigned Courses -> Shared CourseExamExplorer (Exams -> Students -> Q&A Review) */}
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
                instructorName={instructor.userFullName}
                onBackToCourses={() => setSelectedOffering(null)}
                backToCoursesLabel="Back to Assigned Courses"
              />
            ) : (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                    Current Assigned Courses
                  </h2>
                  <p className="text-xs text-slate-500">
                    Click an assigned course to inspect all examinations under it and view every student who participated.
                  </p>
                </div>

                {offerings.length === 0 ? (
                  <Card className="border-dashed border-2 border-slate-200 py-14 text-center bg-white rounded-2xl">
                    <CardContent className="space-y-2">
                      <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
                      <h3 className="text-sm font-bold text-slate-800">No Assigned Courses</h3>
                      <p className="text-xs text-slate-500">
                        This instructor currently has no assigned course assignments.
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {offerings.map((off) => (
                      <button
                        key={off.id}
                        type="button"
                        onClick={() => setSelectedOffering(off)}
                        className="text-left bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:border-blue-400 hover:shadow-md transition-all space-y-3 cursor-pointer group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                              {off.courseCode}
                            </span>
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                              Sec {off.section}
                            </span>
                          </div>
                          <Badge
                            variant={off.isActive ? "success" : "secondary"}
                            className="text-[10px]"
                          >
                            {off.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>

                        <div>
                          <h3 className="font-bold text-slate-900 text-sm line-clamp-2">
                            {off.courseName}
                          </h3>
                          <p className="text-xs text-slate-500 mt-1">
                            {off.academicYearName ? `${off.academicYearName} · ` : ""}
                            {off.semesterName}
                            {off.studentYearLevel ? ` · Year ${off.studentYearLevel}` : ""}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                          <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                            <Users className="w-3.5 h-3.5 text-slate-400" />
                            {off.enrolledStudentsCount} enrolled
                          </span>
                          <span className="inline-flex items-center gap-1 text-blue-600 font-semibold group-hover:translate-x-0.5 transition-transform">
                            Open Course Exams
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
