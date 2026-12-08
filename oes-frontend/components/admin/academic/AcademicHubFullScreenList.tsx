"use client";

import React from "react";
import {
  CourseOffering,
  Department,
  Enrollment,
  Instructor,
  Program,
  Semester,
  Student,
} from "@/types/academic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  FullScreenToggleButton,
  ListPagination,
  paginateItems,
} from "./ListPagination";
import { StudentScopeBadges } from "./StudentScopeBadges";
import {
  BookOpen,
  Calendar,
  Edit2,
  Eye,
  GraduationCap,
  Layers,
  Plus,
  Power,
  Search,
  UploadCloud,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";

export type FullScreenListType =
  | "programs"
  | "semesters"
  | "courses"
  | "students"
  | "instructors";

interface AcademicHubFullScreenListProps {
  listType: FullScreenListType;
  onExit: () => void;
  formatDegreeType: (degreeType?: string) => string;
  renderTermBadge: (sem: Semester) => React.ReactNode;

  // Scope Context
  selectedProgram: Program | null;
  selectedSemester: Semester | null;
  selectedDepartment?: Department | null;
  selectedOffering: CourseOffering | null;

  // Data & Search
  programSearch: string;
  setProgramSearch: (val: string) => void;
  filteredPrograms: Program[];
  orderedSemesters: Semester[];
  courseCountBySemester: Map<number, number>;
  termOfferings: CourseOffering[];
  recordSearch: string;
  setRecordSearch: (val: string) => void;
  displayedEnrollments: Enrollment[];
  displayedProgramStudents: Student[];
  displayedInstructors: Instructor[];

  // Pagination state (5 items per page)
  programPage: number;
  setProgramPage: (p: number) => void;
  semesterPage: number;
  setSemesterPage: (p: number) => void;
  coursePage: number;
  setCoursePage: (p: number) => void;
  studentPage: number;
  setStudentPage: (p: number) => void;
  facultyPage: number;
  setFacultyPage: (p: number) => void;

  // Actions
  onSelectProgramFromFullScreen: (programId: number) => void;
  onOpenCreateProgram: () => void;
  onOpenEditProgram: (p: Program) => void;
  onToggleProgramStatus: (p: Program) => void;
  onSelectSemesterFromFullScreen: (semesterId: number) => void;
  onOpenYearSemesterModal: () => void;
  onSelectOfferingFromFullScreen: (offeringId: number) => void;
  onOpenAssignCourse: () => void;
  onViewOffering: (o: CourseOffering) => void;
  onEditOffering: (o: CourseOffering) => void;
  onToggleOfferingStatus: (o: CourseOffering) => void;
  onOpenEnrollStudent: () => void;
  onDropEnrollment: (enr: Enrollment) => void;
  onReactivateEnrollment: (enr: Enrollment) => void;
  onOpenBulkImport: () => void;
  onOpenAddInstructor: () => void;
}

export function AcademicHubFullScreenList({
  listType,
  onExit,
  formatDegreeType,
  renderTermBadge,
  selectedProgram,
  selectedSemester,
  selectedDepartment = null,
  selectedOffering,
  programSearch,
  setProgramSearch,
  filteredPrograms,
  orderedSemesters,
  courseCountBySemester,
  termOfferings,
  recordSearch,
  setRecordSearch,
  displayedEnrollments,
  displayedProgramStudents,
  displayedInstructors,
  programPage,
  setProgramPage,
  semesterPage,
  setSemesterPage,
  coursePage,
  setCoursePage,
  studentPage,
  setStudentPage,
  facultyPage,
  setFacultyPage,
  onSelectProgramFromFullScreen,
  onOpenCreateProgram,
  onOpenEditProgram,
  onToggleProgramStatus,
  onSelectSemesterFromFullScreen,
  onOpenYearSemesterModal,
  onSelectOfferingFromFullScreen,
  onOpenAssignCourse,
  onViewOffering,
  onEditOffering,
  onToggleOfferingStatus,
  onOpenEnrollStudent,
  onDropEnrollment,
  onReactivateEnrollment,
  onOpenBulkImport,
  onOpenAddInstructor,
}: AcademicHubFullScreenListProps) {
  const pagedPrograms = paginateItems(filteredPrograms, programPage);
  const pagedSemesters = paginateItems(orderedSemesters, semesterPage);
  const pagedOfferings = paginateItems(termOfferings, coursePage);
  const pagedEnrollments = paginateItems(displayedEnrollments, studentPage);
  const pagedProgramStudents = paginateItems(displayedProgramStudents, studentPage);
  const pagedInstructors = paginateItems(displayedInstructors, facultyPage);

  return (
    <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-5">
      {listType === "programs" && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Degree Programs (Full Screen)</h1>
                <p className="text-xs text-slate-500">
                  Manage college degree programs and select a program to open in Academic Hub
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <Input
                  value={programSearch}
                  onChange={(e) => setProgramSearch(e.target.value)}
                  placeholder="Search programs..."
                  className="pl-8 h-8 w-48 text-xs"
                />
              </div>
              <Button
                type="button"
                onClick={onOpenCreateProgram}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-8 font-semibold gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Program
              </Button>
              <FullScreenToggleButton isFullScreen={true} onToggle={onExit} />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
            <table className="w-full text-left text-xs border-collapse bg-white">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Program Name</th>
                  <th className="py-3 px-4">Degree Type</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedPrograms.items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No degree programs found.
                    </td>
                  </tr>
                ) : (
                  pagedPrograms.items.map((p) => (
                    <tr key={p.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-blue-700">{p.code}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{p.name}</td>
                      <td className="py-3 px-4 text-slate-600">{formatDegreeType(p.degreeType)}</td>
                      <td className="py-3 px-4 text-slate-700 font-medium">
                        {p.durationYears} {p.durationYears === 1 ? "Year" : "Years"}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={p.isActive ? "success" : "secondary"}>
                          {p.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => onSelectProgramFromFullScreen(p.id)}
                          className="h-7 px-2.5 text-xs border-blue-200 text-blue-700 hover:bg-blue-50"
                        >
                          Open in Hub
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          title="Edit program"
                          onClick={() => onOpenEditProgram(p)}
                          className="h-7 px-2 text-xs text-slate-600 hover:text-blue-700"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          title={p.isActive ? "Deactivate program" : "Activate program"}
                          onClick={() => onToggleProgramStatus(p)}
                          className={`h-7 px-2 text-xs ${
                            p.isActive
                              ? "text-slate-600 hover:text-red-700"
                              : "text-emerald-600 hover:text-emerald-800"
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <ListPagination
            currentPage={pagedPrograms.currentPage}
            totalPages={pagedPrograms.totalPages}
            totalItems={pagedPrograms.totalItems}
            startIndex={pagedPrograms.startIndex}
            endIndex={pagedPrograms.endIndex}
            onPageChange={setProgramPage}
          />
        </>
      )}

      {listType === "semesters" && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Academic Years &amp; Semesters (Full Screen)
                </h1>
                <p className="text-xs text-slate-500">
                  {selectedProgram
                    ? `Course counts scoped to ${selectedProgram.code} — ${selectedProgram.name}`
                    : "All Academic Years & Semesters"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={onOpenYearSemesterModal}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-8 font-semibold gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Year &amp; Semester
              </Button>
              <FullScreenToggleButton isFullScreen={true} onToggle={onExit} />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
            <table className="w-full text-left text-xs border-collapse bg-white">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider">
                <tr>
                  <th className="py-3 px-4">Academic Year</th>
                  <th className="py-3 px-4">Semester</th>
                  <th className="py-3 px-4">Term #</th>
                  <th className="py-3 px-4">Date Range</th>
                  <th className="py-3 px-4">Status (By Date)</th>
                  <th className="py-3 px-4">Courses</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedSemesters.items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      No Academic Years or Semesters registered yet.
                    </td>
                  </tr>
                ) : (
                  pagedSemesters.items.map((sem) => {
                    const count = courseCountBySemester.get(sem.id) || 0;
                    return (
                      <tr key={sem.id} className="hover:bg-blue-50/40 transition-colors">
                        <td className="py-3 px-4 font-semibold text-slate-800">
                          {sem.academicYearName || `Year #${sem.academicYearId}`}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">{sem.name}</td>
                        <td className="py-3 px-4 text-slate-600">Semester {sem.semesterNumber}</td>
                        <td className="py-3 px-4 font-mono text-slate-600">
                          {sem.startDate} &rarr; {sem.endDate}
                        </td>
                        <td className="py-3 px-4">{renderTermBadge(sem)}</td>
                        <td className="py-3 px-4 font-semibold text-slate-700">
                          {count} {count === 1 ? "Course" : "Courses"}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onSelectSemesterFromFullScreen(sem.id)}
                            className="h-7 px-2.5 text-xs border-blue-200 text-blue-700 hover:bg-blue-50"
                          >
                            Select Term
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
            currentPage={pagedSemesters.currentPage}
            totalPages={pagedSemesters.totalPages}
            totalItems={pagedSemesters.totalItems}
            startIndex={pagedSemesters.startIndex}
            endIndex={pagedSemesters.endIndex}
            onPageChange={setSemesterPage}
          />
        </>
      )}

      {listType === "courses" && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Course Assignments (Full Screen)
                </h1>
                <p className="text-xs text-slate-500">
                  {selectedProgram?.name}
                  {selectedSemester
                    ? ` → ${selectedSemester.academicYearName || ""} · ${selectedSemester.name}`
                    : ""}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={onOpenAssignCourse}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-8 font-semibold gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Assign Course
              </Button>
              <FullScreenToggleButton isFullScreen={true} onToggle={onExit} />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
            <table className="w-full text-left text-xs border-collapse bg-white">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider">
                <tr>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Year Level</th>
                  <th className="py-3 px-4">Section</th>
                  <th className="py-3 px-4">Assigned Instructor</th>
                  <th className="py-3 px-4">Enrolled</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedOfferings.items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      No course assignments found for the selected program and semester.
                    </td>
                  </tr>
                ) : (
                  pagedOfferings.items.map((o) => (
                    <tr key={o.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-blue-700 mr-1.5">
                          {o.courseCode}
                        </span>
                        <span className="font-semibold text-slate-900">{o.courseName}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {o.studentYearLevel ? `Year ${o.studentYearLevel}` : "All Years"}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800">
                        Section {o.section}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {o.instructorName} ({o.instructorEmployeeId})
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {o.enrolledStudentsCount || 0} / {o.maxStudents}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={o.isActive ? "success" : "secondary"}>
                          {o.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => onSelectOfferingFromFullScreen(o.id)}
                          className="h-7 px-2.5 text-xs border-blue-200 text-blue-700 hover:bg-blue-50"
                        >
                          View Roster
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => onViewOffering(o)}
                          className="h-7 px-2 text-slate-500 hover:text-blue-700"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => onEditOffering(o)}
                          className="h-7 px-2 text-slate-500 hover:text-blue-700"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => onToggleOfferingStatus(o)}
                          className="h-7 px-2 text-slate-500 hover:text-amber-700"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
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

      {listType === "students" && (
        <>
          <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0 mt-0.5">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  {selectedOffering
                    ? `Enrolled Students — ${selectedOffering.courseCode} (Full Screen)`
                    : `Program Students — ${selectedProgram?.code || ""} (Full Screen)`}
                </h1>
                <p className="text-xs text-slate-500">
                  {selectedOffering
                    ? `${selectedProgram?.name} → ${selectedSemester?.name || ""} → ${selectedOffering.courseName} (Section ${selectedOffering.section})`
                    : `Students registered in ${selectedProgram?.name}`}
                </p>
                <StudentScopeBadges
                  program={selectedProgram}
                  semester={selectedSemester}
                  department={selectedDepartment}
                  offering={selectedOffering}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <Input
                  value={recordSearch}
                  onChange={(e) => setRecordSearch(e.target.value)}
                  placeholder="Filter students..."
                  className="pl-8 h-8 w-44 text-xs"
                />
              </div>
              {selectedProgram && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onOpenEnrollStudent}
                  className="h-8 text-xs border-blue-200 text-blue-700 hover:bg-blue-50 font-semibold gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {selectedOffering ? "Enroll / Assign Student" : "Register to Cohort"}
                </Button>
              )}
              <Button
                type="button"
                onClick={onOpenBulkImport}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-8 font-semibold gap-1.5"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                Bulk Import Students
              </Button>
              <FullScreenToggleButton isFullScreen={true} onToggle={onExit} />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
            <table className="w-full text-left text-xs border-collapse bg-white">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider">
                <tr>
                  <th className="py-3 px-4">Registration No</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Email Address</th>
                  <th className="py-3 px-4">Cohort</th>
                  <th className="py-3 px-4">Year of Study</th>
                  {selectedOffering && <th className="py-3 px-4">Status</th>}
                  {selectedOffering && <th className="py-3 px-4 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedOffering ? (
                  pagedEnrollments.items.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500">
                        No students enrolled in {selectedOffering.courseCode} yet.
                      </td>
                    </tr>
                  ) : (
                    pagedEnrollments.items.map((enr) => {
                      const isActiveEnrollment = enr.status === "ACTIVE";
                      return (
                        <tr key={enr.id} className="hover:bg-blue-50/40 transition-colors">
                          <td className="py-3 px-4 font-mono font-semibold text-blue-700">
                            {enr.studentRegistrationNumber}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900">{enr.studentName}</td>
                          <td className="py-3 px-4 font-mono text-slate-600">{enr.studentEmail}</td>
                          <td className="py-3 px-4 text-slate-600">
                            {enr.studentDepartmentName || selectedProgram?.code || "Program"}
                            {enr.studentAcademicYearName ? ` · ${enr.studentAcademicYearName}` : ""}
                          </td>
                          <td className="py-3 px-4 text-slate-700 font-medium">
                            Year {enr.studentYearOfStudy || 1}
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant={isActiveEnrollment ? "success" : "secondary"}>
                              {isActiveEnrollment ? "Active" : "Deactivated"}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {isActiveEnrollment ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => onDropEnrollment(enr)}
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
                                onClick={() => onReactivateEnrollment(enr)}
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
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      No students registered in {selectedProgram?.name}.
                    </td>
                  </tr>
                ) : (
                  pagedProgramStudents.items.map((st) => (
                    <tr key={st.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-blue-700">
                        {st.registrationNumber}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{st.userFullName}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{st.userEmail}</td>
                      <td className="py-3 px-4 text-slate-600">
                        {st.departmentName || st.programCode || "Program"}
                        {st.academicYearName ? ` · ${st.academicYearName}` : ""}
                      </td>
                      <td className="py-3 px-4 text-slate-700 font-medium">Year {st.yearOfStudy}</td>
                    </tr>
                  ))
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
        </>
      )}

      {listType === "instructors" && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  {selectedOffering
                    ? `Assigned Faculty — ${selectedOffering.courseCode} (Full Screen)`
                    : `Program Faculty — ${selectedProgram?.code || ""} (Full Screen)`}
                </h1>
                <p className="text-xs text-slate-500">
                  {selectedOffering
                    ? `Instructor assigned to ${selectedOffering.courseCode} (Section ${selectedOffering.section})`
                    : `Faculty scoped to ${selectedProgram?.name || "selected program"}`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <Input
                  value={recordSearch}
                  onChange={(e) => setRecordSearch(e.target.value)}
                  placeholder="Filter faculty..."
                  className="pl-8 h-8 w-44 text-xs"
                />
              </div>
              <Button
                type="button"
                onClick={onOpenAddInstructor}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-8 font-semibold gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Faculty Profile
              </Button>
              <FullScreenToggleButton isFullScreen={true} onToggle={onExit} />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
            <table className="w-full text-left text-xs border-collapse bg-white">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider">
                <tr>
                  <th className="py-3 px-4">Employee ID</th>
                  <th className="py-3 px-4">Faculty Name</th>
                  <th className="py-3 px-4">Email Address</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Specialization</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedInstructors.items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      No faculty profiles found for this scope.
                    </td>
                  </tr>
                ) : (
                  pagedInstructors.items.map((ins) => (
                    <tr key={ins.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-blue-700">
                        {ins.employeeId}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {ins.userFullName}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600">{ins.userEmail}</td>
                      <td className="py-3 px-4 text-slate-700 font-medium">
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
        </>
      )}
    </section>
  );
}
