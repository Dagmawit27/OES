"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { academicApi } from "@/lib/api/academic";
import {
  BulkEnrollmentResult,
  CourseOffering,
  EligibleStudent,
} from "@/types/academic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

interface ReviewCohortEnrollmentModalProps {
  open: boolean;
  offering: CourseOffering | null;
  onClose: () => void;
  onConfirmed: () => Promise<void> | void;
}

export function ReviewCohortEnrollmentModal({
  open,
  offering,
  onClose,
  onConfirmed,
}: ReviewCohortEnrollmentModalProps) {
  const [eligible, setEligible] = useState<EligibleStudent[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [includeCrossDept, setIncludeCrossDept] = useState(false);
  const [includeAllSections, setIncludeAllSections] = useState(false);
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"recommended" | "all">("all");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [reason, setReason] = useState("");
  const [result, setResult] = useState<BulkEnrollmentResult | null>(null);

  const loadEligible = useCallback(async () => {
    if (!offering) return;
    try {
      setLoading(true);
      setResult(null);
      const res = await academicApi.getEligibleStudents(
        offering.id,
        includeCrossDept,
        includeAllSections
      );
      const rows = res.data || [];
      setEligible(rows);

      // Automatically pre-select exact cohort matches that aren't already enrolled
      const autoSelected = new Set<number>();
      for (const st of rows) {
        if (st.recommendedSelected && !st.alreadyEnrolled) {
          autoSelected.add(st.studentId);
        }
      }
      setSelectedIds(autoSelected);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to identify eligible students";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [offering, includeCrossDept, includeAllSections]);

  useEffect(() => {
    if (open && offering) {
      setSearch("");
      setReason("");
      setIncludeAllSections(false);
      setIncludeCrossDept(false);
    }
  }, [open, offering?.id]);

  useEffect(() => {
    if (open && offering) {
      loadEligible();
    }
  }, [open, offering, loadEligible]);

  const displayedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return eligible.filter((st) => {
      if (filterMode === "recommended" && !st.recommendedSelected) {
        return false;
      }
      if (!q) return true;
      return (
        st.registrationNumber.toLowerCase().includes(q) ||
        st.fullName.toLowerCase().includes(q) ||
        st.email.toLowerCase().includes(q) ||
        (st.departmentName && st.departmentName.toLowerCase().includes(q)) ||
        (st.section && st.section.toLowerCase().includes(q))
      );
    });
  }, [eligible, filterMode, search]);

  const selectableDisplayed = useMemo(
    () => displayedRows.filter((st) => !st.alreadyEnrolled && st.isActive),
    [displayedRows]
  );

  const hasCrossDeptSelected = useMemo(() => {
    return eligible.some(
      (st) => selectedIds.has(st.studentId) && (!st.matchesProgram || !st.matchesDepartment)
    );
  }, [eligible, selectedIds]);

  const toggleRow = (studentId: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
      } else {
        next.add(studentId);
      }
      return next;
    });
  };

  const toggleAllVisible = () => {
    const allSelected =
      selectableDisplayed.length > 0 &&
      selectableDisplayed.every((st) => selectedIds.has(st.studentId));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        selectableDisplayed.forEach((st) => next.delete(st.studentId));
      } else {
        selectableDisplayed.forEach((st) => next.add(st.studentId));
      }
      return next;
    });
  };

  const selectRecommendedOnly = () => {
    const next = new Set<number>();
    eligible.forEach((st) => {
      if (st.recommendedSelected && !st.alreadyEnrolled) {
        next.add(st.studentId);
      }
    });
    setSelectedIds(next);
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offering || selectedIds.size === 0) return;

    if (hasCrossDeptSelected && !reason.trim()) {
      toast.error("Please enter an authorization reason for cross-department/program students");
      return;
    }

    try {
      setSubmitting(true);
      const res = await academicApi.confirmBulkEnrollment({
        courseOfferingId: offering.id,
        studentIds: Array.from(selectedIds),
        enrollmentSource: hasCrossDeptSelected ? "MANUAL" : "AUTOMATIC_REVIEW",
        allowCrossDepartment: includeCrossDept || hasCrossDeptSelected,
        reason: reason.trim() || "Cohort review confirmation",
      });

      setResult(res.data);
      if (res.data.enrolledCount > 0) {
        toast.success(
          `Confirmed ${res.data.enrolledCount} student enrollment${
            res.data.enrolledCount === 1 ? "" : "s"
          }`
        );
      } else if (res.data.failedCount > 0) {
        toast.warning("Some selected students could not be enrolled; review summary below");
      }
      await onConfirmed();
      await loadEligible();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Bulk enrollment confirmation failed";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!open || !offering) return null;

  const recommendedCount = eligible.filter((st) => st.recommendedSelected).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 text-slate-900 max-w-4xl w-full rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 bg-white flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-mono text-xs font-bold">
                {offering.courseCode}
              </span>
              <h3 className="text-lg font-bold text-slate-900">
                Review &amp; Confirm Course Assignment Enrollment
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {offering.courseName} &bull; {offering.programCode || offering.programName || "Program"} &bull;{" "}
              {offering.academicYearName ? `${offering.academicYearName} · ` : ""}
              {offering.semesterName} &bull;{" "}
              {offering.studentYearLevel ? `Year ${offering.studentYearLevel}` : "All Years"} &bull;{" "}
              {offering.section === "ALL" ? "All Sections" : `Section ${offering.section}`} &bull; Instructor:{" "}
              <strong>{offering.instructorName}</strong>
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

        {/* Body */}
        <form onSubmit={handleConfirm} className="flex-1 overflow-y-auto p-6 space-y-4 bg-white">
          {/* Summary Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Current Enrolled</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">
                {offering.enrolledStudentsCount || 0} / {offering.maxStudents}
              </p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold text-blue-700 uppercase">Cohort Matches</p>
              <p className="text-lg font-bold text-blue-700 mt-0.5">{recommendedCount}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Selected to Confirm</p>
              <p className="text-lg font-bold text-blue-700 mt-0.5">{selectedIds.size}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Seats Remaining</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">
                {Math.max(0, (offering.maxStudents || 0) - (offering.enrolledStudentsCount || 0))}
              </p>
            </div>
          </div>

          {/* Filter & Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ID, name, section..."
                  className="pl-8 h-8 text-xs bg-white border-slate-200"
                />
              </div>

              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setFilterMode("all")}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    filterMode === "all"
                      ? "bg-white text-blue-700 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  All ({eligible.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode("recommended")}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    filterMode === "recommended"
                      ? "bg-white text-blue-700 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Cohort Match ({recommendedCount})
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 bg-blue-50/70 border border-blue-200 rounded-lg px-2.5 py-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAllSections}
                  onChange={(e) => setIncludeAllSections(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>All Sections</span>
              </label>

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeCrossDept}
                  onChange={(e) => setIncludeCrossDept(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Cross-Dept / Other Years</span>
              </label>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={selectRecommendedOnly}
                className="h-8 text-xs border-blue-200 text-blue-700 hover:bg-blue-50"
              >
                Select Cohort Matches
              </Button>
            </div>
          </div>

          {/* Eligible Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
            <div className="max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider sticky top-0 z-10">
                  <tr>
                    <th className="py-2.5 px-3 w-10">
                      <input
                        type="checkbox"
                        checked={
                          selectableDisplayed.length > 0 &&
                          selectableDisplayed.every((st) => selectedIds.has(st.studentId))
                        }
                        onChange={toggleAllVisible}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        aria-label="Select all visible students"
                      />
                    </th>
                    <th className="py-2.5 px-3">Student ID</th>
                    <th className="py-2.5 px-3">Student Name</th>
                    <th className="py-2.5 px-3">Program &amp; Dept</th>
                    <th className="py-2.5 px-3">Year &amp; Sec</th>
                    <th className="py-2.5 px-3">Eligibility Check</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        Scanning eligible student cohorts...
                      </td>
                    </tr>
                  ) : displayedRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-500">
                        No students found for this filter. Register students first or enable
                        Cross-Department Electives.
                      </td>
                    </tr>
                  ) : (
                    displayedRows.map((st) => {
                      const isDisabled = st.alreadyEnrolled || !st.isActive;
                      const isChecked = selectedIds.has(st.studentId);
                      const isCrossDept = !st.matchesProgram || !st.matchesDepartment;

                      return (
                        <tr
                          key={st.studentId}
                          onClick={() => !isDisabled && toggleRow(st.studentId)}
                          className={`transition-colors ${
                            isDisabled
                              ? "bg-slate-50/70 text-slate-400 cursor-not-allowed"
                              : isChecked
                                ? "bg-blue-50/50 hover:bg-blue-50 cursor-pointer"
                                : "hover:bg-slate-50 cursor-pointer"
                          }`}
                        >
                          <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              disabled={isDisabled}
                              checked={isChecked}
                              onChange={() => toggleRow(st.studentId)}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer disabled:opacity-40"
                            />
                          </td>
                          <td className="py-2.5 px-3 font-mono font-semibold text-blue-700">
                            {st.registrationNumber}
                          </td>
                          <td className="py-2.5 px-3">
                            <p className="font-semibold text-slate-900">{st.fullName}</p>
                            <p className="text-[11px] text-slate-500">{st.email}</p>
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">
                            <span className="font-semibold">{st.programCode}</span>
                            {st.departmentName ? ` · ${st.departmentName}` : ""}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">
                            Year {st.yearOfStudy} · Sec {st.section || "A"}
                            {st.academicYearName ? (
                              <span className="block text-[10px] text-slate-400">
                                {st.academicYearName}
                              </span>
                            ) : null}
                          </td>
                          <td className="py-2.5 px-3">
                            {st.alreadyEnrolled ? (
                              <Badge variant="success">Already Enrolled</Badge>
                            ) : st.previousStatus === "DROPPED" ? (
                              <Badge variant="secondary">Previously Deactivated</Badge>
                            ) : st.recommendedSelected ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                                <CheckCircle2 className="w-3 h-3" />
                                Cohort Match
                              </span>
                            ) : isCrossDept ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                <ShieldAlert className="w-3 h-3" />
                                Cross-Dept Elective
                              </span>
                            ) : (
                              <Badge variant="secondary">
                                {!st.matchesSection
                                  ? `Sec ${st.section || "A"} ≠ ${offering.section}`
                                  : !st.matchesYearLevel
                                    ? `Year ${st.yearOfStudy}`
                                    : "Manual Review"}
                              </Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Authorization / Exception Reason */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 uppercase block">
              Enrollment Note / Authorization Reason{" "}
              {hasCrossDeptSelected && <span className="text-rose-600">* (Required for Cross-Dept)</span>}
            </label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                hasCrossDeptSelected
                  ? "Enter approval reference for cross-department elective..."
                  : "Optional note (e.g., Cohort review confirmed for Semester 1)"
              }
              className="bg-white border-slate-300 text-xs"
            />
          </div>

          {/* Bulk Result Feedback */}
          {result && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 text-xs space-y-2 animate-in fade-in duration-200">
              <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                <Users className="w-4 h-4 text-blue-600" />
                <span>Batch Confirmation Summary:</span>
                <Badge variant="success">Enrolled: {result.enrolledCount}</Badge>
                <Badge variant="secondary">Skipped: {result.skippedCount}</Badge>
                {result.failedCount > 0 && (
                  <Badge variant="destructive">Failed: {result.failedCount}</Badge>
                )}
              </div>
              {result.messages.length > 0 && (
                <ul className="list-disc pl-5 text-slate-600 space-y-0.5">
                  {result.messages.map((m, idx) => (
                    <li key={idx}>{m}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button
              type="submit"
              disabled={submitting || selectedIds.size === 0}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-1.5 transition-all"
            >
              <UserCheck className="w-4 h-4" />
              {submitting
                ? "Confirming..."
                : `Confirm Enrollment (${selectedIds.size})`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
