"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";

export const ACADEMIC_LIST_PAGE_SIZE = 5;

export function paginateItems<T>(
  items: T[],
  requestedPage: number,
  pageSize = ACADEMIC_LIST_PAGE_SIZE
): {
  items: T[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
} {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, requestedPage), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  return {
    items: items.slice(startIndex, endIndex),
    currentPage,
    totalPages,
    totalItems,
    startIndex,
    endIndex,
  };
}

export function ListPagination({
  currentPage,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  onPageChange,
  compact = false,
}: {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  onPageChange: (page: number) => void;
  compact?: boolean;
}) {
  if (totalItems === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-500">
      <span>
        Showing{" "}
        <strong className="text-slate-800">
          {startIndex + 1}&ndash;{endIndex}
        </strong>{" "}
        of <strong className="text-slate-800">{totalItems}</strong>
      </span>

      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="h-7 px-2 text-xs border-slate-200 bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-40"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          {!compact && <span className="ml-0.5">Prev</span>}
        </Button>

        <span className="px-2 font-semibold text-slate-700">
          {currentPage} / {totalPages}
        </span>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="h-7 px-2 text-xs border-slate-200 bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-40"
        >
          {!compact && <span className="mr-0.5">Next</span>}
          <ChevronRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}

export function FullScreenToggleButton({
  isFullScreen,
  onToggle,
  title,
}: {
  isFullScreen: boolean;
  onToggle: () => void;
  title?: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      title={title || (isFullScreen ? "Exit Full Screen" : "Open Full Screen")}
      onClick={onToggle}
      className="h-8 px-2.5 text-xs bg-white border-slate-200 text-slate-600 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 gap-1.5 shrink-0"
    >
      {isFullScreen ? (
        <>
          <Minimize2 className="w-3.5 h-3.5" />
          Back to Hub
        </>
      ) : (
        <>
          <Maximize2 className="w-3.5 h-3.5" />
          Full Screen
        </>
      )}
    </Button>
  );
}
