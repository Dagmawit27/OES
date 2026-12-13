package com.oes.onlineexamsystem.academic.controller;

import com.oes.onlineexamsystem.academic.dto.BulkImportResultDto;
import com.oes.onlineexamsystem.academic.dto.StudentDto;
import com.oes.onlineexamsystem.academic.service.StudentService;
import com.oes.onlineexamsystem.auth.security.UserPrincipal;
import com.oes.onlineexamsystem.common.dto.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/students")
public class StudentController {

    private final StudentService studentService;

    public StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'EXAM_OFFICER')")
    public ResponseEntity<ApiResponse<List<StudentDto>>> getAllStudents(
            @RequestParam(required = false) Long programId,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long academicYearId,
            @RequestParam(required = false) Integer yearOfStudy,
            @RequestParam(required = false) String section,
            @RequestParam(required = false) Boolean isActive) {
        List<StudentDto> students = (programId != null || departmentId != null || academicYearId != null
                || yearOfStudy != null || section != null || isActive != null)
                ? studentService.getScopedStudents(programId, departmentId, academicYearId, yearOfStudy, section, isActive)
                : studentService.getAllStudents();
        return ResponseEntity.ok(ApiResponse.success("Students retrieved successfully", students));
    }

    @GetMapping("/my-profile")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<StudentDto>> getMyStudentProfile(
            @AuthenticationPrincipal UserPrincipal principal) {
        StudentDto student = studentService.getStudentByUserId(principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Academic profile retrieved successfully", student));
    }

    @GetMapping("/by-user/{userId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'EXAM_OFFICER')")
    public ResponseEntity<ApiResponse<StudentDto>> getStudentByUserId(@PathVariable Long userId) {
        StudentDto student = studentService.getStudentByUserId(userId);
        return ResponseEntity.ok(ApiResponse.success("Student retrieved successfully", student));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'EXAM_OFFICER')")
    public ResponseEntity<ApiResponse<StudentDto>> getStudentById(@PathVariable Long id) {
        StudentDto student = studentService.getStudentById(id);
        return ResponseEntity.ok(ApiResponse.success("Student retrieved successfully", student));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'EXAM_OFFICER')")
    public ResponseEntity<ApiResponse<StudentDto>> createStudent(@Valid @RequestBody StudentDto dto) {
        StudentDto created = studentService.createStudent(dto);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Student profile created successfully", created));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'EXAM_OFFICER')")
    public ResponseEntity<ApiResponse<StudentDto>> updateStudent(
            @PathVariable Long id,
            @Valid @RequestBody StudentDto dto) {
        StudentDto updated = studentService.updateStudent(id, dto);
        return ResponseEntity.ok(ApiResponse.success("Student record updated successfully", updated));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'EXAM_OFFICER')")
    public ResponseEntity<ApiResponse<StudentDto>> toggleStudentStatus(
            @PathVariable Long id,
            @RequestParam(required = false) Boolean isActive) {
        StudentDto updated = studentService.toggleStudentStatus(id, isActive);
        return ResponseEntity.ok(ApiResponse.success("Student status updated successfully", updated));
    }

    @PostMapping(value = "/import-csv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN', 'EXAM_OFFICER')")
    public ResponseEntity<ApiResponse<BulkImportResultDto>> importStudentsCsv(
            @RequestParam("file") MultipartFile file,
            @RequestParam(required = false) Long programId,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long academicYearId,
            @RequestParam(required = false) Integer yearOfStudy,
            @RequestParam(required = false) String section,
            @RequestParam(required = false) Long courseOfferingId) {
        BulkImportResultDto result = studentService.importStudentsFromCsv(
                file, programId, departmentId, academicYearId, yearOfStudy, section, courseOfferingId);
        return ResponseEntity.ok(ApiResponse.success("Student CSV import processed successfully", result));
    }
}
