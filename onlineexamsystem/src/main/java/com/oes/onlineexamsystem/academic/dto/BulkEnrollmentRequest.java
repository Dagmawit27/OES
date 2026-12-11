package com.oes.onlineexamsystem.academic.dto;

import com.oes.onlineexamsystem.academic.entity.EnrollmentSource;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BulkEnrollmentRequest {

    @NotNull(message = "Course assignment ID is required")
    private Long courseOfferingId;

    @NotEmpty(message = "At least one student must be selected for enrollment")
    private List<Long> studentIds;

    private EnrollmentSource enrollmentSource;
    private String reason;
    private Boolean allowCrossDepartment;
}
