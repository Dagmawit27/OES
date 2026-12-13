package com.oes.onlineexamsystem.result.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminDashboardStatsDto {

    private long totalStudents;
    private long activeStudents;
    private long newStudentsThisMonth;
    private long totalInstructors;
    private long totalDepartments;
    private long totalCourses;
    private List<TrendPointDto> studentSparkline;

    private long totalExamsTaken;
    private long activeAttemptsRightNow;
    private List<TrendPointDto> examsTakenSparkline;

    private Double averageScorePercent;
    private Double scoreDeltaPercent;
    private long gradedResultsCount;
    private long pendingGradingCount;
    private List<TrendPointDto> scoreSparkline;

    private List<MonthlyActivityPointDto> monthlyActivity;
    private List<DepartmentPerformanceDto> departmentPerformance;
    private List<ScoreBandDto> scoreDistribution;

    private long securityWarningsLast7Days;
    private String topWarningExamTitle;
    private long upcomingExamsNext7Days;
    private String nextUpcomingExamTitle;
    private Instant generatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TrendPointDto {
        private String label;
        private double value;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MonthlyActivityPointDto {
        private String month;
        private long registered;
        private long attempted;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DepartmentPerformanceDto {
        private Long departmentId;
        private String departmentName;
        private String departmentCode;
        private long studentCount;
        private long examCount;
        private Double averageScorePercent;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ScoreBandDto {
        private String key;
        private String label;
        private long count;
        private double percentage;
        private String color;
    }
}
