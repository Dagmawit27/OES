package com.oes.onlineexamsystem.academic.dto;

import com.oes.onlineexamsystem.academic.entity.Department;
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
public class DepartmentDto implements Serializable {

    private static final long serialVersionUID = 1L;

    private Long id;

    @NotNull(message = "Program ID is required")
    private Long programId;

    private String programName;
    private String programCode;

    @NotBlank(message = "Department name is required")
    private String name;

    @NotBlank(message = "Department code is required")
    private String code;

    private String description;
    private Boolean isActive;
    private Instant createdAt;

    public static DepartmentDto fromEntity(Department dept) {
        var program = dept.getProgram();
        return DepartmentDto.builder()
                .id(dept.getId())
                .programId(program != null ? program.getId() : null)
                .programName(program != null ? program.getName() : null)
                .programCode(program != null ? program.getCode() : null)
                .name(dept.getName())
                .code(dept.getCode())
                .description(dept.getDescription())
                .isActive(dept.getIsActive())
                .createdAt(dept.getCreatedAt())
                .build();
    }
}
