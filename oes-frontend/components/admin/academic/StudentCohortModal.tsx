"use client";

import React from "react";
import { AcademicYear, Department, Program, Student } from "@/types/academic";
import { User } from "@/types/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GraduationCap, X } from "lucide-react";

export interface StudentRecordFormState {
  userId: number;
  programId: number | "";
  departmentId: number | "";
  admissionAcademicYearId: number | "";
  academicYearId: number | "";
  registrationNumber: string;
  yearOfStudy: number;
  section: string;
  isActive: boolean;
}

interface StudentCohortModalProps {
  open: boolean;
  editingStudent: Student | null;
  form: StudentRecordFormState;
  setForm: React.Dispatch<React.SetStateAction<StudentRecordFormState>>;
  unassignedStudentUsers: User[];
  programs: Program[];
  departments: Department[];
  academicYears: AcademicYear[];
  submitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function StudentCohortModal({
  open,
  editingStudent,
  form,
  setForm,
  unassignedStudentUsers,
  programs,
  departments,
  academicYears,
  submitting,
  onClose,
  onSubmit,
}: StudentCohortModalProps) {
  if (!open) return null;

  const scopedDepts = form.programId
    ? departments.filter((d) => d.programId === Number(form.programId))
    : departments;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 text-slate-900 max-w-lg w-full rounded-2xl shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-blue-600" />
              {editingStudent ? "Edit Student Academic Record" : "Register Student Record"}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {editingStudent
                ? "Updating placement preserves all historical course enrollments."
                : "Assign a student account to a Degree Program, Department, Academic Year, Year Level, and Section."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {!editingStudent ? (
            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                Student User Account (ROLE_STUDENT)
              </label>
              {unassignedStudentUsers.length === 0 ? (
                <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                  No unassigned student user accounts remain. Create a user with role Student in User
                  Management first.
                </div>
              ) : (
                <select
                  value={form.userId || ""}
                  onChange={(e) => {
                    const uid = Number(e.target.value);
                    setForm((prev) => ({
                      ...prev,
                      userId: uid,
                      registrationNumber: uid ? `STU-${String(uid).padStart(4, "0")}` : "",
                    }));
                  }}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">-- Select Student Account --</option>
                  {unassignedStudentUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.firstName} {u.lastName} ({u.email})
                    </option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs">
              <span className="font-semibold text-slate-900">{editingStudent.userFullName}</span>
              <span className="text-slate-500 ml-2 font-mono">{editingStudent.userEmail}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                Student ID / Reg No
              </label>
              <Input
                value={form.registrationNumber}
                onChange={(e) =>
                  setForm({ ...form, registrationNumber: e.target.value.toUpperCase() })
                }
                placeholder="e.g. CS001"
                className="bg-white border-slate-300 font-mono uppercase"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                Section
              </label>
              <Input
                value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value.toUpperCase() })}
                placeholder="e.g. A"
                maxLength={20}
                className="bg-white border-slate-300 uppercase"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                Degree Program
              </label>
              <select
                value={form.programId}
                onChange={(e) => {
                  const pid = e.target.value ? Number(e.target.value) : "";
                  const firstDept = pid
                    ? departments.find((d) => d.programId === pid)?.id || ""
                    : "";
                  setForm({ ...form, programId: pid, departmentId: firstDept });
                }}
                className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Select Program</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                Department
              </label>
              <select
                value={form.departmentId}
                onChange={(e) =>
                  setForm({
                    ...form,
                    departmentId: e.target.value ? Number(e.target.value) : "",
                  })
                }
                className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                Admission Academic Year
              </label>
              <select
                value={form.admissionAcademicYearId}
                onChange={(e) =>
                  setForm({
                    ...form,
                    admissionAcademicYearId: e.target.value ? Number(e.target.value) : "",
                  })
                }
                className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Same as Current Year</option>
                {academicYears.map((ay) => (
                  <option key={ay.id} value={ay.id}>
                    {ay.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase mb-1 block">
                Current Academic Year
              </label>
              <select
                value={form.academicYearId}
                onChange={(e) =>
                  setForm({
                    ...form,
                    academicYearId: e.target.value ? Number(e.target.value) : "",
                  })
                }
                className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                Current Year Level
              </label>
              <select
                value={form.yearOfStudy}
                onChange={(e) => setForm({ ...form, yearOfStudy: Number(e.target.value) })}
                className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                Academic Status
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
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || (!editingStudent && !form.userId)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            >
              {submitting
                ? "Saving..."
                : editingStudent
                  ? "Save Student Record"
                  : "Register Student"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
