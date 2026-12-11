"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthContext";
import { useSidebar } from "./SidebarContext";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  Building2,
  BookOpen,
  GraduationCap,
  FileSpreadsheet,
  ClipboardCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  Award,
  LogOut,
  UserCheck,
  Briefcase,
  FileQuestion,
  Bell,
  UserRoundCheck,
  X,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  group?: string;
}

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { isCollapsed, mobileOpen, setMobileOpen } = useSidebar();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  if (!user) return null;

  const isRole = (role: string) => user.roles.includes(role as never);

  const adminNav: NavItem[] = [
    { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard, group: "Overview" },
    { label: "Departments", href: "/admin/departments", icon: Building2, group: "Academic Structure" },
    { label: "Degree Programs & Hub", href: "/admin/academic", icon: GraduationCap, group: "Academic Structure" },
    { label: "Course Catalog", href: "/admin/courses", icon: BookOpen, group: "Courses & Assignments" },
    { label: "Course Assignments", href: "/admin/enrollments", icon: UserCheck, group: "Courses & Assignments" },
    { label: "Students", href: "/admin/students", icon: GraduationCap, group: "People & Enrollment" },
    { label: "Instructors", href: "/admin/instructors", icon: Briefcase, group: "People & Enrollment" },
    { label: "User Accounts", href: "/admin/users", icon: Users, group: "People & Enrollment" },
    { label: "Institutional Results", href: "/admin/results", icon: Award, group: "Governance & Results" },
  ];

  const officerNav: NavItem[] = [
    { label: "Dashboard", href: "/exam-officer/dashboard", icon: LayoutDashboard, group: "Overview" },
    { label: "Course Assignments", href: "/exam-officer/academic", icon: BookOpen, group: "Academic Scope" },
    { label: "Eligible Students", href: "/exam-officer/eligibility", icon: UserRoundCheck, group: "Academic Scope" },
    { label: "Exam Approvals", href: "/exam-officer/approvals", icon: ClipboardCheck, group: "Examinations" },
    { label: "Exam Scheduling", href: "/exam-officer/scheduling", icon: CalendarClock, group: "Examinations" },
    { label: "Live Monitoring", href: "/exam-officer/monitoring", icon: Clock, group: "Examinations" },
    { label: "Grading Review", href: "/exam-officer/grading-review", icon: CheckCircle2, group: "Results" },
    { label: "Exam Results", href: "/exam-officer/results", icon: Award, group: "Results" },
  ];

  const instructorNav: NavItem[] = [
    { label: "Dashboard", href: "/instructor/dashboard", icon: LayoutDashboard, group: "Workspace" },
    { label: "My Course Assignments", href: "/instructor/courses", icon: BookOpen, group: "Teaching" },
    { label: "Question Bank", href: "/instructor/questions", icon: FileQuestion, group: "Assessment" },
    { label: "Examinations", href: "/instructor/examinations", icon: FileSpreadsheet, group: "Assessment" },
    { label: "Submissions", href: "/instructor/submissions", icon: ClipboardCheck, group: "Evaluation" },
    { label: "Manual Grading", href: "/instructor/grading", icon: CheckCircle2, group: "Evaluation" },
    { label: "Course Results", href: "/instructor/results", icon: Award, group: "Evaluation" },
  ];

  const studentNav: NavItem[] = [
    { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard, group: "Overview" },
    { label: "My Courses", href: "/student/courses", icon: BookOpen, group: "Academics" },
    { label: "Available Exams", href: "/student/examinations", icon: FileSpreadsheet, group: "Examinations" },
    { label: "Exam Schedule", href: "/student/schedule", icon: CalendarClock, group: "Examinations" },
    { label: "My Results", href: "/student/results", icon: Award, group: "Examinations" },
    { label: "Notifications", href: "/student/notifications", icon: Bell, group: "Account" },
    { label: "Academic Profile", href: "/student/profile", icon: GraduationCap, group: "Account" },
  ];

  let currentNav: NavItem[] = [];
  let roleTitle = "Portal";

  if (isRole("ROLE_ADMIN")) {
    currentNav = adminNav;
    roleTitle = "Administrator";
  } else if (isRole("ROLE_EXAM_OFFICER")) {
    currentNav = officerNav;
    roleTitle = "Exam Officer";
  } else if (isRole("ROLE_INSTRUCTOR")) {
    currentNav = instructorNav;
    roleTitle = "Instructor";
  } else if (isRole("ROLE_STUDENT")) {
    currentNav = studentNav;
    roleTitle = "Student";
  }

  const renderSidebarBody = (collapsed: boolean, isMobileDrawer: boolean) => (
    <>
      {/* Brand Header */}
      <div
        className={cn(
          "h-16 flex items-center justify-between border-b border-slate-200/80 bg-white transition-all shrink-0",
          collapsed ? "px-3 justify-center" : "px-5"
        )}
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-xs shrink-0">
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="12 2 2 7 12 12 22 7 12 2" />
              <polyline points="2 17 12 22 22 17" />
              <polyline points="2 12 12 17 22 12" />
            </svg>
          </div>
          {!collapsed && (
            <div className="truncate">
              <span className="font-bold text-sm tracking-tight text-slate-900 leading-tight block">
                EXAMORA
              </span>
              <span className="text-[11px] text-blue-600 font-semibold">{roleTitle}</span>
            </div>
          )}
        </div>
        {isMobileDrawer && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5 bg-white">
        {currentNav.map((item, idx) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const prevGroup = idx > 0 ? currentNav[idx - 1].group : undefined;
          const showGroupHeader = !collapsed && item.group && item.group !== prevGroup;

          return (
            <React.Fragment key={item.href}>
              {showGroupHeader && (
                <div className="px-3 pt-4 pb-1 first:pt-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {item.group}
                </div>
              )}
              <Link
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex items-center rounded-lg text-[13px] font-medium transition-all duration-150 group relative",
                  collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2",
                  isActive
                    ? "bg-blue-50/90 text-blue-700 font-semibold"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                )}
              >
                {isActive && !collapsed && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-blue-600" />
                )}
                <Icon
                  className={cn(
                    "w-4 h-4 shrink-0 transition-colors duration-150",
                    isActive ? "text-blue-600" : "text-slate-400 group-hover:text-slate-700"
                  )}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            </React.Fragment>
          );
        })}
      </div>

      {/* User Footer Profile */}
      <div
        className={cn(
          "p-3 border-t border-slate-200/80 bg-slate-50/70 flex items-center gap-3 shrink-0",
          collapsed ? "flex-col justify-center" : "justify-between"
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
            {user.firstName?.charAt(0)}
            {user.lastName?.charAt(0)}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1 truncate">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {user.firstName} {user.lastName}
              </div>
              <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => logout()}
          title="Sign out"
          aria-label="Sign out"
          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex relative bg-white text-slate-700 flex-col h-screen sticky top-0 border-r border-slate-200/90 select-none transition-[width] duration-200 ease-out shrink-0 z-30",
          isCollapsed ? "w-[72px]" : "w-64"
        )}
      >
        {renderSidebarBody(isCollapsed, false)}
      </aside>

      {/* Mobile / Tablet Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] animate-in fade-in duration-150"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-white h-full border-r border-slate-200 shadow-xl flex flex-col animate-in slide-in-from-left duration-200">
            {renderSidebarBody(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
