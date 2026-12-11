"use client";

import React from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { useSidebar } from "./SidebarContext";
import { Button } from "@/components/ui/button";
import { LogOut, ChevronLeft, ChevronRight, Menu } from "lucide-react";
import { NotificationBell } from "@/components/notifications/NotificationBell";

export function Topbar() {
  const { user, logout } = useAuth();
  const { isCollapsed, toggleCollapse, toggleMobileOpen } = useSidebar();

  if (!user) return null;

  const formatRoleName = (roles: string[]) => {
    if (roles.includes("ROLE_ADMIN")) return "Administrator";
    if (roles.includes("ROLE_EXAM_OFFICER")) return "Exam Officer";
    if (roles.includes("ROLE_INSTRUCTOR")) return "Instructor";
    if (roles.includes("ROLE_STUDENT")) return "Student";
    return "Workspace";
  };

  return (
    <header className="h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3">
        {/* Mobile Drawer Trigger */}
        <button
          type="button"
          onClick={toggleMobileOpen}
          aria-label="Open navigation menu"
          className="h-9 w-9 flex lg:hidden items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Desktop Sidebar Collapse Toggle */}
        <button
          type="button"
          onClick={toggleCollapse}
          aria-label={isCollapsed ? "Expand sidebar menu" : "Collapse sidebar menu"}
          title={isCollapsed ? "Expand sidebar menu" : "Collapse sidebar menu"}
          className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50/50 transition-all cursor-pointer"
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            {formatRoleName(user.roles)} Workspace
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <NotificationBell />

        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/90 text-sm">
          <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[11px] font-semibold">
            {user.firstName?.charAt(0)}
          </div>
          <span className="font-medium text-slate-800 text-xs sm:text-sm hidden sm:inline">
            {user.firstName} {user.lastName}
          </span>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => logout()}
          className="text-xs text-slate-600 hover:text-red-600 hover:border-red-200 h-8"
        >
          <LogOut className="w-3.5 h-3.5 sm:mr-1.5" />
          <span className="hidden sm:inline">Sign Out</span>
        </Button>
      </div>
    </header>
  );
}
