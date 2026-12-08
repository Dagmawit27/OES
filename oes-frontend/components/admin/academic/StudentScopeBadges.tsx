"use client";

import React from "react";
import { CourseOffering, Department, Program, Semester } from "@/types/academic";
import { BookOpen, Building2, Calendar, GraduationCap } from "lucide-react";

export function StudentScopeBadges({
  program,
  semester,
  department,
  offering,
}: {
  program: Program | null;
  semester: Semester | null;
  department?: Department | null;
  offering: CourseOffering | null;
}) {
  if (!program) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 mt-2">
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-blue-50 text-blue-800 border border-blue-200/80">
        <GraduationCap className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        <span className="text-blue-600 font-semibold">Degree Program:</span>
        <span className="font-semibold text-slate-900">
          {program.code} — {program.name}
        </span>
      </span>

      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-50 text-slate-700 border border-slate-200">
        <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        <span className="text-slate-500 font-semibold">Year &amp; Semester:</span>
        <span className="font-semibold text-slate-900">
          {semester
            ? `${semester.academicYearName ? `${semester.academicYearName} · ` : ""}${semester.name}`
            : "None Selected"}
        </span>
      </span>

      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-50 text-slate-700 border border-slate-200">
        <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        <span className="text-slate-500 font-semibold">Department:</span>
        <span className="font-semibold text-slate-900">
          {department ? `${department.code} — ${department.name}` : "None Selected"}
        </span>
      </span>

      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-50 text-slate-700 border border-slate-200">
        <BookOpen className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        <span className="text-slate-500 font-semibold">Selected Course:</span>
        <span className="font-semibold text-slate-900">
          {offering
            ? `${offering.courseCode} — ${offering.courseName} (Sec ${offering.section})`
            : "None Selected"}
        </span>
      </span>
    </div>
  );
}
