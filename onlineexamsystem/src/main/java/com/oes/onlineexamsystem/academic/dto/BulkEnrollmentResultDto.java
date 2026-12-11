package com.oes.onlineexamsystem.academic.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BulkEnrollmentResultDto {
    private int totalRequested;
    private int enrolledCount;
    private int skippedCount;
    private int failedCount;

    @Builder.Default
    private List<Long> enrolledStudentIds = new ArrayList<>();

    @Builder.Default
    private List<String> messages = new ArrayList<>();
}
