package com.oes.onlineexamsystem.academic.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EligibleStudentDto {
    private Long studentId;
    private String registrationNumber;
    private String fullName;
    private String email;

    private Long programId;
    private String programCode;
    private String programName;

    private Long departmentId;
    private String departmentCode;
    private String departmentName;

    private Long academicYearId;
    private String academicYearName;

    private Integer yearOfStudy;
    private String section;
    private Boolean isActive;

    private boolean alreadyEnrolled;
    private String previousStatus;

    private boolean matchesProgram;
    private boolean matchesDepartment;
    private boolean matchesAcademicYear;
    private boolean matchesYearLevel;
    private boolean matchesSection;
    private boolean recommendedSelected;
}
