package com.oes.onlineexamsystem.examination.dto;

import com.oes.onlineexamsystem.academic.entity.CourseOffering;
import com.oes.onlineexamsystem.examination.entity.ExamStatus;
import com.oes.onlineexamsystem.examination.entity.Examination;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExaminationDto {

    private Long id;
    private String title;
    private String description;
    private String instructions;

    // Course Offering Details
    private Long courseOfferingId;
    private Long courseId;
    private String courseCode;
    private String courseName;
    private Long departmentId;
    private String departmentName;
    private Long programId;
    private String programName;
    private Long semesterId;
    private String semesterName;
    private Long academicYearId;
    private String academicYearName;
    private Long instructorId;
    private String instructorName;
    private String section;

    // Creator / Instructor Details
    private Long createdById;
    private String createdByName;
    private String createdByEmail;

    // Exam Rules & Scoring
    private Integer durationMinutes;
    private BigDecimal totalMarks;
    private BigDecimal passingMarks;
    private Boolean randomizeQuestions;
    private Boolean randomizeOptions;
    private Integer attemptLimit;
    private Boolean negativeMarkingEnabled;
    private BigDecimal negativeMarkValue;

    private ExamStatus status;
    private Integer version;

    private Integer questionCount;
    private List<ExamQuestionDto> questions;
    private List<ExamApprovalDto> approvals;

    private Instant createdAt;
    private Instant updatedAt;

    public static ExaminationDto fromEntity(Examination e) {
        return fromEntity(e, true);
    }

    public static ExaminationDto fromEntity(Examination e, boolean includeChildren) {
        if (e == null) return null;

        ExaminationDtoBuilder builder = ExaminationDto.builder()
                .id(e.getId())
                .title(e.getTitle())
                .description(e.getDescription())
                .instructions(e.getInstructions())
                .durationMinutes(e.getDurationMinutes())
                .totalMarks(e.getTotalMarks())
                .passingMarks(e.getPassingMarks())
                .randomizeQuestions(e.getRandomizeQuestions())
                .randomizeOptions(e.getRandomizeOptions())
                .attemptLimit(e.getAttemptLimit())
                .negativeMarkingEnabled(e.getNegativeMarkingEnabled())
                .negativeMarkValue(e.getNegativeMarkValue())
                .status(e.getStatus())
                .version(e.getVersion())
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt());

        if (e.getCourseOffering() != null) {
            CourseOffering co = e.getCourseOffering();
            builder.courseOfferingId(co.getId());
            builder.section(co.getSection());

            if (co.getProgram() != null) {
                builder.programId(co.getProgram().getId());
                builder.programName(co.getProgram().getName());
            }
            if (co.getCourse() != null) {
                builder.courseId(co.getCourse().getId());
                builder.courseCode(co.getCourse().getCode());
                builder.courseName(co.getCourse().getName());
                if (co.getCourse().getDepartment() != null) {
                    builder.departmentId(co.getCourse().getDepartment().getId());
                    builder.departmentName(co.getCourse().getDepartment().getName());
                    if (co.getProgram() == null && co.getCourse().getDepartment().getProgram() != null) {
                        builder.programId(co.getCourse().getDepartment().getProgram().getId());
                        builder.programName(co.getCourse().getDepartment().getProgram().getName());
                    }
                }
            }
            if (co.getSemester() != null) {
                builder.semesterId(co.getSemester().getId());
                builder.semesterName(co.getSemester().getName());
                if (co.getSemester().getAcademicYear() != null) {
                    builder.academicYearId(co.getSemester().getAcademicYear().getId());
                    builder.academicYearName(co.getSemester().getAcademicYear().getName());
                }
            }
            if (co.getInstructor() != null) {
                builder.instructorId(co.getInstructor().getId());
                if (co.getInstructor().getUser() != null) {
                    builder.instructorName(co.getInstructor().getUser().getFullName());
                }
            }
        }

        if (e.getCreatedBy() != null) {
            builder.createdById(e.getCreatedBy().getId());
            builder.createdByName(e.getCreatedBy().getFirstName() + " " + e.getCreatedBy().getLastName());
            builder.createdByEmail(e.getCreatedBy().getEmail());
        }

        if (e.getExamQuestions() != null) {
            builder.questionCount(e.getExamQuestions().size());
            if (includeChildren) {
                builder.questions(e.getExamQuestions().stream()
                        .map(ExamQuestionDto::fromEntity)
                        .toList());
            }
        } else {
            builder.questionCount(0);
        }

        if (includeChildren && e.getApprovals() != null) {
            builder.approvals(e.getApprovals().stream()
                    .map(ExamApprovalDto::fromEntity)
                    .toList());
        }

        return builder.build();
    }
}
