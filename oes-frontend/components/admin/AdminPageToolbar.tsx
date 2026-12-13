"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Table as TableIcon,
  Kanban,
  List,
  Search,
  SlidersHorizontal,
  MoreHorizontal,
  Download,
  ChevronDown,
  ChevronRight,
  Printer,
  Check,
  X,
} from "lucide-react";

interface AdminPageToolbarProps {
  title: string;
  subtitle: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  viewMode?: "table" | "board" | "list";
  onViewModeChange?: (mode: "table" | "board" | "list") => void;
  primaryActionLabel: string;
  onPrimaryAction: () => void;
  onExport?: () => void;
  extraActions?: React.ReactNode;
  filterChips?: React.ReactNode;
}

export function AdminPageToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  viewMode = "table",
  onViewModeChange,
  primaryActionLabel,
  onPrimaryAction,
  onExport,
  extraActions,
  filterChips,
}: AdminPageToolbarProps) {
  const [showFilters, setShowFilters] = useState(true);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showViewSubmenu, setShowViewSubmenu] = useState(false);

  const viewOptions: Array<{
    key: "table" | "list" | "board";
    label: string;
    icon: React.ReactNode;
  }> = [
    { key: "table", label: "Table", icon: <TableIcon className="w-3.5 h-3.5" /> },
    { key: "list", label: "List", icon: <List className="w-3.5 h-3.5" /> },
    { key: "board", label: "Board", icon: <Kanban className="w-3.5 h-3.5" /> },
  ];

  const closeMenus = () => {
    setShowMoreMenu(false);
    setShowViewSubmenu(false);
  };

  return (
    <div className="space-y-4">
      {/* Primary Toolbar Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
        {/* Left: Search Input */}
        <div className="relative flex items-center w-full md:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-8 w-full pl-8 pr-7 text-xs rounded-lg border border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-2xs"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Right: Contextual Actions, 3-dot Menu & Primary Action */}
        <div className="flex items-center flex-wrap gap-2 self-end md:self-auto">
          {/* Contextual Corner Actions (Edit / Deactivate) */}
          {extraActions}

          {/* 3-dot Options Menu (collapses on mouse leave) */}
          <div
            className="relative"
            onMouseEnter={() => setShowMoreMenu(true)}
            onMouseLeave={closeMenus}
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="More options"
              onClick={() => {
                setShowMoreMenu((prev) => !prev);
                setShowViewSubmenu(false);
              }}
              className="h-8 w-8 p-0 text-slate-600 border-slate-200 hover:bg-slate-50 shadow-2xs"
            >
              <MoreHorizontal className="w-4 h-4" />
            </Button>

            {showMoreMenu && (
              <div className="absolute right-0 top-full pt-1.5 z-30">
                <div className="w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 text-xs text-slate-700 animate-in fade-in zoom-in-95 duration-150">
                  {/* View -> Submenu Trigger */}
                  <div
                    className="relative"
                    onMouseEnter={() => setShowViewSubmenu(true)}
                    onMouseLeave={() => setShowViewSubmenu(false)}
                  >
                    <button
                      type="button"
                      onClick={() => setShowViewSubmenu((prev) => !prev)}
                      className={`w-full text-left px-3 py-2 flex items-center justify-between transition-colors ${
                        showViewSubmenu
                          ? "bg-blue-50/70 text-blue-700 font-medium"
                          : "hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <TableIcon className="w-3.5 h-3.5 text-slate-500" />
                        View
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>

                    {/* View Flyout Submenu (Table / List / Board) */}
                    {showViewSubmenu && (
                      <div className="absolute right-full top-0 pr-1.5 z-40">
                        <div className="w-36 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 text-xs text-slate-700 animate-in fade-in zoom-in-95 duration-150">
                          {viewOptions.map((option) => {
                            const active = viewMode === option.key;
                            return (
                              <button
                                key={option.key}
                                type="button"
                                onClick={() => {
                                  onViewModeChange?.(option.key);
                                  closeMenus();
                                }}
                                className={`w-full text-left px-3 py-2 flex items-center justify-between transition-colors ${
                                  active
                                    ? "bg-blue-50 text-blue-700 font-semibold"
                                    : "hover:bg-slate-50 text-slate-700"
                                }`}
                              >
                                <span className="flex items-center gap-2">
                                  <span className={active ? "text-blue-600" : "text-slate-500"}>
                                    {option.icon}
                                  </span>
                                  {option.label}
                                </span>
                                {active && <Check className="w-3.5 h-3.5 text-blue-600" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {filterChips && (
                    <button
                      type="button"
                      onMouseEnter={() => setShowViewSubmenu(false)}
                      onClick={() => {
                        setShowFilters((prev) => !prev);
                        closeMenus();
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                      {showFilters ? "Hide Filters" : "Show Filters"}
                    </button>
                  )}

                  {onExport && (
                    <button
                      type="button"
                      onMouseEnter={() => setShowViewSubmenu(false)}
                      onClick={() => {
                        onExport();
                        closeMenus();
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-500" />
                      Export CSV
                    </button>
                  )}

                  <button
                    type="button"
                    onMouseEnter={() => setShowViewSubmenu(false)}
                    onClick={() => {
                      window.print();
                      closeMenus();
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    Print View
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Primary Action Button (e.g. Add User ▾) */}
          <Button
            type="button"
            size="sm"
            onClick={onPrimaryAction}
            className="h-8 px-3 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white gap-1 shadow-sm"
          >
            {primaryActionLabel}
            <ChevronDown className="w-3.5 h-3.5 ml-0.5 opacity-80" />
          </Button>
        </div>
      </div>

      {/* Filter Row */}
      {filterChips && showFilters && (
        <div className="flex items-center flex-wrap gap-2 pt-1">
          {filterChips}
        </div>
      )}
    </div>
  );
}
