"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth/AuthContext";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  Building2,
  BookOpen,
  Layers,
  ArrowRight,
  UserPlus,
  FileSpreadsheet,
  GraduationCap,
  Briefcase,
  UserCheck,
  LayoutDashboard,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { apiClient } from "@/lib/api/client";
import { academicApi } from "@/lib/api/academic";
import { User, ApiResponse } from "@/types/auth";
import { CourseOffering } from "@/types/academic";

const roleChartConfig = {
  count: { label: "Accounts", color: "#2563eb" },
} satisfies ChartConfig;

const deptChartConfig = {
  courses: { label: "Courses", color: "#0284c7" },
} satisfies ChartConfig;

const programChartConfig = {
  students: { label: "Students", color: "#0d9488" },
} satisfies ChartConfig;

const offeringChartConfig = {
  enrolled: { label: "Enrolled", color: "#2563eb" },
} satisfies ChartConfig;

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);

  const [usersCount, setUsersCount] = useState(0);
  const [studentsCount, setStudentsCount] = useState(0);
  const [instructorsCount, setInstructorsCount] = useState(0);
  const [deptsCount, setDeptsCount] = useState(0);
  const [coursesCount, setCoursesCount] = useState(0);
  const [programsCount, setProgramsCount] = useState(0);
  const [enrollmentsCount, setEnrollmentsCount] = useState(0);

  const [roleChartData, setRoleChartData] = useState<{ role: string; count: number }[]>([]);
  const [departmentData, setDepartmentData] = useState<{ dept: string; courses: number }[]>([]);
  const [programData, setProgramData] = useState<{ prog: string; students: number }[]>([]);
  const [offeringChartData, setOfferingChartData] = useState<{ code: string; enrolled: number }[]>([]);
  const [recentOfferings, setRecentOfferings] = useState<CourseOffering[]>([]);

  useEffect(() => {
    async function fetchLiveMetrics() {
      setLoading(true);
      try {
        const [usersRes, deptsRes, coursesRes, progsRes, studentsRes, enrollRes, offRes, insRes] =
          await Promise.all([
            apiClient.get<ApiResponse<{ totalElements: number; content: User[] }>>("/users", {
              params: { size: 500 },
            }),
            academicApi.getDepartments(),
            academicApi.getCourses(),
            academicApi.getPrograms(),
            academicApi.getAllStudents(),
            academicApi.getEnrollments(),
            academicApi.getCourseOfferings(),
            academicApi.getAllInstructors(),
          ]);

        if (usersRes.data.success && usersRes.data.data) {
          const content = usersRes.data.data.content || [];
          const totalUsers = usersRes.data.data.totalElements || content.length;
          setUsersCount(totalUsers);

          const adminC = content.filter((u) => u.roles.includes("ROLE_ADMIN")).length;
          const officerC = content.filter((u) => u.roles.includes("ROLE_EXAM_OFFICER")).length;
          const insC = content.filter((u) => u.roles.includes("ROLE_INSTRUCTOR")).length;
          const stuC = content.filter((u) => u.roles.includes("ROLE_STUDENT")).length;

          setRoleChartData([
            { role: "Admin", count: adminC },
            { role: "Officer", count: officerC },
            { role: "Faculty", count: insC },
            { role: "Student", count: stuC },
          ]);
        }

        if (insRes.success && insRes.data) {
          setInstructorsCount(insRes.data.length);
        }

        if (deptsRes.success && coursesRes.success) {
          const depts = deptsRes.data || [];
          const courses = coursesRes.data || [];
          setDeptsCount(depts.length);
          setCoursesCount(courses.length);

          const deptMap: Record<string, number> = {};
          depts.forEach((d) => {
            deptMap[d.code] = 0;
          });
          courses.forEach((c) => {
            const key = depts.find((d) => d.id === c.departmentId)?.code || c.departmentName || "DEPT";
            deptMap[key] = (deptMap[key] || 0) + 1;
          });

          setDepartmentData(
            Object.entries(deptMap)
              .slice(0, 6)
              .map(([dept, count]) => ({ dept, courses: count }))
          );
        }

        if (progsRes.success && studentsRes.success) {
          const progs = progsRes.data || [];
          const students = studentsRes.data || [];
          setProgramsCount(progs.length);
          setStudentsCount(students.length);

          const progMap: Record<string, number> = {};
          progs.forEach((p) => {
            progMap[p.code] = 0;
          });
          students.forEach((s) => {
            const key = s.programCode || "Other";
            progMap[key] = (progMap[key] || 0) + 1;
          });

          setProgramData(
            Object.entries(progMap)
              .slice(0, 6)
              .map(([prog, count]) => ({ prog, students: count }))
          );
        }

        if (enrollRes.success && enrollRes.data) {
          setEnrollmentsCount(enrollRes.data.filter((e) => e.status === "ACTIVE").length);
        }

        if (offRes.success && offRes.data) {
          const list = offRes.data;
          setRecentOfferings(list.slice(0, 5));
          setOfferingChartData(
            list.slice(0, 6).map((o) => ({
              code: `${o.courseCode}-${o.section}`,
              enrolled: o.enrolledStudentsCount || 0,
            }))
          );
        }
      } catch (err) {
        console.error("Failed to load admin dashboard metrics:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchLiveMetrics();
  }, []);

  return (
    <DashboardShell allowedRoles={["ROLE_ADMIN"]}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Institution Overview"
          title={`Welcome back, ${user?.firstName || "Administrator"}`}
          description="Monitor academic structure, student cohorts, faculty capacity, and active course assignments across the institution."
          icon={<LayoutDashboard className="w-4 h-4" />}
          actions={
            <>
              <Link href="/admin/students">
                <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                  <UserPlus className="w-3.5 h-3.5 text-blue-600" />
                  Register Student
                </Button>
              </Link>
              <Link href="/admin/academic">
                <Button size="sm" className="gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white">
                  <GraduationCap className="w-3.5 h-3.5" />
                  Academic Hub
                </Button>
              </Link>
            </>
          }
        />

        {/* KPI Cards Grid with Live DB Analytics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="oes-card-surface oes-card-surface-hover py-4">
            <CardHeader className="flex flex-row items-start justify-between pb-1 space-y-0">
              <div>
                <CardTitle className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  User Accounts
                </CardTitle>
                <div className="text-2xl font-bold text-slate-900 mt-1 tabular">
                  {loading ? <div className="h-7 w-20 rounded oes-skeleton" /> : usersCount}
                </div>
                <p className="text-xs text-slate-500 mt-0.5 tabular">
                  {instructorsCount} faculty · {studentsCount} central students
                </p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent className="pt-2 pb-1 px-3">
              <ChartContainer config={roleChartConfig} className="h-[88px] w-full aspect-auto">
                <BarChart accessibilityLayer data={roleChartData} margin={{ left: 4, right: 4, top: 6, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="role" tickLine={false} axisLine={false} tickMargin={4} fontSize={10} />
                  <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                  <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card className="oes-card-surface oes-card-surface-hover py-4">
            <CardHeader className="flex flex-row items-start justify-between pb-1 space-y-0">
              <div>
                <CardTitle className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Departments &amp; Courses
                </CardTitle>
                <div className="text-2xl font-bold text-slate-900 mt-1 tabular">
                  {loading ? <div className="h-7 w-20 rounded oes-skeleton" /> : deptsCount}
                </div>
                <p className="text-xs text-slate-500 mt-0.5 tabular">
                  {coursesCount} reusable catalog courses
                </p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent className="pt-2 pb-1 px-3">
              <ChartContainer config={deptChartConfig} className="h-[88px] w-full aspect-auto">
                <BarChart accessibilityLayer data={departmentData} margin={{ left: 4, right: 4, top: 6, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="dept" tickLine={false} axisLine={false} tickMargin={4} fontSize={10} />
                  <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                  <Bar dataKey="courses" fill="#0284c7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card className="oes-card-surface oes-card-surface-hover py-4">
            <CardHeader className="flex flex-row items-start justify-between pb-1 space-y-0">
              <div>
                <CardTitle className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Degree Programs
                </CardTitle>
                <div className="text-2xl font-bold text-slate-900 mt-1 tabular">
                  {loading ? <div className="h-7 w-20 rounded oes-skeleton" /> : programsCount}
                </div>
                <p className="text-xs text-slate-500 mt-0.5 tabular">
                  {studentsCount} registered cohort students
                </p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent className="pt-2 pb-1 px-3">
              <ChartContainer config={programChartConfig} className="h-[88px] w-full aspect-auto">
                <BarChart accessibilityLayer data={programData} margin={{ left: 4, right: 4, top: 6, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="prog" tickLine={false} axisLine={false} tickMargin={4} fontSize={10} />
                  <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                  <Bar dataKey="students" fill="#0d9488" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card className="oes-card-surface oes-card-surface-hover py-4">
            <CardHeader className="flex flex-row items-start justify-between pb-1 space-y-0">
              <div>
                <CardTitle className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Active Enrollments
                </CardTitle>
                <div className="text-2xl font-bold text-slate-900 mt-1 tabular">
                  {loading ? <div className="h-7 w-20 rounded oes-skeleton" /> : enrollmentsCount}
                </div>
                <p className="text-xs text-slate-500 mt-0.5 tabular">
                  Across {recentOfferings.length > 0 ? `${offeringChartData.length}+` : 0} course assignments
                </p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent className="pt-2 pb-1 px-3">
              <ChartContainer config={offeringChartConfig} className="h-[88px] w-full aspect-auto">
                <BarChart accessibilityLayer data={offeringChartData} margin={{ left: 4, right: 4, top: 6, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="code" tickLine={false} axisLine={false} tickMargin={4} fontSize={9} />
                  <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                  <Bar dataKey="enrolled" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>

        {/* Attio-style Course Assignments Snapshot + Quick Navigation */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-8 oes-card-surface py-0 overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <CardTitle className="text-sm font-semibold text-slate-900">
                  Active Course Assignments
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Current teaching deliveries linked to instructors and student cohorts
                </CardDescription>
              </div>
              <Link
                href="/admin/enrollments"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
              >
                Manage Enrollment <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Course</th>
                      <th className="py-3 px-4">Program / Cohort</th>
                      <th className="py-3 px-4">Instructor</th>
                      <th className="py-3 px-4 text-right">Enrolled</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400">
                          Loading course assignments...
                        </td>
                      </tr>
                    ) : recentOfferings.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-500">
                          No course assignments created yet.
                        </td>
                      </tr>
                    ) : (
                      recentOfferings.map((co) => (
                        <tr key={co.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">
                              <span className="font-mono text-blue-700 mr-1.5">{co.courseCode}</span>
                              {co.courseName}
                            </div>
                            <div className="text-[11px] text-slate-500">{co.semesterName}</div>
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            <div>{co.programCode || co.programName || "—"}</div>
                            <div className="text-[11px] text-slate-400">
                              Year {co.studentYearLevel || 1} · Sec {co.section}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-800">{co.instructorName}</td>
                          <td className="py-3 px-4 text-right tabular">
                            <Badge variant="outline" className="font-mono">
                              {co.enrolledStudentsCount || 0} / {co.maxStudents}
                            </Badge>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <div className="lg:col-span-4 space-y-3">
            <Link href="/admin/students" className="block">
              <Card className="oes-card-surface oes-card-surface-hover py-4">
                <CardContent className="flex items-center justify-between px-5">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">Student Records</div>
                      <div className="text-xs text-slate-500">Central placement &amp; CSV import</div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </CardContent>
              </Card>
            </Link>

            <Link href="/admin/instructors" className="block">
              <Card className="oes-card-surface oes-card-surface-hover py-4">
                <CardContent className="flex items-center justify-between px-5">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">Instructor Profiles</div>
                      <div className="text-xs text-slate-500">Departments &amp; specializations</div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </CardContent>
              </Card>
            </Link>

            <Link href="/admin/courses" className="block">
              <Card className="oes-card-surface oes-card-surface-hover py-4">
                <CardContent className="flex items-center justify-between px-5">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">Course Catalog</div>
                      <div className="text-xs text-slate-500">Reusable department subjects</div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </CardContent>
              </Card>
            </Link>

            <Link href="/admin/results" className="block">
              <Card className="oes-card-surface oes-card-surface-hover py-4">
                <CardContent className="flex items-center justify-between px-5">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <FileSpreadsheet className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">Institutional Results</div>
                      <div className="text-xs text-slate-500">Filtered reporting &amp; audit exports</div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
