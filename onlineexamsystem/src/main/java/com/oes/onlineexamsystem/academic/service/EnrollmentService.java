package com.oes.onlineexamsystem.academic.service;

import com.oes.onlineexamsystem.academic.dto.EnrollmentDto;
import com.oes.onlineexamsystem.academic.entity.*;
import com.oes.onlineexamsystem.academic.repository.*;
import com.oes.onlineexamsystem.common.exception.BusinessRuleException;
import com.oes.onlineexamsystem.common.exception.DuplicateResourceException;
import com.oes.onlineexamsystem.common.exception.ResourceNotFoundException;
import com.oes.onlineexamsystem.user.entity.RoleName;
import com.oes.onlineexamsystem.user.entity.User;
import com.oes.onlineexamsystem.user.repository.UserRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Caching;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class EnrollmentService {

    private final EnrollmentRepository enrollmentRepository;
    private final StudentRepository studentRepository;
    private final CourseOfferingRepository courseOfferingRepository;
    private final UserRepository userRepository;
    private final ProgramRepository programRepository;
    private final InstructorRepository instructorRepository;

    public EnrollmentService(EnrollmentRepository enrollmentRepository,
                             StudentRepository studentRepository,
                             CourseOfferingRepository courseOfferingRepository,
                             UserRepository userRepository,
                             ProgramRepository programRepository,
                             InstructorRepository instructorRepository) {
        this.enrollmentRepository = enrollmentRepository;
        this.studentRepository = studentRepository;
        this.courseOfferingRepository = courseOfferingRepository;
        this.userRepository = userRepository;
        this.programRepository = programRepository;
        this.instructorRepository = instructorRepository;
    }

    @Transactional(readOnly = true)
    public List<EnrollmentDto> getAllEnrollments() {
        return enrollmentRepository.findAll().stream()
                .map(EnrollmentDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EnrollmentDto> getEnrollmentsByOffering(Long offeringId) {
        return enrollmentRepository.findByCourseOfferingId(offeringId).stream()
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
                .map(EnrollmentDto::fromEntity)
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

        if (offeringProgram != null && student.getProgram() != null
                && !student.getProgram().getId().equals(offeringProgram.getId())) {
            throw new BusinessRuleException(
                    "Student '" + student.getRegistrationNumber() + "' belongs to program '"
                            + student.getProgram().getName() + "' and cannot be enrolled in '"
                            + offeringProgram.getName() + "'"
            );
        }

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
            return EnrollmentDto.fromEntity(enrollmentRepository.save(existing));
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
                .build();

        return EnrollmentDto.fromEntity(enrollmentRepository.save(enrollment));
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
            enrollIfAbsentWithinCapacity(student, offering);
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
        Integer offeringYearLevel = offering.getStudentYearLevel();

        List<Student> cohortStudents = studentRepository.findByDepartmentIdAndAcademicYearId(departmentId, academicYearId);
        for (Student student : cohortStudents) {
            if (offeringYearLevel == null || offeringYearLevel.equals(student.getYearOfStudy())) {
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
        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment", "id", enrollmentId));

        enrollment.setStatus(EnrollmentStatus.DROPPED);
        enrollmentRepository.save(enrollment);
    }
}
