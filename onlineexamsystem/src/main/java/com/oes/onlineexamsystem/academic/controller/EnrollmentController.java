package com.oes.onlineexamsystem.academic.controller;

import com.oes.onlineexamsystem.academic.dto.BulkEnrollmentRequest;
import com.oes.onlineexamsystem.academic.dto.BulkEnrollmentResultDto;
import com.oes.onlineexamsystem.academic.dto.EligibleStudentDto;
import com.oes.onlineexamsystem.academic.dto.EnrollmentDto;
import com.oes.onlineexamsystem.academic.service.EnrollmentService;
import com.oes.onlineexamsystem.auth.security.UserPrincipal;
import com.oes.onlineexamsystem.common.dto.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/enrollments")
public class EnrollmentController {

    private final EnrollmentService enrollmentService;

    public EnrollmentController(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'EXAM_OFFICER')")
    public ResponseEntity<ApiResponse<List<EnrollmentDto>>> getAllEnrollments(
            @RequestParam(required = false) Long courseOfferingId,
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false, defaultValue = "false") boolean activeOnly) {
        List<EnrollmentDto> enrollments;
        if (courseOfferingId != null) {
            enrollments = enrollmentService.getEnrollmentsByOffering(courseOfferingId, activeOnly);
        } else if (studentId != null) {
            enrollments = enrollmentService.getEnrollmentsByStudentId(studentId, activeOnly);
        } else {
            enrollments = enrollmentService.getAllEnrollments();
        }
        return ResponseEntity.ok(ApiResponse.success("Enrollments retrieved successfully", enrollments));
    }

    @GetMapping("/eligible")
    @PreAuthorize("hasAnyRole('ADMIN', 'EXAM_OFFICER')")
    public ResponseEntity<ApiResponse<List<EligibleStudentDto>>> getEligibleStudents(
            @RequestParam Long courseOfferingId,
            @RequestParam(required = false, defaultValue = "false") boolean includeAllStudents,
            @RequestParam(required = false, defaultValue = "false") boolean includeAllSections) {
        List<EligibleStudentDto> eligible = enrollmentService.getEligibleStudentsForOffering(
                courseOfferingId, includeAllStudents, includeAllSections);
        return ResponseEntity.ok(ApiResponse.success("Eligible students identified successfully", eligible));
    }

    @GetMapping("/my-courses")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<List<EnrollmentDto>>> getMyEnrolledCourses(
            @AuthenticationPrincipal UserPrincipal principal) {
        List<EnrollmentDto> enrollments = enrollmentService.getEnrollmentsByStudentUserId(principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Enrolled courses retrieved successfully", enrollments));
    }

    @GetMapping("/my-students")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<ApiResponse<List<EnrollmentDto>>> getMyStudents(
            @AuthenticationPrincipal UserPrincipal principal) {
        List<EnrollmentDto> enrollments = enrollmentService.getEnrollmentsForInstructor(principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Instructor students retrieved successfully", enrollments));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'EXAM_OFFICER')")
    public ResponseEntity<ApiResponse<EnrollmentDto>> enrollStudent(@Valid @RequestBody EnrollmentDto dto) {
        EnrollmentDto enrolled = enrollmentService.enrollStudent(dto);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Student enrolled successfully", enrolled));
    }

    @PostMapping("/bulk")
    @PreAuthorize("hasAnyRole('ADMIN', 'EXAM_OFFICER')")
    public ResponseEntity<ApiResponse<BulkEnrollmentResultDto>> confirmBulkEnrollment(
            @Valid @RequestBody BulkEnrollmentRequest request) {
        BulkEnrollmentResultDto result = enrollmentService.confirmBulkEnrollment(request);
        return ResponseEntity.ok(ApiResponse.success("Bulk enrollment confirmed", result));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'EXAM_OFFICER')")
    public ResponseEntity<ApiResponse<Void>> dropEnrollment(
            @PathVariable Long id,
            @RequestParam(required = false) String reason) {
        enrollmentService.dropEnrollment(id, reason);
        return ResponseEntity.ok(ApiResponse.success("Enrollment deactivated successfully", null));
    }
}
