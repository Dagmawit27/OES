package com.oes.onlineexamsystem.academic.service;

import com.oes.onlineexamsystem.academic.dto.CourseOfferingDto;
import com.oes.onlineexamsystem.academic.entity.*;
import com.oes.onlineexamsystem.academic.repository.*;
import com.oes.onlineexamsystem.common.audit.AuditLogService;
import com.oes.onlineexamsystem.common.exception.BusinessRuleException;
import com.oes.onlineexamsystem.common.exception.DuplicateResourceException;
import com.oes.onlineexamsystem.common.exception.ResourceNotFoundException;
import com.oes.onlineexamsystem.common.exception.UnauthorizedException;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.Caching;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;

@Service
public class CourseOfferingService {

    private final CourseOfferingRepository courseOfferingRepository;
    private final CourseRepository courseRepository;
    private final SemesterRepository semesterRepository;
    private final InstructorRepository instructorRepository;
    private final ProgramRepository programRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final InstructorService instructorService;
    private final AuditLogService auditLogService;

    public CourseOfferingService(CourseOfferingRepository courseOfferingRepository,
                                 CourseRepository courseRepository,
                                 SemesterRepository semesterRepository,
                                 InstructorRepository instructorRepository,
                                 ProgramRepository programRepository,
                                 EnrollmentRepository enrollmentRepository,
                                 InstructorService instructorService,
                                 AuditLogService auditLogService) {
        this.courseOfferingRepository = courseOfferingRepository;
        this.courseRepository = courseRepository;
        this.semesterRepository = semesterRepository;
        this.instructorRepository = instructorRepository;
        this.programRepository = programRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.instructorService = instructorService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "courseOfferings", key = "'all'")
    public List<CourseOfferingDto> getAllOfferings() {
        return courseOfferingRepository.findAll().stream()
                .map(this::mapOfferingWithCount)
                .toList();
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "courseOfferingById", key = "#id")
    public CourseOfferingDto getOfferingById(Long id) {
        CourseOffering offering = courseOfferingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course Assignment", "id", id));
        return mapOfferingWithCount(offering);
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "courseOfferingsBySemester", key = "#semesterId")
    public List<CourseOfferingDto> getOfferingsBySemester(Long semesterId) {
        return courseOfferingRepository.findBySemesterId(semesterId).stream()
                .map(this::mapOfferingWithCount)
                .toList();
    }

    @Transactional(readOnly = true)
    @Cacheable(
        value = "courseOfferingsByScope",
        key = "(#programId ?: 'all') + '_' + (#semesterId ?: 'all') + '_all'"
    )
    public List<CourseOfferingDto> getScopedOfferings(Long programId, Long semesterId) {
        return getScopedOfferings(programId, semesterId, null);
    }

    @Transactional(readOnly = true)
    @Cacheable(
        value = "courseOfferingsByScope",
        key = "(#programId ?: 'all') + '_' + (#semesterId ?: 'all') + '_' + (#departmentId ?: 'all')"
    )
    public List<CourseOfferingDto> getScopedOfferings(Long programId, Long semesterId, Long departmentId) {
        if (programId != null && !programRepository.existsById(programId)) {
            throw new ResourceNotFoundException("Program", "id", programId);
        }
        return courseOfferingRepository.findScopedOfferings(programId, semesterId, departmentId).stream()
                .map(this::mapOfferingWithCount)
                .toList();
    }

    @Transactional
    @Cacheable(value = "courseOfferingsByInstructor", key = "#userId")
    public List<CourseOfferingDto> getOfferingsByInstructorUserId(Long userId) {
        Instructor instructor = instructorRepository.findByUserId(userId).orElse(null);
        if (instructor == null) {
            instructorService.syncInstructorsFromUsers();
            instructor = instructorRepository.findByUserId(userId).orElse(null);
        }
        if (instructor == null) {
            return Collections.emptyList();
        }

        return courseOfferingRepository.findByInstructorId(instructor.getId()).stream()
                .map(this::mapOfferingWithCount)
                .toList();
    }

    @Transactional(readOnly = true)
    public void verifyInstructorAccess(Long offeringId, Long userId, boolean isPrivileged) {
        if (isPrivileged) return;
        CourseOffering offering = courseOfferingRepository.findById(offeringId)
                .orElseThrow(() -> new ResourceNotFoundException("Course Assignment", "id", offeringId));
        if (offering.getInstructor() == null || !offering.getInstructor().getUser().getId().equals(userId)) {
            throw new UnauthorizedException("You are not authorized to view students for this course assignment");
        }
    }

    private Program resolveProgram(Long programId) {
        if (programId == null) {
            return null;
        }
        return programRepository.findById(programId)
                .orElseThrow(() -> new ResourceNotFoundException("Program", "id", programId));
    }

    private void validateCourseBelongsToProgramDepartment(Course course, Program program) {
        var courseProgram = course.getDepartment() != null ? course.getDepartment().getProgram() : null;
        if (program != null && courseProgram != null && !courseProgram.getId().equals(program.getId())) {
            throw new BusinessRuleException(
                    "Course '" + course.getCode() + "' belongs to program '" + courseProgram.getName()
                            + "' and cannot be assigned to program '" + program.getName() + "'"
            );
        }
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "instructorsByScope", allEntries = true)
    })
    public CourseOfferingDto createOffering(CourseOfferingDto dto) {
        String normalizedSection = dto.getSection().trim().toUpperCase();
        if (courseOfferingRepository.existsByCourseIdAndSemesterIdAndSection(
                dto.getCourseId(), dto.getSemesterId(), normalizedSection)) {
            throw new DuplicateResourceException("Course Assignment", "course, semester, and section",
                    dto.getCourseId() + " in section " + dto.getSection());
        }

        Course course = courseRepository.findById(dto.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", "id", dto.getCourseId()));

        Semester semester = semesterRepository.findById(dto.getSemesterId())
                .orElseThrow(() -> new ResourceNotFoundException("Semester", "id", dto.getSemesterId()));

        if (!Boolean.TRUE.equals(semester.getIsActive())
                || (semester.getAcademicYear() != null && !Boolean.TRUE.equals(semester.getAcademicYear().getIsActive()))) {
            throw new BusinessRuleException("Cannot create a course assignment under an inactive semester or academic year.");
        }

        Instructor instructor = instructorRepository.findById(dto.getInstructorId())
                .orElseThrow(() -> new ResourceNotFoundException("Instructor", "id", dto.getInstructorId()));

        if (instructor.getUser() == null || !Boolean.TRUE.equals(instructor.getUser().getIsActive())) {
            throw new BusinessRuleException("Assigned instructor account is inactive and cannot be assigned to courses.");
        }

        Program program = resolveProgram(dto.getProgramId());
        validateCourseBelongsToProgramDepartment(course, program);

        Integer effectiveYearLevel = dto.getStudentYearLevel() != null
                ? dto.getStudentYearLevel()
                : (course.getYearLevel() != null ? course.getYearLevel() : 1);

        CourseOffering offering = CourseOffering.builder()
                .course(course)
                .semester(semester)
                .instructor(instructor)
                .program(program)
                .studentYearLevel(effectiveYearLevel)
                .section(normalizedSection)
                .maxStudents(dto.getMaxStudents() != null ? dto.getMaxStudents() : 50)
                .isActive(dto.getIsActive() != null ? dto.getIsActive() : true)
                .build();

        CourseOffering saved = courseOfferingRepository.save(offering);
        auditLogService.record("COURSE_ASSIGNMENT_CREATED", "COURSE_OFFERING", saved.getId(),
                course.getCode() + " (" + semester.getName() + ", Sec " + normalizedSection + ")");
        return mapOfferingWithCount(saved);
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", key = "#id"),
        @CacheEvict(value = "instructorsByScope", allEntries = true),
        @CacheEvict(value = "examinationById", allEntries = true)
    })
    public CourseOfferingDto updateOffering(Long id, CourseOfferingDto dto) {
        CourseOffering offering = courseOfferingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course Assignment", "id", id));

        String normalizedSection = dto.getSection().trim().toUpperCase();
        courseOfferingRepository.findByCourseIdAndSemesterIdAndSection(
                        dto.getCourseId(), dto.getSemesterId(), normalizedSection)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException("Course Assignment", "course, semester, and section",
                            dto.getCourseId() + " in section " + dto.getSection());
                });

        Course course = courseRepository.findById(dto.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", "id", dto.getCourseId()));

        Semester semester = semesterRepository.findById(dto.getSemesterId())
                .orElseThrow(() -> new ResourceNotFoundException("Semester", "id", dto.getSemesterId()));

        if (!Boolean.TRUE.equals(semester.getIsActive())
                || (semester.getAcademicYear() != null && !Boolean.TRUE.equals(semester.getAcademicYear().getIsActive()))) {
            throw new BusinessRuleException("Cannot update a course assignment to an inactive semester or academic year.");
        }

        Instructor instructor = instructorRepository.findById(dto.getInstructorId())
                .orElseThrow(() -> new ResourceNotFoundException("Instructor", "id", dto.getInstructorId()));

        if (instructor.getUser() == null || !Boolean.TRUE.equals(instructor.getUser().getIsActive())) {
            throw new BusinessRuleException("Assigned instructor account is inactive and cannot be assigned to courses.");
        }

        Program program = resolveProgram(dto.getProgramId());
        validateCourseBelongsToProgramDepartment(course, program);

        offering.setCourse(course);
        offering.setSemester(semester);
        offering.setInstructor(instructor);
        offering.setProgram(program);
        offering.setStudentYearLevel(dto.getStudentYearLevel() != null
                ? dto.getStudentYearLevel()
                : (course.getYearLevel() != null ? course.getYearLevel() : offering.getStudentYearLevel()));
        offering.setSection(normalizedSection);
        if (dto.getMaxStudents() != null) {
            offering.setMaxStudents(dto.getMaxStudents());
        }
        if (dto.getIsActive() != null) {
            offering.setIsActive(dto.getIsActive());
        }

        CourseOffering saved = courseOfferingRepository.save(offering);
        auditLogService.record("COURSE_ASSIGNMENT_UPDATED", "COURSE_OFFERING", saved.getId(),
                course.getCode() + " (" + semester.getName() + ", Sec " + normalizedSection + ")");
        return mapOfferingWithCount(saved);
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", key = "#id"),
        @CacheEvict(value = "examinationById", allEntries = true)
    })
    public CourseOfferingDto toggleOfferingStatus(Long id, Boolean isActive) {
        CourseOffering offering = courseOfferingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course Assignment", "id", id));
        boolean targetStatus = isActive != null ? isActive : !Boolean.TRUE.equals(offering.getIsActive());
        offering.setIsActive(targetStatus);
        CourseOffering saved = courseOfferingRepository.save(offering);
        auditLogService.record(targetStatus ? "COURSE_ASSIGNMENT_ACTIVATED" : "COURSE_ASSIGNMENT_DEACTIVATED",
                "COURSE_OFFERING", saved.getId(), saved.getCourse().getCode() + " Sec " + saved.getSection());
        return mapOfferingWithCount(saved);
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", key = "#id"),
        @CacheEvict(value = "examinationById", allEntries = true)
    })
    public void deactivateOffering(Long id) {
        CourseOffering offering = courseOfferingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course Assignment", "id", id));
        offering.setIsActive(false);
        courseOfferingRepository.save(offering);
    }

    private CourseOfferingDto mapOfferingWithCount(CourseOffering co) {
        CourseOfferingDto dto = CourseOfferingDto.fromEntity(co);
        long count = enrollmentRepository.countByCourseOfferingIdAndStatus(co.getId(), EnrollmentStatus.ACTIVE);
        dto.setEnrolledStudentsCount(count);
        return dto;
    }
}
