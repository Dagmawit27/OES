package com.oes.onlineexamsystem.academic.service;

import com.oes.onlineexamsystem.academic.dto.BulkEnrollmentRequest;
import com.oes.onlineexamsystem.academic.dto.BulkEnrollmentResultDto;
import com.oes.onlineexamsystem.academic.dto.EligibleStudentDto;
import com.oes.onlineexamsystem.academic.dto.EnrollmentDto;
import com.oes.onlineexamsystem.academic.entity.*;
import com.oes.onlineexamsystem.academic.repository.*;
import com.oes.onlineexamsystem.auth.security.UserPrincipal;
import com.oes.onlineexamsystem.common.audit.AuditLogService;
import com.oes.onlineexamsystem.common.exception.BusinessRuleException;
import com.oes.onlineexamsystem.common.exception.DuplicateResourceException;
import com.oes.onlineexamsystem.common.exception.ResourceNotFoundException;
import com.oes.onlineexamsystem.user.entity.RoleName;
import com.oes.onlineexamsystem.user.entity.User;
import com.oes.onlineexamsystem.user.repository.UserRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Caching;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.util.*;

@Service
public class EnrollmentService {

    private final EnrollmentRepository enrollmentRepository;
    private final StudentRepository studentRepository;
    private final CourseOfferingRepository courseOfferingRepository;
    private final UserRepository userRepository;
    private final ProgramRepository programRepository;
    private final InstructorRepository instructorRepository;
    private final AuditLogService auditLogService;

    public EnrollmentService(EnrollmentRepository enrollmentRepository,
                             StudentRepository studentRepository,
                             CourseOfferingRepository courseOfferingRepository,
                             UserRepository userRepository,
                             ProgramRepository programRepository,
                             InstructorRepository instructorRepository,
                             AuditLogService auditLogService) {
        this.enrollmentRepository = enrollmentRepository;
        this.studentRepository = studentRepository;
        this.courseOfferingRepository = courseOfferingRepository;
        this.userRepository = userRepository;
        this.programRepository = programRepository;
        this.instructorRepository = instructorRepository;
        this.auditLogService = auditLogService;
    }

    private User resolveCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof UserPrincipal principal) {
            return userRepository.findById(principal.getId()).orElse(null);
        }
        return null;
    }

    @Transactional(readOnly = true)
    public List<EnrollmentDto> getAllEnrollments() {
        return enrollmentRepository.findAll().stream()
                .map(EnrollmentDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EnrollmentDto> getEnrollmentsByOffering(Long offeringId) {
        return getEnrollmentsByOffering(offeringId, false);
    }

    @Transactional(readOnly = true)
    public List<EnrollmentDto> getEnrollmentsByOffering(Long offeringId, boolean activeOnly) {
        return enrollmentRepository.findByCourseOfferingId(offeringId).stream()
                .filter(e -> !activeOnly || e.getStatus() == EnrollmentStatus.ACTIVE)
                .map(EnrollmentDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EnrollmentDto> getEnrollmentsByStudentId(Long studentId, boolean activeOnly) {
        if (!studentRepository.existsById(studentId)) {
            throw new ResourceNotFoundException("Student", "id", studentId);
        }
        return enrollmentRepository.findByStudentId(studentId).stream()
                .filter(e -> !activeOnly || e.getStatus() == EnrollmentStatus.ACTIVE)
                .map(EnrollmentDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EnrollmentDto> getEnrollmentsForInstructor(Long userId) {
        Instructor instructor = instructorRepository.findByUserId(userId).orElse(null);
        if (instructor == null) {
            return List.of();
        }
        List<CourseOffering> offerings = courseOfferingRepository.findByInstructorId(instructor.getId());
        return offerings.stream()
                .flatMap(o -> enrollmentRepository.findByCourseOfferingId(o.getId()).stream())
                .filter(e -> e.getStatus() == EnrollmentStatus.ACTIVE)
                .map(EnrollmentDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EligibleStudentDto> getEligibleStudentsForOffering(Long offeringId, boolean includeAllStudents) {
        return getEligibleStudentsForOffering(offeringId, includeAllStudents, false);
    }

    @Transactional(readOnly = true)
    public List<EligibleStudentDto> getEligibleStudentsForOffering(Long offeringId,
                                                                   boolean includeAllStudents,
                                                                   boolean includeAllSections) {
        CourseOffering offering = courseOfferingRepository.findById(offeringId)
                .orElseThrow(() -> new ResourceNotFoundException("Course Assignment", "id", offeringId));

        Program offeringProgram = offering.getProgram() != null
                ? offering.getProgram()
                : (offering.getCourse().getDepartment() != null ? offering.getCourse().getDepartment().getProgram() : null);
        Department offeringDept = offering.getCourse() != null ? offering.getCourse().getDepartment() : null;
        AcademicYear offeringYear = offering.getSemester() != null ? offering.getSemester().getAcademicYear() : null;
        Integer offeringYearLevel = offering.getStudentYearLevel() != null
                ? offering.getStudentYearLevel()
                : (offering.getCourse() != null ? offering.getCourse().getYearLevel() : null);
        String offeringSection = offering.getSection();

        Map<Long, EnrollmentStatus> existingStatuses = new HashMap<>();
        for (Enrollment e : enrollmentRepository.findByCourseOfferingId(offeringId)) {
            if (e.getStudent() != null) {
                existingStatuses.put(e.getStudent().getId(), e.getStatus());
            }
        }

        List<Student> candidates = includeAllStudents
                ? studentRepository.findScopedStudents(null, null, null, null, null, true)
                : studentRepository.findScopedStudents(
                        offeringProgram != null ? offeringProgram.getId() : null,
                        null, null, null, null, true);

        return candidates.stream()
                .filter(s -> s.getUser() != null && Boolean.TRUE.equals(s.getUser().getIsActive()))
                .map(s -> {
                    boolean matchesProg = offeringProgram == null
                            || (s.getProgram() != null && s.getProgram().getId().equals(offeringProgram.getId()));
                    boolean matchesDept = offeringDept == null
                            || s.getDepartment() == null
                            || s.getDepartment().getId().equals(offeringDept.getId());
                    boolean matchesYear = offeringYear == null
                            || (s.getAcademicYear() != null && s.getAcademicYear().getId().equals(offeringYear.getId()));
                    boolean matchesLevel = offeringYearLevel == null
                            || Objects.equals(s.getYearOfStudy(), offeringYearLevel);
                    boolean isAllSections = StringUtils.hasText(offeringSection)
                            && "ALL".equalsIgnoreCase(offeringSection.trim());
                    boolean matchesSec = !StringUtils.hasText(offeringSection)
                            || isAllSections
                            || (StringUtils.hasText(s.getSection())
                                && offeringSection.trim().equalsIgnoreCase(s.getSection().trim()));

                    EnrollmentStatus prev = existingStatuses.get(s.getId());
                    boolean alreadyEnrolled = prev == EnrollmentStatus.ACTIVE;
                    boolean activeStudent = Boolean.TRUE.equals(s.getIsActive());
                    boolean recommended = activeStudent
                            && matchesProg
                            && matchesDept
                            && matchesYear
                            && matchesLevel
                            && matchesSec
                            && prev == null;

                    if (!includeAllStudents && prev == null) {
                        boolean sameCohortYear = matchesProg && matchesDept && matchesYear && matchesLevel;
                        if (!sameCohortYear || (!includeAllSections && !matchesSec)) {
                            return null;
                        }
                    }

                    return EligibleStudentDto.builder()
                            .studentId(s.getId())
                            .registrationNumber(s.getRegistrationNumber())
                            .fullName(s.getUser().getFullName())
                            .email(s.getUser().getEmail())
                            .programId(s.getProgram() != null ? s.getProgram().getId() : null)
                            .programCode(s.getProgram() != null ? s.getProgram().getCode() : null)
                            .programName(s.getProgram() != null ? s.getProgram().getName() : null)
                            .departmentId(s.getDepartment() != null ? s.getDepartment().getId() : null)
                            .departmentCode(s.getDepartment() != null ? s.getDepartment().getCode() : null)
                            .departmentName(s.getDepartment() != null ? s.getDepartment().getName() : null)
                            .academicYearId(s.getAcademicYear() != null ? s.getAcademicYear().getId() : null)
                            .academicYearName(s.getAcademicYear() != null ? s.getAcademicYear().getName() : null)
                            .yearOfStudy(s.getYearOfStudy())
                            .section(s.getSection())
                            .isActive(s.getIsActive())
                            .alreadyEnrolled(alreadyEnrolled)
                            .previousStatus(prev != null ? prev.name() : null)
                            .matchesProgram(matchesProg)
                            .matchesDepartment(matchesDept)
                            .matchesAcademicYear(matchesYear)
                            .matchesYearLevel(matchesLevel)
                            .matchesSection(matchesSec)
                            .recommendedSelected(recommended)
                            .build();
                })
                .filter(Objects::nonNull)
                .sorted(Comparator.comparing(EligibleStudentDto::isRecommendedSelected).reversed()
                        .thenComparing(EligibleStudentDto::isAlreadyEnrolled)
                        .thenComparing(EligibleStudentDto::getRegistrationNumber))
                .toList();
    }

    @Transactional
    public List<EnrollmentDto> getEnrollmentsByStudentUserId(Long userId) {
        Student student = studentRepository.findByUserId(userId)
                .orElseGet(() -> {
                    User u = userRepository.findById(userId).orElse(null);
                    if (u != null && u.getRoles() != null && u.getRoles().stream().anyMatch(r -> r.getName() == RoleName.ROLE_STUDENT)) {
                        List<Program> progs = programRepository.findAll();
                        if (!progs.isEmpty()) {
                            String regNo = "STU-" + String.format("%04d", u.getId());
                            if (studentRepository.existsByRegistrationNumberIgnoreCase(regNo)) {
                                regNo = "STU-" + u.getId() + "-" + (System.currentTimeMillis() % 1000);
                            }
                            Student newStudent = Student.builder()
                                    .user(u)
                                    .program(progs.get(0))
                                    .registrationNumber(regNo)
                                    .yearOfStudy(1)
                                    .build();
                            return studentRepository.save(newStudent);
                        }
                    }
                    throw new ResourceNotFoundException("Student", "userId", userId);
                });

        return enrollmentRepository.findByStudentId(student.getId()).stream()
                .map(EnrollmentDto::fromEntity)
                .toList();
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", key = "#dto.courseOfferingId")
    })
    public EnrollmentDto enrollStudent(EnrollmentDto dto) {
        CourseOffering offering = courseOfferingRepository.findById(dto.getCourseOfferingId())
                .orElseThrow(() -> new ResourceNotFoundException("Course Assignment", "id", dto.getCourseOfferingId()));

        if (!Boolean.TRUE.equals(offering.getIsActive())) {
            throw new BusinessRuleException("Cannot enroll in an inactive course assignment");
        }

        Program offeringProgram = offering.getProgram() != null
                ? offering.getProgram()
                : (offering.getCourse().getDepartment() != null ? offering.getCourse().getDepartment().getProgram() : null);
        Integer requiredYearLevel = offering.getStudentYearLevel() != null
                ? offering.getStudentYearLevel()
                : (offering.getCourse() != null ? offering.getCourse().getYearLevel() : null);

        // Resolve existing student (by student.id or user.id), or register an unassigned ROLE_STUDENT user into offeringProgram
        Student student = studentRepository.findById(dto.getStudentId())
                .or(() -> studentRepository.findByUserId(dto.getStudentId()))
                .orElseGet(() -> {
                    User u = userRepository.findById(dto.getStudentId()).orElse(null);
                    if (u != null && u.getRoles() != null && u.getRoles().stream().anyMatch(r -> r.getName() == RoleName.ROLE_STUDENT)) {
                        if (offeringProgram == null) {
                            throw new BusinessRuleException("Course assignment has no associated degree program");
                        }
                        String regNo = "STU-" + String.format("%04d", u.getId());
                        if (studentRepository.existsByRegistrationNumberIgnoreCase(regNo)) {
                            regNo = "STU-" + u.getId() + "-" + (System.currentTimeMillis() % 1000);
                        }
                        Student newStudent = Student.builder()
                                .user(u)
                                .program(offeringProgram)
                                .registrationNumber(regNo)
                                .yearOfStudy(offering.getStudentYearLevel() != null ? offering.getStudentYearLevel() : 1)
                                .build();
                        return studentRepository.save(newStudent);
                    }
                    throw new ResourceNotFoundException("Student", "id", dto.getStudentId());
                });

        if (!Boolean.TRUE.equals(student.getIsActive())) {
            throw new BusinessRuleException("Cannot enroll inactive student '" + student.getRegistrationNumber() + "'.");
        }

        if (requiredYearLevel != null && student.getYearOfStudy() != null
                && !requiredYearLevel.equals(student.getYearOfStudy())) {
            throw new BusinessRuleException(
                    "Student '" + student.getRegistrationNumber() + "' is in Year " + student.getYearOfStudy()
                            + " and cannot be enrolled in Year " + requiredYearLevel + " course '"
                            + offering.getCourse().getCode() + "'."
            );
        }

        boolean isCrossDept = offering.getCourse().getDepartment() != null
                && student.getDepartment() != null
                && !student.getDepartment().getId().equals(offering.getCourse().getDepartment().getId());

        if (offeringProgram != null && student.getProgram() != null
                && !student.getProgram().getId().equals(offeringProgram.getId())
                && !Boolean.TRUE.equals(dto.getAllowCrossDepartment())) {
            throw new BusinessRuleException(
                    "Student '" + student.getRegistrationNumber() + "' belongs to program '"
                            + student.getProgram().getName() + "' and cannot be enrolled in '"
                            + offeringProgram.getName() + "' without authorized cross-department approval."
            );
        }

        if (isCrossDept && !Boolean.TRUE.equals(dto.getAllowCrossDepartment()) && !StringUtils.hasText(dto.getReason())) {
            throw new BusinessRuleException(
                    "Cross-department enrollment for '" + student.getRegistrationNumber()
                            + "' requires authorized exception approval and reason."
            );
        }

        User actor = resolveCurrentUser();
        EnrollmentSource source = dto.getEnrollmentSource() != null ? dto.getEnrollmentSource() : EnrollmentSource.MANUAL;

        var existingEnrollment = enrollmentRepository.findByStudentIdAndCourseOfferingId(student.getId(), offering.getId());
        if (existingEnrollment.isPresent()) {
            Enrollment existing = existingEnrollment.get();
            if (existing.getStatus() == EnrollmentStatus.ACTIVE) {
                throw new DuplicateResourceException("Enrollment", "student and course assignment",
                        "Student " + student.getRegistrationNumber() + " is already enrolled in Course Assignment ID " + dto.getCourseOfferingId());
            }
            long activeCount = enrollmentRepository.countByCourseOfferingIdAndStatus(offering.getId(), EnrollmentStatus.ACTIVE);
            if (activeCount >= offering.getMaxStudents()) {
                throw new BusinessRuleException("Course assignment capacity has been reached (Max: " + offering.getMaxStudents() + ")");
            }
            existing.setStatus(EnrollmentStatus.ACTIVE);
            existing.setEnrolledDate(LocalDate.now());
            existing.setEnrollmentSource(source);
            existing.setCreatedBy(actor);
            if (StringUtils.hasText(dto.getReason())) {
                existing.setReason(dto.getReason().trim());
            }
            Enrollment saved = enrollmentRepository.save(existing);
            auditLogService.record(isCrossDept ? "CROSS_DEPT_ENROLLMENT_REACTIVATED" : "ENROLLMENT_REACTIVATED",
                    "ENROLLMENT", saved.getId(),
                    student.getRegistrationNumber() + " -> offering #" + offering.getId()
                            + (StringUtils.hasText(dto.getReason()) ? " | reason: " + dto.getReason().trim() : ""));
            return EnrollmentDto.fromEntity(saved);
        }

        long activeCount = enrollmentRepository.countByCourseOfferingIdAndStatus(offering.getId(), EnrollmentStatus.ACTIVE);
        if (activeCount >= offering.getMaxStudents()) {
            throw new BusinessRuleException("Course assignment capacity has been reached (Max: " + offering.getMaxStudents() + ")");
        }

        Enrollment enrollment = Enrollment.builder()
                .student(student)
                .courseOffering(offering)
                .enrolledDate(LocalDate.now())
                .status(EnrollmentStatus.ACTIVE)
                .enrollmentSource(source)
                .createdBy(actor)
                .reason(StringUtils.hasText(dto.getReason()) ? dto.getReason().trim() : null)
                .build();

        Enrollment saved = enrollmentRepository.save(enrollment);
        auditLogService.record(isCrossDept ? "CROSS_DEPT_ENROLLMENT_CREATED" : "ENROLLMENT_CREATED",
                "ENROLLMENT", saved.getId(),
                student.getRegistrationNumber() + " -> offering #" + offering.getId()
                        + (StringUtils.hasText(dto.getReason()) ? " | reason: " + dto.getReason().trim() : ""));
        return EnrollmentDto.fromEntity(saved);
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", key = "#request.courseOfferingId")
    })
    public BulkEnrollmentResultDto confirmBulkEnrollment(BulkEnrollmentRequest request) {
        CourseOffering offering = courseOfferingRepository.findById(request.getCourseOfferingId())
                .orElseThrow(() -> new ResourceNotFoundException("Course Assignment", "id", request.getCourseOfferingId()));

        if (!Boolean.TRUE.equals(offering.getIsActive())) {
            throw new BusinessRuleException("Cannot enroll students in an inactive course assignment");
        }

        Program offeringProgram = offering.getProgram() != null
                ? offering.getProgram()
                : (offering.getCourse().getDepartment() != null ? offering.getCourse().getDepartment().getProgram() : null);
        Integer requiredYearLevel = offering.getStudentYearLevel() != null
                ? offering.getStudentYearLevel()
                : (offering.getCourse() != null ? offering.getCourse().getYearLevel() : null);

        User actor = resolveCurrentUser();
        EnrollmentSource source = request.getEnrollmentSource() != null
                ? request.getEnrollmentSource()
                : EnrollmentSource.AUTOMATIC_REVIEW;
        String cleanReason = StringUtils.hasText(request.getReason()) ? request.getReason().trim() : null;

        int enrolled = 0;
        int skipped = 0;
        int failed = 0;
        List<Long> enrolledIds = new ArrayList<>();
        List<String> messages = new ArrayList<>();
        long currentActiveCount = enrollmentRepository.countByCourseOfferingIdAndStatus(offering.getId(), EnrollmentStatus.ACTIVE);

        Set<Long> uniqueStudentIds = new LinkedHashSet<>(request.getStudentIds());
        for (Long sid : uniqueStudentIds) {
            Student student = studentRepository.findById(sid).orElse(null);
            if (student == null) {
                failed++;
                messages.add("Student ID #" + sid + " not found");
                continue;
            }
            if (!Boolean.TRUE.equals(student.getIsActive())) {
                failed++;
                messages.add(student.getRegistrationNumber() + ": student record is inactive");
                continue;
            }

            if (requiredYearLevel != null && student.getYearOfStudy() != null
                    && !requiredYearLevel.equals(student.getYearOfStudy())) {
                failed++;
                messages.add(student.getRegistrationNumber() + ": student is in Year " + student.getYearOfStudy()
                        + ", but course '" + offering.getCourse().getCode() + "' requires Year " + requiredYearLevel);
                continue;
            }

            boolean programMismatch = offeringProgram != null && student.getProgram() != null
                    && !student.getProgram().getId().equals(offeringProgram.getId());
            boolean deptMismatch = offering.getCourse().getDepartment() != null && student.getDepartment() != null
                    && !student.getDepartment().getId().equals(offering.getCourse().getDepartment().getId());

            if ((programMismatch || deptMismatch) && !Boolean.TRUE.equals(request.getAllowCrossDepartment())) {
                failed++;
                messages.add(student.getRegistrationNumber() + ": cross-department/program enrollment requires authorization");
                continue;
            }

            var existingOpt = enrollmentRepository.findByStudentIdAndCourseOfferingId(student.getId(), offering.getId());
            if (existingOpt.isPresent()) {
                Enrollment existing = existingOpt.get();
                if (existing.getStatus() == EnrollmentStatus.ACTIVE) {
                    skipped++;
                    continue;
                }
                if (currentActiveCount >= offering.getMaxStudents()) {
                    failed++;
                    messages.add(student.getRegistrationNumber() + ": section capacity reached (" + offering.getMaxStudents() + ")");
                    continue;
                }
                existing.setStatus(EnrollmentStatus.ACTIVE);
                existing.setEnrolledDate(LocalDate.now());
                existing.setEnrollmentSource(source);
                existing.setCreatedBy(actor);
                if (cleanReason != null) {
                    existing.setReason(cleanReason);
                }
                enrollmentRepository.save(existing);
                currentActiveCount++;
                enrolled++;
                enrolledIds.add(student.getId());
                continue;
            }

            if (currentActiveCount >= offering.getMaxStudents()) {
                failed++;
                messages.add(student.getRegistrationNumber() + ": section capacity reached (" + offering.getMaxStudents() + ")");
                continue;
            }

            Enrollment created = Enrollment.builder()
                    .student(student)
                    .courseOffering(offering)
                    .enrolledDate(LocalDate.now())
                    .status(EnrollmentStatus.ACTIVE)
                    .enrollmentSource(source)
                    .createdBy(actor)
                    .reason(cleanReason)
                    .build();
            enrollmentRepository.save(created);
            currentActiveCount++;
            enrolled++;
            enrolledIds.add(student.getId());
        }

        auditLogService.record("ENROLLMENT_BULK_CONFIRMED", "COURSE_OFFERING", offering.getId(),
                "Enrolled=" + enrolled + ", Skipped=" + skipped + ", Failed=" + failed
                        + (cleanReason != null ? " | reason: " + cleanReason : ""));

        return BulkEnrollmentResultDto.builder()
                .totalRequested(uniqueStudentIds.size())
                .enrolledCount(enrolled)
                .skippedCount(skipped)
                .failedCount(failed)
                .enrolledStudentIds(enrolledIds)
                .messages(messages)
                .build();
    }

    private boolean matchesSectionForAutoEnroll(CourseOffering offering, Student student) {
        String offSec = offering.getSection();
        if (!StringUtils.hasText(offSec) || "ALL".equalsIgnoreCase(offSec.trim())) {
            return true;
        }
        return StringUtils.hasText(student.getSection()) && offSec.trim().equalsIgnoreCase(student.getSection().trim());
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", allEntries = true)
    })
    public void autoEnrollStudentInCohortOfferings(Student student) {
        if (student == null || student.getDepartment() == null || student.getAcademicYear() == null) {
            return;
        }
        List<CourseOffering> matchingOfferings = courseOfferingRepository.findMatchingActiveOfferingsForCohort(
                student.getDepartment().getId(),
                student.getAcademicYear().getId(),
                student.getYearOfStudy()
        );
        for (CourseOffering offering : matchingOfferings) {
            if (matchesSectionForAutoEnroll(offering, student)) {
                enrollIfAbsentWithinCapacity(student, offering);
            }
        }
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", key = "#offering.id")
    })
    public void autoEnrollCohortStudentsInOffering(CourseOffering offering) {
        if (offering == null || !Boolean.TRUE.equals(offering.getIsActive())) {
            return;
        }
        if (offering.getCourse() == null || offering.getCourse().getDepartment() == null
                || offering.getSemester() == null || offering.getSemester().getAcademicYear() == null) {
            return;
        }
        Long departmentId = offering.getCourse().getDepartment().getId();
        Long academicYearId = offering.getSemester().getAcademicYear().getId();
        Integer offeringYearLevel = offering.getStudentYearLevel() != null
                ? offering.getStudentYearLevel()
                : offering.getCourse().getYearLevel();

        List<Student> cohortStudents = studentRepository.findByDepartmentIdAndAcademicYearId(departmentId, academicYearId);
        for (Student student : cohortStudents) {
            if ((offeringYearLevel == null || offeringYearLevel.equals(student.getYearOfStudy()))
                    && matchesSectionForAutoEnroll(offering, student)) {
                enrollIfAbsentWithinCapacity(student, offering);
            }
        }
    }

    private void enrollIfAbsentWithinCapacity(Student student, CourseOffering offering) {
        // Respect existing enrollments (including DROPPED single-course deactivations)
        if (enrollmentRepository.existsByStudentIdAndCourseOfferingId(student.getId(), offering.getId())) {
            return;
        }
        long activeCount = enrollmentRepository.countByCourseOfferingIdAndStatus(offering.getId(), EnrollmentStatus.ACTIVE);
        if (activeCount >= offering.getMaxStudents()) {
            return;
        }
        Enrollment enrollment = Enrollment.builder()
                .student(student)
                .courseOffering(offering)
                .enrolledDate(LocalDate.now())
                .status(EnrollmentStatus.ACTIVE)
                .build();
        enrollmentRepository.save(enrollment);
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", allEntries = true)
    })
    public void dropEnrollment(Long enrollmentId) {
        dropEnrollment(enrollmentId, null);
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", allEntries = true)
    })
    public void dropEnrollment(Long enrollmentId, String reason) {
        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment", "id", enrollmentId));

        enrollment.setStatus(EnrollmentStatus.DROPPED);
        if (StringUtils.hasText(reason)) {
            enrollment.setReason(reason.trim());
        }
        Enrollment saved = enrollmentRepository.save(enrollment);
        auditLogService.record("ENROLLMENT_DEACTIVATED", "ENROLLMENT", saved.getId(),
                saved.getStudent().getRegistrationNumber() + " in offering #"
                        + saved.getCourseOffering().getId()
                        + (StringUtils.hasText(reason) ? " | reason: " + reason.trim() : ""));
    }
}
