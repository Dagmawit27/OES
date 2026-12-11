package com.oes.onlineexamsystem.academic.dto;

import com.oes.onlineexamsystem.academic.entity.AcademicYear;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AcademicYearDto implements Serializable {
    private static final long serialVersionUID = 1L;
    private Long id;

    @NotBlank(message = "Academic year name is required")
    private String name;

    @NotNull(message = "Start date is required")
    private LocalDate startDate;

    @NotNull(message = "End date is required")
    private LocalDate endDate;

    private Boolean isCurrent;
    private Boolean isActive;

    public static AcademicYearDto fromEntity(AcademicYear year) {
        LocalDate today = LocalDate.now();
        boolean activeFlag = Boolean.TRUE.equals(year.getIsActive());
        boolean activeByDate = activeFlag
                && year.getStartDate() != null
                && year.getEndDate() != null
                && !today.isBefore(year.getStartDate())
                && !today.isAfter(year.getEndDate());

        return AcademicYearDto.builder()
                .id(year.getId())
                .name(year.getName())
                .startDate(year.getStartDate())
                .endDate(year.getEndDate())
                .isCurrent(activeByDate)
                .isActive(activeFlag)
                .build();
    }
}
