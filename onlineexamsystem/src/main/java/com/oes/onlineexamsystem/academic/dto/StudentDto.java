package com.oes.onlineexamsystem.academic.dto;

import com.oes.onlineexamsystem.academic.entity.Student;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentDto {
    private Long id;

    @NotNull(message = "User ID is required")
    private Long userId;

    private String userEmail;
    private String userFullName;

    private Long programId;

    private String programName;
    private String programCode;

    private Long departmentId;
    private String departmentName;
    private String departmentCode;

    private Long academicYearId;
    private String academicYearName;

    private Long admissionAcademicYearId;
    private String admissionAcademicYearName;

    @NotBlank(message = "Registration number is required")
    private String registrationNumber;

    private Integer yearOfStudy;
    private String section;
    private Boolean isActive;

    public static StudentDto fromEntity(Student student) {
        return StudentDto.builder()
                .id(student.getId())
                .userId(student.getUser().getId())
                .userEmail(student.getUser().getEmail())
                .userFullName(student.getUser().getFullName())
                .programId(student.getProgram().getId())
                .programName(student.getProgram().getName())
                .programCode(student.getProgram().getCode())
                .departmentId(student.getDepartment() != null ? student.getDepartment().getId() : null)
                .departmentName(student.getDepartment() != null ? student.getDepartment().getName() : null)
                .departmentCode(student.getDepartment() != null ? student.getDepartment().getCode() : null)
                .academicYearId(student.getAcademicYear() != null ? student.getAcademicYear().getId() : null)
                .academicYearName(student.getAcademicYear() != null ? student.getAcademicYear().getName() : null)
                .admissionAcademicYearId(student.getAdmissionAcademicYear() != null ? student.getAdmissionAcademicYear().getId() : null)
                .admissionAcademicYearName(student.getAdmissionAcademicYear() != null ? student.getAdmissionAcademicYear().getName() : null)
                .registrationNumber(student.getRegistrationNumber())
                .yearOfStudy(student.getYearOfStudy())
                .section(student.getSection())
                .isActive(student.getIsActive())
                .build();
    }
}
