package com.oes.onlineexamsystem.academic.dto;

import com.oes.onlineexamsystem.academic.entity.Course;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CourseDto implements Serializable {
    private static final long serialVersionUID = 1L;
    private Long id;

    @NotNull(message = "Department ID is required")
    private Long departmentId;

    private String departmentName;
    private Long programId;
    private String programName;
    private String programCode;

    @NotBlank(message = "Course name is required")
    private String name;

    @NotBlank(message = "Course code is required")
    private String code;

    private String description;
    private Integer credits;
    private Integer yearLevel;
    private Boolean isActive;
    private Instant createdAt;

    public static CourseDto fromEntity(Course course) {
        var dept = course.getDepartment();
        var program = dept != null ? dept.getProgram() : null;
        return CourseDto.builder()
                .id(course.getId())
                .departmentId(dept != null ? dept.getId() : null)
                .departmentName(dept != null ? dept.getName() : null)
                .programId(program != null ? program.getId() : null)
                .programName(program != null ? program.getName() : null)
                .programCode(program != null ? program.getCode() : null)
                .name(course.getName())
                .code(course.getCode())
                .description(course.getDescription())
                .credits(course.getCredits())
                .yearLevel(course.getYearLevel() != null ? course.getYearLevel() : 1)
                .isActive(course.getIsActive())
                .createdAt(course.getCreatedAt())
                .build();
    }
}
