"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthContext";
import { useSidebar } from "./SidebarContext";
import { cn } from "@/lib/utils";
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  Building2,
  BookOpen,
  CalendarClock,
  Clock,
  FileSpreadsheet,
  Award,
  LogOut,
  CheckCircle2,
  ClipboardCheck,
  ChevronDown,
  ChevronRight,
  UserCheck,
} from "lucide-react";

interface NavChild {
  label: string;
  href: string;
  roleQuery: string;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  group?: string;
  children?: NavChild[];
}

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { isCollapsed, toggleCollapse } = useSidebar();
  const [openDropdown, setOpenDropdown] = useState<string | null>(
    pathname.startsWith("/admin/users") ? "/admin/users" : null
  );
  const [activeUserRoleQuery, setActiveUserRoleQuery] = useState<string>("ROLE_STUDENT");

  useEffect(() => {
    const syncFromUrl = () => {
      if (typeof window !== "undefined") {
        const role = new URLSearchParams(window.location.search).get("role");
        if (role === "ROLE_STUDENT" || role === "ROLE_INSTRUCTOR") {
          setActiveUserRoleQuery(role);
        }
      }
    };
    const handleRoleEvent = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail === "ROLE_STUDENT" || custom.detail === "ROLE_INSTRUCTOR") {
        setActiveUserRoleQuery(custom.detail);
      }
    };
    syncFromUrl();
    if (pathname.startsWith("/admin/users")) {
      setOpenDropdown("/admin/users");
    }
    window.addEventListener("oes-users-role-change", handleRoleEvent);
    return () => window.removeEventListener("oes-users-role-change", handleRoleEvent);
  }, [pathname]);

  if (!user) return null;

  const isRole = (role: string) => user.roles.includes(role as never);

  const adminNav: NavItem[] = [
    { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard, group: "Overview" },
    { label: "Degree Programs & Hub", href: "/admin/academic", icon: GraduationCap, group: "Academic Structure" },
    { label: "Departments", href: "/admin/departments", icon: Building2, group: "Department & Courses" },
    { label: "Course Catalog", href: "/admin/courses", icon: BookOpen, group: "Department & Courses" },
    { label: "Students", href: "/admin/students", icon: GraduationCap, group: "People & Enrollment" },
    { label: "Instructors", href: "/admin/instructors", icon: BookOpen, group: "People & Enrollment" },
    {
      label: "User Accounts",
      href: "/admin/users",
      icon: Users,
      group: "People & Enrollment",
      children: [
        { label: "Student", href: "/admin/users?role=ROLE_STUDENT", roleQuery: "ROLE_STUDENT" },
        { label: "Instructor", href: "/admin/users?role=ROLE_INSTRUCTOR", roleQuery: "ROLE_INSTRUCTOR" },
      ],
    },
    { label: "Institutional Results", href: "/admin/results", icon: Award, group: "Governance & Results" },
  ];

  const officerNav: NavItem[] = [
    { label: "Dashboard", href: "/exam-officer/dashboard", icon: LayoutDashboard },
    { label: "Course Assignments", href: "/exam-officer/academic", icon: BookOpen },
    { label: "Exam Approvals", href: "/exam-officer/approvals", icon: ClipboardCheck },
    { label: "Exam Scheduling", href: "/exam-officer/scheduling", icon: CalendarClock },
    { label: "Live Monitoring", href: "/exam-officer/monitoring", icon: Clock },
    { label: "Grading Review", href: "/exam-officer/grading-review", icon: CheckCircle2 },
  ];

  const instructorNav: NavItem[] = [
    { label: "Dashboard", href: "/instructor/dashboard", icon: LayoutDashboard },
    { label: "My Course Assignments", href: "/instructor/courses", icon: BookOpen },
    { label: "Examinations", href: "/instructor/examinations", icon: FileSpreadsheet },
    { label: "Submissions", href: "/instructor/submissions", icon: ClipboardCheck },
    { label: "Manual Grading", href: "/instructor/grading", icon: CheckCircle2 },
    { label: "Course Results", href: "/instructor/results", icon: Award },
  ];

  const studentNav: NavItem[] = [
    { label: "My Courses", href: "/student/courses", icon: BookOpen },
    { label: "Available Exams", href: "/student/examinations", icon: FileSpreadsheet },
    { label: "Exam Schedule", href: "/student/schedule", icon: CalendarClock },
    { label: "Academic Profile", href: "/student/profile", icon: GraduationCap },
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

  return (
    <aside
      className={cn(
        "relative bg-white text-slate-700 flex flex-col h-screen sticky top-0 border-r border-slate-200/90 shadow-xs select-none transition-all duration-300 ease-in-out shrink-0 z-30",
        isCollapsed ? "w-20" : "w-64"
      )}
    >
      {/* Brand Header */}
      <div
        className={cn(
          "h-16 flex items-center border-b border-slate-100 bg-white gap-3 transition-all",
          isCollapsed ? "px-4 justify-center" : "px-5"
        )}
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-sky-500/20 shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          {!isCollapsed && (
            <div className="truncate animate-in fade-in duration-200">
              <span className="font-bold text-base text-slate-900 tracking-tight leading-tight block">
                College OES
              </span>
              <span className="text-xs text-sky-600 font-semibold">{roleTitle}</span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1 scrollbar-thin bg-white">
        {!isCollapsed && !currentNav.some((i) => i.group) && (
          <div className="px-3 pb-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider animate-in fade-in duration-200">
            Navigation
          </div>
        )}
        {currentNav.map((item, idx) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const prevGroup = idx > 0 ? currentNav[idx - 1].group : undefined;
          const showGroupHeader = !isCollapsed && item.group && item.group !== prevGroup;
          const hasChildren = Boolean(item.children && item.children.length > 0);
          const isExpanded = openDropdown === item.href;

          return (
            <React.Fragment key={item.href}>
              {showGroupHeader && (
                <div className="px-3 pt-3 pb-1 first:pt-0 text-[10px] font-bold text-slate-400 uppercase tracking-wider animate-in fade-in duration-200">
                  {item.group}
                </div>
              )}
              {hasChildren ? (
                <div className="space-y-1">
                  <button
                    type="button"
                    title={isCollapsed ? item.label : undefined}
                    onClick={() => {
                      if (isCollapsed) {
                        toggleCollapse();
                        setOpenDropdown(item.href);
                      } else {
                        setOpenDropdown((prev) => (prev === item.href ? null : item.href));
                      }
                    }}
                    className={cn(
                      "w-full flex items-center rounded-lg text-sm font-medium transition-all duration-150 group cursor-pointer",
                      isCollapsed
                        ? "justify-center px-0 py-2.5"
                        : "justify-between px-3 py-2.5",
                      isActive
                        ? "bg-blue-50 text-blue-700 font-semibold border-l-4 border-blue-600 shadow-xs"
                        : "text-slate-600 hover:bg-blue-50/70 hover:text-blue-700"
                    )}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={cn(
                          "w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-110",
                          isActive ? "text-blue-600" : "text-slate-400 group-hover:text-blue-600"
                        )}
                      />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {!isCollapsed &&
                      (isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ))}
                  </button>

                  {!isCollapsed && isExpanded && item.children && (
                    <div className="ml-5 pl-3 border-l-2 border-blue-100 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150">
                      {item.children.map((child) => {
                        const childActive = isActive && activeUserRoleQuery === child.roleQuery;
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setActiveUserRoleQuery(child.roleQuery)}
                            className={cn(
                              "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                              childActive
                                ? "bg-blue-600 text-white shadow-2xs font-semibold"
                                : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                            )}
                          >
                            <UserCheck className={cn("w-3.5 h-3.5", childActive ? "text-white" : "text-blue-500")} />
                            <span>{child.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  href={item.href}
                  title={isCollapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center rounded-lg text-sm font-medium transition-all duration-150 group",
                    isCollapsed
                      ? "justify-center px-0 py-2.5"
                      : "gap-3 px-3 py-2.5",
                    isActive
                      ? "bg-blue-50 text-blue-700 font-semibold border-l-4 border-blue-600 shadow-xs"
                      : "text-slate-600 hover:bg-blue-50/70 hover:text-blue-700"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-110",
                      isActive ? "text-blue-600" : "text-slate-400 group-hover:text-blue-600"
                    )}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </Link>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* User Footer Profile */}
      <div
        className={cn(
          "p-3 border-t border-slate-100 bg-slate-50/60 flex items-center gap-3 transition-all",
          isCollapsed ? "flex-col justify-center" : "justify-between"
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-sky-100 border border-sky-200 text-sky-700 flex items-center justify-center text-xs font-bold shrink-0">
            {user.firstName?.charAt(0)}
            {user.lastName?.charAt(0)}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1 truncate animate-in fade-in duration-200">
              <div className="text-sm font-semibold text-slate-800 truncate">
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
          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
