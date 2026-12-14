"use client";

import React, { useEffect, useMemo, useState } from "react";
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

export interface StudentCohortFormState {
  departmentId: number | "";
  academicYearId: number | "";
  yearOfStudy: number;
  registrationNumber: string;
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
        className={`bg-white border border-slate-200 text-slate-900 ${maxWidth} w-full rounded-2xl shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200`}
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
  editingYear?: AcademicYear | null;
  editingSemester?: Semester | null;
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
  editingYear = null,
  editingSemester = null,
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

  const isEditing = Boolean(editingYear || editingSemester);
  const effectiveMinFuture = isEditing ? "" : minFutureDate;

  const selectedAcademicYear = academicYears.find(
    (ay) => ay.id === semesterForm.academicYearId
  );
  const semesterMinStart =
    selectedAcademicYear && effectiveMinFuture
      ? selectedAcademicYear.startDate > effectiveMinFuture
        ? selectedAcademicYear.startDate
        : effectiveMinFuture
      : selectedAcademicYear?.startDate || effectiveMinFuture || undefined;
  const semesterMaxEnd = selectedAcademicYear?.endDate || undefined;
  const semesterMinEnd =
    semesterForm.startDate && semesterMinStart
      ? semesterForm.startDate > semesterMinStart
        ? semesterForm.startDate
        : semesterMinStart
      : semesterForm.startDate || semesterMinStart;

  return (
    <ModalBackdrop>
      <ModalHeader
        title={
          editingYear
            ? `Edit Academic Year — ${editingYear.name}`
            : editingSemester
              ? `Edit Semester — ${editingSemester.name}`
              : "Add Year & Semester"
        }
        subtitle="Semesters must fit within their selected Academic Year. Active Term status follows today's calendar date."
        onClose={onClose}
      />

      {!isEditing && (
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
      )}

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
                Start Date
              </label>
              <Input
                type="date"
                required
                min={effectiveMinFuture || undefined}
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
                min={yearForm.startDate || effectiveMinFuture || undefined}
                value={yearForm.endDate}
                onChange={(e) => setYearForm({ ...yearForm, endDate: e.target.value })}
                className="bg-white border-slate-300"
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 bg-blue-50/70 border border-blue-200/70 rounded-lg px-3 py-2">
            Start date must be today or later when creating a new year. The system automatically marks an active year as current when today falls within its range.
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
              {submitting ? "Saving..." : editingYear ? "Update Academic Year" : "Save Academic Year"}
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
                Start Date
              </label>
              <Input
                type="date"
                required
                min={semesterMinStart}
                max={semesterMaxEnd}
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
                min={semesterMinEnd}
                max={semesterMaxEnd}
                value={semesterForm.endDate}
                onChange={(e) => setSemesterForm({ ...semesterForm, endDate: e.target.value })}
                className="bg-white border-slate-300"
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 bg-blue-50/70 border border-blue-200/70 rounded-lg px-3 py-2">
            {selectedAcademicYear
              ? `Semester must fall inside ${selectedAcademicYear.name} (${selectedAcademicYear.startDate} to ${selectedAcademicYear.endDate}) without overlapping existing terms.`
              : "Start date must be today or later. Active Term status is checked automatically against today's date."}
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
              {submitting ? "Saving..." : editingSemester ? "Update Semester" : "Save Semester"}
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
  availableSections?: string[];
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
  availableSections = [],
  submitting,
  onClose,
  onSubmit,
}: AssignmentModalProps) {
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

  const selectedCourse =
    scopedCourses.find((c) => c.id === form.courseId) ||
    courses.find((c) => c.id === form.courseId) ||
    null;

  const targetDeptId = selectedCourse?.departmentId || selectedDeptObj?.id || null;
  const programDeptIds = useMemo(
    () =>
      new Set(
        departments
          .filter((d) => d.programId === selectedModalProgram?.id)
          .map((d) => d.id)
      ),
    [departments, selectedModalProgram?.id]
  );

  // Strictly only active instructors belonging to the same department and program
  const validInstructors = useMemo(() => {
    return instructors.filter((ins) => {
      if (ins.isActive === false) return false;
      if (targetDeptId && ins.departmentId !== targetDeptId) return false;
      if (selectedModalProgram && ins.programId && ins.programId !== selectedModalProgram.id) {
        return false;
      }
      if (!targetDeptId && selectedModalProgram && programDeptIds.size > 0) {
        return programDeptIds.has(ins.departmentId);
      }
      return true;
    });
  }, [instructors, targetDeptId, selectedModalProgram, programDeptIds]);

  const normalizedExistingSections = useMemo(() => {
    const set = new Set<string>();
    availableSections.forEach((sec) => {
      const upper = sec.trim().toUpperCase();
      if (upper && upper !== "ALL") set.add(upper);
    });
    if (set.size === 0) set.add("A");
    return Array.from(set).sort();
  }, [availableSections]);

  const normalizedCurrentSection = (form.section || "A").trim().toUpperCase();
  const isPresetSection =
    normalizedCurrentSection === "ALL" ||
    normalizedExistingSections.includes(normalizedCurrentSection);
  const [customSectionMode, setCustomSectionMode] = useState(false);

  // Keep studentYearLevel strictly synced to the chosen course's yearLevel & clear invalid instructor selections
  useEffect(() => {
    if (!open) return;
    const expectedYear = selectedCourse?.yearLevel ? String(selectedCourse.yearLevel) : "";
    const instructorStillValid =
      form.instructorId === 0 || validInstructors.some((ins) => ins.id === form.instructorId);

    if (
      (expectedYear && form.studentYearLevel !== expectedYear) ||
      !instructorStillValid
    ) {
      setForm((prev) => ({
        ...prev,
        studentYearLevel: expectedYear || prev.studentYearLevel,
        instructorId: instructorStillValid ? prev.instructorId : 0,
      }));
    }
  }, [open, selectedCourse?.yearLevel, form.studentYearLevel, form.instructorId, validInstructors, setForm]);

  useEffect(() => {
    if (open) {
      setCustomSectionMode(!isPresetSection);
    }
  }, [open, isPresetSection]);

  if (!open) return null;

  const targetDeptObj =
    departments.find((d) => d.id === targetDeptId) || selectedDeptObj || null;
  const lockedYearLevel = selectedCourse?.yearLevel || (form.studentYearLevel ? Number(form.studentYearLevel) : 1);

  return (
    <ModalBackdrop maxWidth="max-w-lg">
      <ModalHeader
        title={editingOffering ? "Edit Course Assignment" : "Assign Course"}
        subtitle="Connect a Course Catalog subject to matching-year students, existing/all sections, and an instructor in the same program & department"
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
              onChange={(e) => {
                const nextId = Number(e.target.value);
                const picked = scopedCourses.find((c) => c.id === nextId);
                setForm({
                  ...form,
                  courseId: nextId,
                  studentYearLevel: String(picked?.yearLevel || 1),
                  instructorId: 0,
                });
              }}
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              {scopedCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.name} (Year {c.yearLevel || 1} · {c.departmentName || `Dept #${c.departmentId}`})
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
              const nextFirst = nextCourses[0];
              setForm({
                ...form,
                programId: newProgId,
                courseId: nextFirst?.id || 0,
                studentYearLevel: nextFirst?.yearLevel ? String(nextFirst.yearLevel) : form.studentYearLevel,
                instructorId: 0,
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
            <Input
              readOnly
              value={`Year ${lockedYearLevel} (Course Catalog Year)`}
              className="bg-slate-50 border-slate-200 text-slate-800 font-semibold cursor-not-allowed"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Strictly locked to selected course&apos;s Year {lockedYearLevel}.
            </p>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
              Section
            </label>
            <select
              value={customSectionMode ? "__CUSTOM__" : normalizedCurrentSection}
              onChange={(e) => {
                const val = e.target.value;
                if (val === "__CUSTOM__") {
                  setCustomSectionMode(true);
                  setForm({ ...form, section: "" });
                } else {
                  setCustomSectionMode(false);
                  setForm({ ...form, section: val });
                }
              }}
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required={!customSectionMode}
            >
              <option value="ALL">All Sections (ALL)</option>
              {normalizedExistingSections.map((sec) => (
                <option key={sec} value={sec}>
                  Section {sec}
                </option>
              ))}
              <option value="__CUSTOM__">+ Custom Section...</option>
            </select>
            {customSectionMode && (
              <Input
                required
                placeholder="e.g. D"
                value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value.toUpperCase() })}
                className="bg-white border-slate-300 uppercase mt-2"
              />
            )}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
            Assigned Instructor ({targetDeptObj ? targetDeptObj.name : "Department"} Faculty)
          </label>
          {validInstructors.length === 0 ? (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
              No active instructors belong to{" "}
              <strong>{targetDeptObj?.name || "this department"}</strong>.{" "}
              <Link href="/admin/instructors" className="underline font-semibold">
                Register or assign an instructor to this department first
              </Link>
              .
            </div>
          ) : (
            <select
              value={form.instructorId || ""}
              onChange={(e) =>
                setForm({ ...form, instructorId: e.target.value ? Number(e.target.value) : 0 })
              }
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">-- Select Same-Department Instructor --</option>
              {validInstructors.map((ins) => (
                <option key={ins.id} value={ins.id}>
                  {ins.userFullName} ({ins.employeeId}) — {ins.departmentName}
                </option>
              ))}
            </select>
          )}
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
            disabled={
              submitting ||
              scopedCourses.length === 0 ||
              !form.courseId ||
              validInstructors.length === 0 ||
              !form.instructorId
            }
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
            {offering.section === "ALL" ? "All Sections" : `Section ${offering.section}`}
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
  program,
  departments = [],
  academicYears = [],
  availableStudents,
  unassignedStudentUsers,
  selectedStudentKey,
  setSelectedStudentKey,
  cohortForm,
  setCohortForm,
  submitting,
  onClose,
  onSubmit,
}: {
  open: boolean;
  offering: CourseOffering | null;
  program?: Program | null;
  departments?: Department[];
  academicYears?: AcademicYear[];
  availableStudents: Student[];
  unassignedStudentUsers: User[];
  selectedStudentKey: string;
  setSelectedStudentKey: (key: string) => void;
  cohortForm?: StudentCohortFormState;
  setCohortForm?: React.Dispatch<React.SetStateAction<StudentCohortFormState>>;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  if (!open) return null;

  const isRegisteringNewCohortStudent = selectedStudentKey.startsWith("user:");
  const scopedDepts = program
    ? departments.filter((d) => d.programId === program.id)
    : departments;
  const totalEligible =
    (offering ? availableStudents.length : 0) + unassignedStudentUsers.length;

  return (
    <ModalBackdrop maxWidth="max-w-lg">
      <ModalHeader
        title={
          isRegisteringNewCohortStudent
            ? "Register Student to Department Cohort"
            : "Enroll Student in Course Assignment"
        }
        subtitle={
          offering
            ? `${offering.courseCode} — ${offering.courseName} (Section ${offering.section})`
            : program
              ? `${program.code} — ${program.name} · Department & Academic Year Cohort`
              : "Assign student cohort"
        }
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
              onChange={(e) => {
                const nextKey = e.target.value;
                setSelectedStudentKey(nextKey);
                if (nextKey.startsWith("user:") && setCohortForm) {
                  const uid = Number(nextKey.slice(5));
                  setCohortForm((prev) => ({
                    ...prev,
                    registrationNumber: `STU-${String(uid).padStart(4, "0")}`,
                  }));
                }
              }}
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              {offering && availableStudents.length > 0 && (
                <optgroup label="Registered in This Program">
                  {availableStudents.map((st) => (
                    <option key={`student:${st.id}`} value={`student:${st.id}`}>
                      {st.registrationNumber} — {st.userFullName} (
                      {st.departmentCode || st.programCode || "Program"} · Year {st.yearOfStudy})
                    </option>
                  ))}
                </optgroup>
              )}
              {unassignedStudentUsers.length > 0 && (
                <optgroup label="User Management Accounts (Assign Department, Academic Year & Year Level)">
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

        {isRegisteringNewCohortStudent && cohortForm && setCohortForm && (
          <div className="space-y-3 rounded-xl border border-blue-200/80 bg-blue-50/50 p-3.5">
            <p className="text-[11px] font-semibold text-blue-800">
              Central Student Placement: assign this student&apos;s Department, Academic Year, Year Level, and
              Section before enrolling into Course Assignments.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                  Department
                </label>
                <select
                  value={cohortForm.departmentId}
                  onChange={(e) =>
                    setCohortForm({
                      ...cohortForm,
                      departmentId: e.target.value ? Number(e.target.value) : "",
                    })
                  }
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select Department</option>
                  {scopedDepts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code} — {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                  Calendar Academic Year
                </label>
                <select
                  value={cohortForm.academicYearId}
                  onChange={(e) =>
                    setCohortForm({
                      ...cohortForm,
                      academicYearId: e.target.value ? Number(e.target.value) : "",
                    })
                  }
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                  Student Year Level
                </label>
                <select
                  value={cohortForm.yearOfStudy}
                  onChange={(e) =>
                    setCohortForm({
                      ...cohortForm,
                      yearOfStudy: Number(e.target.value),
                    })
                  }
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                  Registration Number
                </label>
                <Input
                  value={cohortForm.registrationNumber}
                  onChange={(e) =>
                    setCohortForm({
                      ...cohortForm,
                      registrationNumber: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="STU-0001"
                  className="bg-white border-slate-300 font-mono uppercase"
                  required
                />
              </div>
            </div>
          </div>
        )}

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
            {submitting
              ? "Saving..."
              : isRegisteringNewCohortStudent
                ? "Register & Auto-Enroll"
                : "Enroll Student"}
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
