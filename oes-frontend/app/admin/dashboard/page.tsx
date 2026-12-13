"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { AdminDashboardStats, resultApi } from "@/lib/api/result";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  Users,
  ClipboardCheck,
  TrendingUp,
  Info,
  MoreVertical,
  ShieldAlert,
  CalendarClock,
  RefreshCw,
  AlertCircle,
  Sparkles,
} from "lucide-react";

const sparklineConfig = {
  value: {
    label: "Count",
    color: "#0f766e",
  },
} satisfies ChartConfig;

const registeredAttemptedConfig = {
  registered: {
    label: "Registered",
    color: "#94a3b8",
  },
  attempted: {
    label: "Attempted",
    color: "#0f766e",
  },
} satisfies ChartConfig;

const scoreDistConfig = {
  bandA: { label: "85–100%", color: "#0f766e" },
  bandB: { label: "70–84%", color: "#14b8a6" },
  bandC: { label: "55–69%", color: "#5eead4" },
  bandD: { label: "40–54%", color: "#2563eb" },
  bandE: { label: "Below 40%", color: "#ef4444" },
} satisfies ChartConfig;

export default function AdminDashboardPage() {
  const [monthsRange, setMonthsRange] = useState<6 | 12>(12);
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (months: 6 | 12) => {
    setLoading(true);
    setError(null);
    try {
      const res = await resultApi.getAdminDashboardStats(months);
      if (res.success && res.data) {
        setStats(res.data);
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr.response?.data?.message || "Failed to load live dashboard analytics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(monthsRange);
  }, [monthsRange, loadDashboard]);

  const topScoreDisplay =
    stats?.averageScorePercent !== null && stats?.averageScorePercent !== undefined
      ? `${stats.averageScorePercent.toFixed(0)}%`
      : "—";

  const hasAnyDistributionData = (stats?.gradedResultsCount || 0) > 0;
  const donutData = hasAnyDistributionData
    ? (stats?.scoreDistribution || []).filter((d) => d.count > 0)
    : [{ key: "empty", label: "No graded results", count: 1, percentage: 100, color: "#e2e8f0" }];

  return (
    <DashboardShell allowedRoles={["ROLE_ADMIN"]}>
      <div className="space-y-6 animate-in fade-in duration-200">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              {error}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => loadDashboard(monthsRange)}
              className="h-7 text-xs bg-white border-red-200 text-red-700"
            >
              Retry
            </Button>
          </div>
        )}

        {/* TOP ROW: 3 KPI CARDS WITH SHADCN MINI SPARKLINES */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1: Total Students */}
          <Card className="bg-white border-slate-200/90 rounded-2xl shadow-xs">
            <CardContent className="p-5">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-slate-400" />
                  Total Students
                </span>
                <span title="Central student records in PostgreSQL">
                  <Info className="w-3.5 h-3.5 text-slate-400" />
                </span>
              </div>

              <div className="mt-3 flex items-end justify-between gap-3">
                <div>
                  <div className="text-3xl font-bold tracking-tight text-slate-900">
                    {loading && !stats ? "—" : stats?.totalStudents.toLocaleString() ?? 0}
                  </div>
                  <p className="text-xs font-medium text-teal-700 mt-1">
                    {stats
                      ? `${stats.activeStudents} active · +${stats.newStudentsThisMonth} this month`
                      : "Loading student records..."}
                  </p>
                </div>

                <ChartContainer config={sparklineConfig} className="h-12 w-28 shrink-0">
                  <BarChart data={stats?.studentSparkline.slice(-7) || []}>
                    <Bar dataKey="value" fill="#0f766e" radius={[3, 3, 0, 0]} />
                    <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                  </BarChart>
                </ChartContainer>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Exams Taken */}
          <Card className="bg-white border-slate-200/90 rounded-2xl shadow-xs">
            <CardContent className="p-5">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 text-slate-400" />
                  Exams Taken
                </span>
                <span title="Total exam attempts recorded">
                  <Info className="w-3.5 h-3.5 text-slate-400" />
                </span>
              </div>

              <div className="mt-3 flex items-end justify-between gap-3">
                <div>
                  <div className="text-3xl font-bold tracking-tight text-slate-900">
                    {loading && !stats ? "—" : stats?.totalExamsTaken.toLocaleString() ?? 0}
                  </div>
                  <p className="text-xs font-medium text-slate-500 mt-1">
                    {stats
                      ? `${stats.activeAttemptsRightNow} active right now`
                      : "Loading live attempts..."}
                  </p>
                </div>

                <ChartContainer config={sparklineConfig} className="h-12 w-28 shrink-0">
                  <LineChart data={stats?.examsTakenSparkline.slice(-7) || []}>
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#0f766e"
                      strokeWidth={2}
                      dot={false}
                    />
                    <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                  </LineChart>
                </ChartContainer>
              </div>
            </CardContent>
          </Card>

          {/* Card 3: Average Score (Institutional Graded Marks %) */}
          <Card className="bg-white border-slate-200/90 rounded-2xl shadow-xs">
            <CardContent className="p-5">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-slate-400" />
                  Average Score
                </span>
                <span title="Earned marks / total marks across graded examinations (pending/NULL excluded)">
                  <Info className="w-3.5 h-3.5 text-slate-400" />
                </span>
              </div>

              <div className="mt-3 flex items-end justify-between gap-3">
                <div>
                  <div className="text-3xl font-bold tracking-tight text-slate-900">
                    {loading && !stats ? "—" : topScoreDisplay}
                  </div>
                  <p className="text-xs font-medium text-slate-500 mt-1">
                    {stats
                      ? `${stats.gradedResultsCount} graded · ${stats.pendingGradingCount} pending`
                      : "Loading grading summary..."}
                  </p>
                </div>

                <ChartContainer config={sparklineConfig} className="h-12 w-28 shrink-0">
                  <BarChart data={stats?.scoreSparkline.slice(-7) || []}>
                    <Bar dataKey="value" fill="#14b8a6" radius={[3, 3, 0, 0]} />
                    <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                  </BarChart>
                </ChartContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* MIDDLE ROW: REGISTERED VS ATTEMPTED AREA CHART (8 COLS) + DEPARTMENT PERFORMANCE (4 COLS) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <Card className="lg:col-span-8 bg-white border-slate-200/90 rounded-2xl shadow-xs flex flex-col">
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base font-bold text-slate-900">
                Registered vs Attempted
              </CardTitle>
              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setMonthsRange(6)}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    monthsRange === 6
                      ? "bg-teal-700 text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  6M
                </button>
                <button
                  type="button"
                  onClick={() => setMonthsRange(12)}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    monthsRange === 12
                      ? "bg-teal-700 text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  12M
                </button>
              </div>
            </CardHeader>

            <CardContent className="pt-2 flex-1">
              <ChartContainer config={registeredAttemptedConfig} className="h-[260px] w-full">
                <AreaChart
                  data={stats?.monthlyActivity || []}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="fillAttempted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0f766e" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0f766e" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="fillRegistered" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#94a3b8" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#64748b", fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={36}
                    allowDecimals={false}
                    tick={{ fill: "#64748b", fontSize: 11 }}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Area
                    type="monotone"
                    dataKey="registered"
                    stroke="#64748b"
                    strokeWidth={1.75}
                    fill="url(#fillRegistered)"
                  />
                  <Area
                    type="monotone"
                    dataKey="attempted"
                    stroke="#0f766e"
                    strokeWidth={2.25}
                    fill="url(#fillAttempted)"
                  />
                </AreaChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card className="lg:col-span-4 bg-white border-slate-200/90 rounded-2xl shadow-xs flex flex-col">
            <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base font-bold text-slate-900">
                Department Performance
              </CardTitle>
              <Link
                href="/admin/departments"
                aria-label="Manage Departments"
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <MoreVertical className="w-4 h-4" />
              </Link>
            </CardHeader>

            <CardContent className="flex-1 flex flex-col justify-between space-y-4">
              {loading && !stats ? (
                <div className="space-y-3 py-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-10 rounded-lg bg-slate-100 animate-pulse" />
                  ))}
                </div>
              ) : !stats || stats.departmentPerformance.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No departments created yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {stats.departmentPerformance.slice(0, 4).map((dept) => (
                    <div
                      key={dept.departmentId}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {dept.departmentName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {dept.studentCount} {dept.studentCount === 1 ? "student" : "students"} ·{" "}
                          {dept.examCount} {dept.examCount === 1 ? "exam" : "exams"}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-bold text-slate-900">
                          {dept.averageScorePercent !== null
                            ? `Avg: ${dept.averageScorePercent}%`
                            : "Avg: —"}
                        </p>
                        <p className="text-[11px] text-slate-400">Graded score</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-center text-xs font-semibold text-slate-700">
                College average score: {topScoreDisplay}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* BOTTOM ROW: SCORE BAND DISTRIBUTION DONUT (6 COLS) + SMART INSIGHTS (6 COLS) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <Card className="lg:col-span-6 bg-white border-slate-200/90 rounded-2xl shadow-xs">
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base font-bold text-slate-900">
                Score Band Distribution
              </CardTitle>
              <Link
                href="/admin/results"
                aria-label="Open Institutional Results"
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <MoreVertical className="w-4 h-4" />
              </Link>
            </CardHeader>

            <CardContent className="pt-2">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="relative w-48 h-48 shrink-0">
                  <ChartContainer config={scoreDistConfig} className="w-full h-full">
                    <PieChart>
                      <Pie
                        data={donutData}
                        dataKey="count"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={80}
                        paddingAngle={hasAnyDistributionData ? 2 : 0}
                        stroke="none"
                      >
                        {donutData.map((entry) => (
                          <Cell key={entry.key} fill={entry.color} />
                        ))}
                      </Pie>
                      {hasAnyDistributionData && <ChartTooltip content={<ChartTooltipContent />} />}
                    </PieChart>
                  </ChartContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-xl font-bold text-slate-900">
                      {(stats?.gradedResultsCount || 0).toLocaleString()}
                    </span>
                    <span className="text-[11px] text-slate-500 font-medium">Graded Results</span>
                  </div>
                </div>

                <div className="flex-1 w-full space-y-2.5 text-xs">
                  {(stats?.scoreDistribution || []).map((band) => (
                    <div key={band.key} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-slate-700 font-medium">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: band.color }}
                        />
                        <span>{band.label}</span>
                      </div>
                      <span className="font-semibold text-slate-800">
                        {band.percentage}% ({band.count})
                      </span>
                    </div>
                  ))}
                  {stats && stats.pendingGradingCount > 0 && (
                    <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Pending Grading (NULL marks)</span>
                      <span className="font-semibold text-amber-700">
                        {stats.pendingGradingCount}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6 bg-white border-slate-200/90 rounded-2xl shadow-xs flex flex-col justify-between">
            <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base font-bold text-slate-900">Smart Insights</CardTitle>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => loadDashboard(monthsRange)}
                title="Refresh insights"
                className="h-8 w-8 p-0 text-slate-400 hover:text-slate-700"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              </Button>
            </CardHeader>

            <CardContent className="space-y-3 pt-0">
              <Link
                href="/exam-officer/monitoring"
                className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200/90 bg-white hover:border-blue-300 hover:bg-blue-50/25 transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">Proctoring &amp; Security Alerts</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {stats
                      ? stats.securityWarningsLast7Days > 0
                        ? `${stats.securityWarningsLast7Days} warning(s) logged in the last 7 days${
                            stats.topWarningExamTitle ? ` (most in ${stats.topWarningExamTitle})` : ""
                          }`
                        : "0 suspicious tab-switch or passcode warnings in the last 7 days"
                      : "Checking security event logs..."}
                  </p>
                </div>
              </Link>

              <Link
                href="/admin/results"
                className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200/90 bg-white hover:border-blue-300 hover:bg-blue-50/25 transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">Grading &amp; Score Overview</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {stats
                      ? stats.averageScorePercent !== null
                        ? `Current graded mean is ${stats.averageScorePercent}%${
                            stats.scoreDeltaPercent !== null
                              ? ` (${stats.scoreDeltaPercent >= 0 ? "+" : ""}${stats.scoreDeltaPercent}% vs prior month)`
                              : ""
                          } · ${stats.pendingGradingCount} pending grading`
                        : `${stats.pendingGradingCount} submitted result(s) awaiting manual grading`
                      : "Checking examination score records..."}
                  </p>
                </div>
              </Link>

              <Link
                href="/exam-officer/scheduling"
                className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200/90 bg-white hover:border-blue-300 hover:bg-blue-50/25 transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <CalendarClock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">Upcoming Exams</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {stats
                      ? stats.upcomingExamsNext7Days > 0
                        ? `${stats.upcomingExamsNext7Days} exam sitting(s) scheduled for the next 7 days${
                            stats.nextUpcomingExamTitle ? ` (next: ${stats.nextUpcomingExamTitle})` : ""
                          }`
                        : "No examination sittings scheduled in the next 7 days"
                      : "Checking upcoming examination calendar..."}
                  </p>
                </div>
              </Link>

              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-1">
                <Sparkles className="w-3 h-3 text-teal-600" />
                <span>
                  {stats?.generatedAt
                    ? `Live DB metrics synced at ${new Date(stats.generatedAt).toLocaleTimeString()}`
                    : "Syncing live backend data..."}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
