"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Department,
  Program,
  AcademicYear,
  Semester,
  Course,
  CourseOffering,
  Student,
  Instructor,
} from "@/types/academic";
import { User } from "@/types/auth";
import { Edit2, ExternalLink, UserPlus, X } from "lucide-react";

export interface ProgramFormState {
  name: string;
  code: string;
  degreeType: string;
  durationYears: number;
  isActive: boolean;
}

export interface YearFormState {
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface SemesterFormState {
  academicYearId: number;
  name: string;
  semesterNumber: number;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface AssignmentFormState {
  courseId: number;
  programId: string;
  academicYearId: string;
  semesterId: number;
  studentYearLevel: string;
  instructorId: number;
  section: string;
  maxStudents: number;
  isActive: boolean;
}

export interface InstructorFormState {
  userId: number;
  departmentId: number;
  employeeId: string;
  specialization: string;
}

function ModalBackdrop({
  children,
  maxWidth = "max-w-md",
}: {
  children: React.ReactNode;
  maxWidth?: string;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className={`bg-white border border-slate-200 text-slate-900 ${maxWidth} w-full rounded-2xl shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto`}
      >
        {children}
      </div>
    </div>
  );
}

function ModalHeader({
  title,
  subtitle,
  onClose,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
      <div>
        <h3 className="text-lg font-bold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close modal"
        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

interface ProgramModalProps {
  open: boolean;
  editingProgram: Program | null;
  form: ProgramFormState;
  setForm: React.Dispatch<React.SetStateAction<ProgramFormState>>;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function ProgramModal({
  open,
  editingProgram,
  form,
  setForm,
  submitting,
  onClose,
  onSubmit,
}: ProgramModalProps) {
  if (!open) return null;

  return (
    <ModalBackdrop>
      <ModalHeader
        title={editingProgram ? "Edit Degree Program" : "Add Degree Program"}
        subtitle={
          editingProgram
            ? `Update academic metadata for ${editingProgram.code}`
            : "Define degree code, name, degree type, and duration"
        }
        onClose={onClose}
      />
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
            Program Code
          </label>
          <Input
            required
            placeholder="e.g. BSCS, BSSE"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            className="bg-white border-slate-300 uppercase"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
            Program Name
          </label>
          <Input
            required
            placeholder="Bachelor of Science in Computer Science"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="bg-white border-slate-300"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
              Degree Type
            </label>
            <Input
              required
              value={form.degreeType}
              onChange={(e) => setForm({ ...form, degreeType: e.target.value })}
              className="bg-white border-slate-300"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
              Duration (Years)
            </label>
            <Input
              type="number"
              min="1"
              max="8"
              required
              value={form.durationYears}
              onChange={(e) => setForm({ ...form, durationYears: Number(e.target.value) })}
              className="bg-white border-slate-300"
            />
          </div>
        </div>
        {editingProgram && (
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="programIsActive"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
            />
            <label htmlFor="programIsActive" className="text-xs font-medium text-slate-700 cursor-pointer">
              Program is Active
            </label>
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={submitting}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
          >
            {submitting
              ? "Saving..."
              : editingProgram
                ? "Save Changes"
                : "Create Program"}
          </Button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

interface YearSemesterModalProps {
  open: boolean;
  mode: "semester" | "year";
  setMode: (mode: "semester" | "year") => void;
  minFutureDate: string;
  academicYears: AcademicYear[];
  yearForm: YearFormState;
  setYearForm: React.Dispatch<React.SetStateAction<YearFormState>>;
  semesterForm: SemesterFormState;
  setSemesterForm: React.Dispatch<React.SetStateAction<SemesterFormState>>;
  submitting: boolean;
  onClose: () => void;
  onCreateYear: (e: React.FormEvent) => void;
  onCreateSemester: (e: React.FormEvent) => void;
}

export function YearSemesterModal({
  open,
  mode,
  setMode,
  minFutureDate,
  academicYears,
  yearForm,
  setYearForm,
  semesterForm,
  setSemesterForm,
  submitting,
  onClose,
  onCreateYear,
  onCreateSemester,
}: YearSemesterModalProps) {
  if (!open) return null;

  return (
    <ModalBackdrop>
      <ModalHeader
        title="Add Year & Semester"
        subtitle="Only future Academic Years & Semesters can be scheduled. Active Term status is determined by date."
        onClose={onClose}
      />

      <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
        <button
          type="button"
          onClick={() => setMode("semester")}
          className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            mode === "semester"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Add Semester
        </button>
        <button
          type="button"
          onClick={() => setMode("year")}
          className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            mode === "year"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Add Academic Year
        </button>
      </div>

      {mode === "year" ? (
        <form onSubmit={onCreateYear} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
              Academic Year Name
            </label>
            <Input
              required
              placeholder="e.g. 2027-2028"
              value={yearForm.name}
              onChange={(e) => setYearForm({ ...yearForm, name: e.target.value })}
              className="bg-white border-slate-300"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                Start Date (Future Only)
              </label>
              <Input
                type="date"
                required
                min={minFutureDate || undefined}
                value={yearForm.startDate}
                onChange={(e) => setYearForm({ ...yearForm, startDate: e.target.value })}
                className="bg-white border-slate-300"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                End Date
              </label>
              <Input
                type="date"
                required
                min={yearForm.startDate || minFutureDate || undefined}
                value={yearForm.endDate}
                onChange={(e) => setYearForm({ ...yearForm, endDate: e.target.value })}
                className="bg-white border-slate-300"
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 bg-blue-50/70 border border-blue-200/70 rounded-lg px-3 py-2">
            Start date must be in the future. The system automatically marks a year as active when the current date falls within its range.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            >
              {submitting ? "Saving..." : "Save Academic Year"}
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={onCreateSemester} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
              Parent Academic Year
            </label>
            {academicYears.length === 0 ? (
              <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                No Academic Years exist yet. Switch to &ldquo;Add Academic Year&rdquo; first.
              </div>
            ) : (
              <select
                value={semesterForm.academicYearId}
                onChange={(e) =>
                  setSemesterForm({ ...semesterForm, academicYearId: Number(e.target.value) })
                }
                className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                {academicYears.map((ay) => (
                  <option key={ay.id} value={ay.id}>
                    {ay.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                Semester Name
              </label>
              <Input
                required
                placeholder="e.g. Fall 2027"
                value={semesterForm.name}
                onChange={(e) => setSemesterForm({ ...semesterForm, name: e.target.value })}
                className="bg-white border-slate-300"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                Term #
              </label>
              <Input
                type="number"
                min="1"
                max="8"
                required
                value={semesterForm.semesterNumber}
                onChange={(e) =>
                  setSemesterForm({ ...semesterForm, semesterNumber: Number(e.target.value) })
                }
                className="bg-white border-slate-300"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                Start Date (Future Only)
              </label>
              <Input
                type="date"
                required
                min={minFutureDate || undefined}
                value={semesterForm.startDate}
                onChange={(e) => setSemesterForm({ ...semesterForm, startDate: e.target.value })}
                className="bg-white border-slate-300"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                End Date
              </label>
              <Input
                type="date"
                required
                min={semesterForm.startDate || minFutureDate || undefined}
                value={semesterForm.endDate}
                onChange={(e) => setSemesterForm({ ...semesterForm, endDate: e.target.value })}
                className="bg-white border-slate-300"
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 bg-blue-50/70 border border-blue-200/70 rounded-lg px-3 py-2">
            Start date must be in the future. Active Term status is checked automatically against today&apos;s date.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || academicYears.length === 0}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            >
              {submitting ? "Saving..." : "Save Semester"}
            </Button>
          </div>
        </form>
      )}
    </ModalBackdrop>
  );
}

interface AssignmentModalProps {
  open: boolean;
  editingOffering: CourseOffering | null;
  form: AssignmentFormState;
  setForm: React.Dispatch<React.SetStateAction<AssignmentFormState>>;
  courses: Course[];
  programs: Program[];
  departments?: Department[];
  selectedDepartmentId?: number | null;
  academicYears: AcademicYear[];
  semesters: Semester[];
  instructors: Instructor[];
  submitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function AssignmentModal({
  open,
  editingOffering,
  form,
  setForm,
  courses,
  programs,
  departments = [],
  selectedDepartmentId,
  academicYears,
  semesters,
  instructors,
  submitting,
  onClose,
  onSubmit,
}: AssignmentModalProps) {
  if (!open) return null;

  const modalSemesters = form.academicYearId
    ? semesters.filter((s) => String(s.academicYearId) === form.academicYearId)
    : semesters;
  const selectableSemesters = modalSemesters.length > 0 ? modalSemesters : semesters;

  const selectedModalProgram = programs.find((p) => String(p.id) === form.programId);
  const selectedDeptObj = selectedDepartmentId
    ? departments.find((d) => d.id === selectedDepartmentId && d.programId === selectedModalProgram?.id) || null
    : null;

  const scopedCourses = selectedDeptObj
    ? courses.filter((c) => c.departmentId === selectedDeptObj.id)
    : selectedModalProgram
      ? courses.filter((c) => c.programId === selectedModalProgram.id)
      : courses;

  const programDeptIds = new Set(
    departments.filter((d) => d.programId === selectedModalProgram?.id).map((d) => d.id)
  );
  const scopedInstructors = selectedDeptObj
    ? instructors.filter((ins) => ins.departmentId === selectedDeptObj.id)
    : selectedModalProgram && programDeptIds.size > 0
      ? instructors.filter((ins) => programDeptIds.has(ins.departmentId))
      : instructors;
  const selectableInstructors = scopedInstructors.length > 0 ? scopedInstructors : instructors;

  return (
    <ModalBackdrop maxWidth="max-w-lg">
      <ModalHeader
        title={editingOffering ? "Edit Course Assignment" : "Assign Course"}
        subtitle="Connect a Course Catalog subject to a degree program, academic term, section, and instructor"
        onClose={onClose}
      />

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-700 uppercase">
              Course Catalog Subject
            </label>
            <Link
              href="/admin/courses"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800"
            >
              Manage Catalog
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
          {scopedCourses.length === 0 ? (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
              No courses exist yet for{" "}
              <strong>
                {selectedDeptObj
                  ? `${selectedDeptObj.name} (${selectedDeptObj.code})`
                  : selectedModalProgram?.name || "this program"}
              </strong>
              . Open{" "}
              <Link href="/admin/courses" className="underline font-semibold">
                Manage Catalog
              </Link>{" "}
              to add courses inside this department first.
            </div>
          ) : (
            <select
              value={form.courseId}
              onChange={(e) => setForm({ ...form, courseId: Number(e.target.value) })}
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              {scopedCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.name} ({c.departmentName || `Dept #${c.departmentId}`})
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
            Degree Program
          </label>
          <select
            value={form.programId}
            onChange={(e) => {
              const newProgId = e.target.value;
              const nextProgram = programs.find((p) => String(p.id) === newProgId);
              const nextCourses = nextProgram
                ? courses.filter((c) => c.programId === nextProgram.id)
                : courses;
              setForm({
                ...form,
                programId: newProgId,
                courseId: nextCourses[0]?.id || 0,
              });
            }}
            className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            {programs.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
              Academic Year
            </label>
            <select
              value={form.academicYearId}
              onChange={(e) => {
                const newYearId = e.target.value;
                const matchingSem = semesters.find(
                  (s) => !newYearId || String(s.academicYearId) === newYearId
                );
                setForm({
                  ...form,
                  academicYearId: newYearId,
                  semesterId: matchingSem ? matchingSem.id : form.semesterId,
                });
              }}
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Academic Years</option>
              {academicYears.map((ay) => (
                <option key={ay.id} value={String(ay.id)}>
                  {ay.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
              Semester
            </label>
            <select
              value={form.semesterId}
              onChange={(e) => setForm({ ...form, semesterId: Number(e.target.value) })}
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              {selectableSemesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.academicYearName})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
              Student Year Level
            </label>
            <select
              value={form.studentYearLevel}
              onChange={(e) => setForm({ ...form, studentYearLevel: e.target.value })}
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Year Levels</option>
              <option value="1">Year 1</option>
              <option value="2">Year 2</option>
              <option value="3">Year 3</option>
              <option value="4">Year 4</option>
              <option value="5">Year 5</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
              Section
            </label>
            <Input
              required
              value={form.section}
              onChange={(e) => setForm({ ...form, section: e.target.value })}
              className="bg-white border-slate-300 uppercase"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
            Assigned Instructor
          </label>
          <select
            value={form.instructorId}
            onChange={(e) => setForm({ ...form, instructorId: Number(e.target.value) })}
            className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            {selectableInstructors.length === 0 ? (
              <option value="">No faculty instructors registered</option>
            ) : (
              selectableInstructors.map((ins) => (
                <option key={ins.id} value={ins.id}>
                  {ins.userFullName} ({ins.employeeId}) — {ins.departmentName}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
              Status
            </label>
            <select
              value={form.isActive ? "ACTIVE" : "INACTIVE"}
              onChange={(e) => setForm({ ...form, isActive: e.target.value === "ACTIVE" })}
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
              Max Students Capacity
            </label>
            <Input
              type="number"
              min="5"
              max="300"
              required
              value={form.maxStudents}
              onChange={(e) => setForm({ ...form, maxStudents: Number(e.target.value) })}
              className="bg-white border-slate-300"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={submitting || scopedCourses.length === 0 || !form.courseId}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
          >
            {submitting
              ? "Saving..."
              : editingOffering
                ? "Save Course Assignment"
                : "Assign Course"}
          </Button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

export function AssignmentDetailsModal({
  offering,
  semesters,
  onClose,
  onEdit,
}: {
  offering: CourseOffering | null;
  semesters: Semester[];
  onClose: () => void;
  onEdit: (offering: CourseOffering) => void;
}) {
  if (!offering) return null;

  const yearLabel =
    offering.academicYearName ||
    semesters.find((s) => s.id === offering.semesterId)?.academicYearName ||
    "—";

  return (
    <ModalBackdrop maxWidth="max-w-lg">
      <ModalHeader
        title="Course Assignment Details"
        subtitle={`${offering.courseCode} — ${offering.courseName}`}
        onClose={onClose}
      />

      <div className="grid grid-cols-2 gap-4 text-xs">
        <div>
          <span className="text-slate-400 uppercase font-semibold block">Course</span>
          <span className="text-slate-900 font-semibold mt-0.5 block">
            {offering.courseCode} — {offering.courseName}
          </span>
        </div>
        <div>
          <span className="text-slate-400 uppercase font-semibold block">Degree Program</span>
          <span className="text-slate-900 font-semibold mt-0.5 block">
            {offering.programCode
              ? `${offering.programCode} — ${offering.programName}`
              : "Legacy / Unassigned"}
          </span>
        </div>
        <div>
          <span className="text-slate-400 uppercase font-semibold block">Academic Year</span>
          <span className="text-slate-900 font-semibold mt-0.5 block">{yearLabel}</span>
        </div>
        <div>
          <span className="text-slate-400 uppercase font-semibold block">Semester</span>
          <span className="text-slate-900 font-semibold mt-0.5 block">{offering.semesterName}</span>
        </div>
        <div>
          <span className="text-slate-400 uppercase font-semibold block">Student Year Level</span>
          <span className="text-slate-900 font-semibold mt-0.5 block">
            {offering.studentYearLevel ? `Year ${offering.studentYearLevel}` : "All Year Levels"}
          </span>
        </div>
        <div>
          <span className="text-slate-400 uppercase font-semibold block">Section</span>
          <span className="text-slate-900 font-semibold mt-0.5 block">
            Section {offering.section}
          </span>
        </div>
        <div>
          <span className="text-slate-400 uppercase font-semibold block">Assigned Instructor</span>
          <span className="text-slate-900 font-semibold mt-0.5 block">
            {offering.instructorName} ({offering.instructorEmployeeId})
          </span>
        </div>
        <div>
          <span className="text-slate-400 uppercase font-semibold block">Status & Enrollment</span>
          <span className="text-slate-900 font-semibold mt-0.5 block">
            {offering.isActive ? "Active" : "Inactive"} ({offering.enrolledStudentsCount || 0} /{" "}
            {offering.maxStudents})
          </span>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
        <Button type="button" variant="outline" onClick={onClose}>
          Close
        </Button>
        <Button
          type="button"
          onClick={() => {
            onClose();
            onEdit(offering);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5"
        >
          <Edit2 className="w-3.5 h-3.5" />
          Edit Course Assignment
        </Button>
      </div>
    </ModalBackdrop>
  );
}

export function EnrollStudentModal({
  open,
  offering,
  availableStudents,
  unassignedStudentUsers,
  selectedStudentKey,
  setSelectedStudentKey,
  submitting,
  onClose,
  onSubmit,
}: {
  open: boolean;
  offering: CourseOffering | null;
  availableStudents: Student[];
  unassignedStudentUsers: User[];
  selectedStudentKey: string;
  setSelectedStudentKey: (key: string) => void;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  if (!open || !offering) return null;

  const totalEligible = availableStudents.length + unassignedStudentUsers.length;

  return (
    <ModalBackdrop>
      <ModalHeader
        title="Enroll Student in Course Assignment"
        subtitle={`${offering.courseCode} — ${offering.courseName} (Section ${offering.section})`}
        onClose={onClose}
      />
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
            Select Eligible Student ({totalEligible} available)
          </label>
          {totalEligible === 0 ? (
            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
              No eligible students found. Add a student account in User Management or check that
              students are not already enrolled or assigned to another program.
            </div>
          ) : (
            <select
              value={selectedStudentKey}
              onChange={(e) => setSelectedStudentKey(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              {availableStudents.length > 0 && (
                <optgroup label="Registered in This Program">
                  {availableStudents.map((st) => (
                    <option key={`student:${st.id}`} value={`student:${st.id}`}>
                      {st.registrationNumber} — {st.userFullName} (Year {st.yearOfStudy})
                    </option>
                  ))}
                </optgroup>
              )}
              {unassignedStudentUsers.length > 0 && (
                <optgroup label="User Management Accounts (Will Register to Program)">
                  {unassignedStudentUsers.map((u) => (
                    <option key={`user:${u.id}`} value={`user:${u.id}`}>
                      {u.firstName} {u.lastName} ({u.email})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={submitting || totalEligible === 0 || !selectedStudentKey}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-1.5"
          >
            <UserPlus className="w-4 h-4" />
            {submitting ? "Enrolling..." : "Enroll Student"}
          </Button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

export function InstructorModal({
  open,
  form,
  setForm,
  instructorUsers,
  departments,
  submitting,
  onClose,
  onSubmit,
}: {
  open: boolean;
  form: InstructorFormState;
  setForm: React.Dispatch<React.SetStateAction<InstructorFormState>>;
  instructorUsers: { id: number; firstName: string; lastName: string; email: string }[];
  departments: Department[];
  submitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  if (!open) return null;

  return (
    <ModalBackdrop>
      <ModalHeader
        title="Add Faculty Instructor Profile"
        subtitle="Link an instructor user account to an academic department"
        onClose={onClose}
      />
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
            User Account (ROLE_INSTRUCTOR)
          </label>
          <select
            value={form.userId}
            onChange={(e) => {
              const uid = Number(e.target.value);
              setForm({
                ...form,
                userId: uid,
                employeeId: `INS-${String(uid).padStart(3, "0")}`,
              });
            }}
            className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            {instructorUsers.length === 0 ? (
              <option value="">No users with ROLE_INSTRUCTOR found</option>
            ) : (
              instructorUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.firstName} {u.lastName} ({u.email})
                </option>
              ))
            )}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
            Academic Department
          </label>
          <select
            value={form.departmentId}
            onChange={(e) => setForm({ ...form, departmentId: Number(e.target.value) })}
            className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} - {d.name}{d.programCode ? ` (${d.programCode})` : ""}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
            Employee ID
          </label>
          <Input
            required
            placeholder="e.g. INS-002"
            value={form.employeeId}
            onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
            className="bg-white border-slate-300 uppercase"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
            Specialization
          </label>
          <Input
            required
            placeholder="e.g. Algorithms, Machine Learning"
            value={form.specialization}
            onChange={(e) => setForm({ ...form, specialization: e.target.value })}
            className="bg-white border-slate-300"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={submitting || instructorUsers.length === 0}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
          >
            {submitting ? "Saving..." : "Save Faculty Profile"}
          </Button>
        </div>
      </form>
    </ModalBackdrop>
  );
}
