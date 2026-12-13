package com.oes.onlineexamsystem.academic.service;

import com.oes.onlineexamsystem.academic.dto.BulkImportResultDto;
import com.oes.onlineexamsystem.academic.dto.StudentDto;
import com.oes.onlineexamsystem.academic.entity.AcademicYear;
import com.oes.onlineexamsystem.academic.entity.CourseOffering;
import com.oes.onlineexamsystem.academic.entity.Department;
import com.oes.onlineexamsystem.academic.entity.Enrollment;
import com.oes.onlineexamsystem.academic.entity.EnrollmentStatus;
import com.oes.onlineexamsystem.academic.entity.Program;
import com.oes.onlineexamsystem.academic.entity.Student;
import com.oes.onlineexamsystem.academic.repository.AcademicYearRepository;
import com.oes.onlineexamsystem.academic.repository.CourseOfferingRepository;
import com.oes.onlineexamsystem.academic.repository.DepartmentRepository;
import com.oes.onlineexamsystem.academic.repository.EnrollmentRepository;
import com.oes.onlineexamsystem.academic.repository.ProgramRepository;
import com.oes.onlineexamsystem.academic.repository.StudentRepository;
import com.oes.onlineexamsystem.common.audit.AuditLogService;
import com.oes.onlineexamsystem.common.exception.BusinessRuleException;
import com.oes.onlineexamsystem.common.exception.DuplicateResourceException;
import com.oes.onlineexamsystem.common.exception.ResourceNotFoundException;
import com.oes.onlineexamsystem.user.entity.Role;
import com.oes.onlineexamsystem.user.entity.RoleName;
import com.oes.onlineexamsystem.user.entity.User;
import com.oes.onlineexamsystem.user.repository.RoleRepository;
import com.oes.onlineexamsystem.user.repository.UserRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Caching;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class StudentService {

    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final ProgramRepository programRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final CourseOfferingRepository courseOfferingRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final DepartmentRepository departmentRepository;
    private final AcademicYearRepository academicYearRepository;
    private final AuditLogService auditLogService;

    public StudentService(StudentRepository studentRepository,
                          UserRepository userRepository,
                          ProgramRepository programRepository,
                          RoleRepository roleRepository,
                          PasswordEncoder passwordEncoder,
                          CourseOfferingRepository courseOfferingRepository,
                          EnrollmentRepository enrollmentRepository,
                          DepartmentRepository departmentRepository,
                          AcademicYearRepository academicYearRepository,
                          AuditLogService auditLogService) {
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
        this.programRepository = programRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.courseOfferingRepository = courseOfferingRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.departmentRepository = departmentRepository;
        this.academicYearRepository = academicYearRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public void syncStudentsFromUsers() {
        List<User> studentUsers = userRepository.findAll().stream()
                .filter(u -> u.getRoles() != null && u.getRoles().stream()
                        .anyMatch(r -> r.getName() == RoleName.ROLE_STUDENT))
                .toList();

        List<Program> programs = programRepository.findAll();
        Program defaultProgram = programs.isEmpty() ? null : programs.get(0);

        for (User u : studentUsers) {
            if (!studentRepository.existsByUserId(u.getId())) {
                if (defaultProgram != null) {
                    String baseRegNo = "STU-" + String.format("%04d", u.getId());
                    String regNo = baseRegNo;
                    if (studentRepository.existsByRegistrationNumberIgnoreCase(regNo)) {
                        regNo = "STU-" + u.getId() + "-" + (System.currentTimeMillis() % 1000);
                    }
                    Student student = Student.builder()
                            .user(u)
                            .program(defaultProgram)
                            .registrationNumber(regNo)
                            .yearOfStudy(1)
                            .build();
                    studentRepository.save(student);
                }
            }
        }
    }

    @Transactional(readOnly = true)
    public List<StudentDto> getAllStudents() {
        return studentRepository.findAll().stream()
                .map(StudentDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public StudentDto getStudentById(Long id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student", "id", id));
        return StudentDto.fromEntity(student);
    }

    @Transactional(readOnly = true)
    public List<StudentDto> getStudentsByProgram(Long programId) {
        if (!programRepository.existsById(programId)) {
            throw new ResourceNotFoundException("Program", "id", programId);
        }
        return studentRepository.findByProgramId(programId).stream()
                .map(StudentDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<StudentDto> getScopedStudents(Long programId, Long departmentId, Long academicYearId, Integer yearOfStudy) {
        return getScopedStudents(programId, departmentId, academicYearId, yearOfStudy, null, null);
    }

    @Transactional(readOnly = true)
    public List<StudentDto> getScopedStudents(Long programId,
                                              Long departmentId,
                                              Long academicYearId,
                                              Integer yearOfStudy,
                                              String section,
                                              Boolean isActive) {
        if (programId != null && !programRepository.existsById(programId)) {
            throw new ResourceNotFoundException("Program", "id", programId);
        }
        String normalizedSection = (section != null && !section.trim().isEmpty()) ? section.trim().toUpperCase() : null;
        return studentRepository.findScopedStudents(
                programId, departmentId, academicYearId, yearOfStudy, normalizedSection, isActive).stream()
                .map(StudentDto::fromEntity)
                .toList();
    }

    @Transactional
    public StudentDto getStudentByUserId(Long userId) {
        Student student = studentRepository.findByUserId(userId)
                .orElseGet(() -> {
                    User u = userRepository.findById(userId)
                            .orElseThrow(() -> new ResourceNotFoundException("Student", "userId", userId));
                    if (u.getRoles() != null && u.getRoles().stream().anyMatch(r -> r.getName() == RoleName.ROLE_STUDENT)) {
                        List<Program> programs = programRepository.findAll();
                        if (!programs.isEmpty()) {
                            String regNo = "STU-" + String.format("%04d", u.getId());
                            if (studentRepository.existsByRegistrationNumberIgnoreCase(regNo)) {
                                regNo = "STU-" + u.getId() + "-" + (System.currentTimeMillis() % 1000);
                            }
                            Student newStudent = Student.builder()
                                    .user(u)
                                    .program(programs.get(0))
                                    .registrationNumber(regNo)
                                    .yearOfStudy(1)
                                    .build();
                            return studentRepository.save(newStudent);
                        }
                    }
                    throw new ResourceNotFoundException("Student", "userId", userId);
                });
        return StudentDto.fromEntity(student);
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", allEntries = true)
    })
    public StudentDto createStudent(StudentDto dto) {
        if (studentRepository.existsByRegistrationNumberIgnoreCase(dto.getRegistrationNumber().trim())) {
            throw new DuplicateResourceException("Student", "registrationNumber", dto.getRegistrationNumber());
        }
        if (studentRepository.existsByUserId(dto.getUserId())) {
            throw new DuplicateResourceException("Student profile", "userId", dto.getUserId());
        }

        User user = userRepository.findById(dto.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", dto.getUserId()));

        Department department = null;
        if (dto.getDepartmentId() != null) {
            department = departmentRepository.findById(dto.getDepartmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department", "id", dto.getDepartmentId()));
        }

        Program program;
        if (dto.getProgramId() != null) {
            program = programRepository.findById(dto.getProgramId())
                    .orElseThrow(() -> new ResourceNotFoundException("Program", "id", dto.getProgramId()));
            if (department != null && department.getProgram() != null
                    && !department.getProgram().getId().equals(program.getId())) {
                throw new BusinessRuleException("Selected department '" + department.getName()
                        + "' does not belong to program '" + program.getName() + "'.");
            }
        } else if (department != null && department.getProgram() != null) {
            program = department.getProgram();
        } else {
            throw new BusinessRuleException("Program ID or Department ID is required");
        }

        AcademicYear academicYear = null;
        if (dto.getAcademicYearId() != null) {
            academicYear = academicYearRepository.findById(dto.getAcademicYearId())
                    .orElseThrow(() -> new ResourceNotFoundException("AcademicYear", "id", dto.getAcademicYearId()));
        }

        AcademicYear admissionAcademicYear = academicYear;
        if (dto.getAdmissionAcademicYearId() != null) {
            admissionAcademicYear = academicYearRepository.findById(dto.getAdmissionAcademicYearId())
                    .orElseThrow(() -> new ResourceNotFoundException("AcademicYear", "id", dto.getAdmissionAcademicYearId()));
        }

        String normalizedSection = (dto.getSection() != null && !dto.getSection().trim().isEmpty())
                ? dto.getSection().trim().toUpperCase()
                : "A";

        Student student = Student.builder()
                .user(user)
                .program(program)
                .department(department)
                .academicYear(academicYear)
                .admissionAcademicYear(admissionAcademicYear)
                .registrationNumber(dto.getRegistrationNumber().trim().toUpperCase())
                .yearOfStudy(dto.getYearOfStudy() != null ? dto.getYearOfStudy() : 1)
                .section(normalizedSection)
                .isActive(dto.getIsActive() != null ? dto.getIsActive() : true)
                .build();

        Student savedStudent = studentRepository.save(student);
        auditLogService.record("STUDENT_CREATED", "STUDENT", savedStudent.getId(),
                savedStudent.getRegistrationNumber() + " (" + program.getCode() + ", Year "
                        + savedStudent.getYearOfStudy() + ", Sec " + savedStudent.getSection() + ")");
        return StudentDto.fromEntity(savedStudent);
    }

    @Transactional
    public StudentDto updateStudent(Long id, StudentDto dto) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student", "id", id));

        String nextRegNo = dto.getRegistrationNumber().trim().toUpperCase();
        studentRepository.findByRegistrationNumberIgnoreCase(nextRegNo)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException("Student", "registrationNumber", nextRegNo);
                });

        Department department = null;
        if (dto.getDepartmentId() != null) {
            department = departmentRepository.findById(dto.getDepartmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department", "id", dto.getDepartmentId()));
        }

        Program program;
        if (dto.getProgramId() != null) {
            program = programRepository.findById(dto.getProgramId())
                    .orElseThrow(() -> new ResourceNotFoundException("Program", "id", dto.getProgramId()));
            if (department != null && department.getProgram() != null
                    && !department.getProgram().getId().equals(program.getId())) {
                throw new BusinessRuleException("Selected department '" + department.getName()
                        + "' does not belong to program '" + program.getName() + "'.");
            }
        } else if (department != null && department.getProgram() != null) {
            program = department.getProgram();
        } else {
            program = student.getProgram();
        }

        AcademicYear currentYear = null;
        if (dto.getAcademicYearId() != null) {
            currentYear = academicYearRepository.findById(dto.getAcademicYearId())
                    .orElseThrow(() -> new ResourceNotFoundException("AcademicYear", "id", dto.getAcademicYearId()));
        }

        AcademicYear admissionYear = student.getAdmissionAcademicYear();
        if (dto.getAdmissionAcademicYearId() != null) {
            admissionYear = academicYearRepository.findById(dto.getAdmissionAcademicYearId())
                    .orElseThrow(() -> new ResourceNotFoundException("AcademicYear", "id", dto.getAdmissionAcademicYearId()));
        } else if (admissionYear == null) {
            admissionYear = currentYear;
        }

        String normalizedSection = (dto.getSection() != null && !dto.getSection().trim().isEmpty())
                ? dto.getSection().trim().toUpperCase()
                : student.getSection();

        student.setRegistrationNumber(nextRegNo);
        student.setProgram(program);
        student.setDepartment(department);
        student.setAcademicYear(currentYear);
        student.setAdmissionAcademicYear(admissionYear);
        if (dto.getYearOfStudy() != null) {
            student.setYearOfStudy(dto.getYearOfStudy());
        }
        student.setSection(normalizedSection);
        if (dto.getIsActive() != null) {
            student.setIsActive(dto.getIsActive());
        }

        // Historical enrollments remain untouched when student placement/year changes
        Student saved = studentRepository.save(student);
        auditLogService.record("STUDENT_UPDATED", "STUDENT", saved.getId(),
                saved.getRegistrationNumber() + " -> Year " + saved.getYearOfStudy() + ", Sec " + saved.getSection());
        return StudentDto.fromEntity(saved);
    }

    @Transactional
    public StudentDto toggleStudentStatus(Long id, Boolean isActive) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student", "id", id));
        boolean target = isActive != null ? isActive : !Boolean.TRUE.equals(student.getIsActive());
        student.setIsActive(target);
        Student saved = studentRepository.save(student);
        auditLogService.record(target ? "STUDENT_ACTIVATED" : "STUDENT_DEACTIVATED",
                "STUDENT", saved.getId(), saved.getRegistrationNumber());
        return StudentDto.fromEntity(saved);
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", allEntries = true),
        @CacheEvict(value = "userAuthById", allEntries = true),
        @CacheEvict(value = "userAuthByEmail", allEntries = true)
    })
    public BulkImportResultDto importStudentsFromCsv(MultipartFile file) {
        return importStudentsFromCsv(file, null, null, null, null, null, null);
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", allEntries = true),
        @CacheEvict(value = "userAuthById", allEntries = true),
        @CacheEvict(value = "userAuthByEmail", allEntries = true)
    })
    public BulkImportResultDto importStudentsFromCsv(MultipartFile file, Long scopedProgramId, Long courseOfferingId) {
        return importStudentsFromCsv(file, scopedProgramId, null, null, null, null, courseOfferingId);
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", allEntries = true),
        @CacheEvict(value = "userAuthById", allEntries = true),
        @CacheEvict(value = "userAuthByEmail", allEntries = true)
    })
    public BulkImportResultDto importStudentsFromCsv(MultipartFile file,
                                                     Long scopedProgramId,
                                                     Long scopedDepartmentId,
                                                     Long scopedAcademicYearId,
                                                     Integer defaultYearOfStudy,
                                                     Long courseOfferingId) {
        return importStudentsFromCsv(file, scopedProgramId, scopedDepartmentId, scopedAcademicYearId,
                defaultYearOfStudy, null, courseOfferingId);
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", allEntries = true),
        @CacheEvict(value = "userAuthById", allEntries = true),
        @CacheEvict(value = "userAuthByEmail", allEntries = true)
    })
    public BulkImportResultDto importStudentsFromCsv(MultipartFile file,
                                                     Long scopedProgramId,
                                                     Long scopedDepartmentId,
                                                     Long scopedAcademicYearId,
                                                     Integer defaultYearOfStudy,
                                                     String defaultSection,
                                                     Long courseOfferingId) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Please upload a valid, non-empty CSV file");
        }

        Program scopedProgram = null;
        if (scopedProgramId != null) {
            scopedProgram = programRepository.findById(scopedProgramId)
                    .orElseThrow(() -> new ResourceNotFoundException("Program", "id", scopedProgramId));
        }

        Department scopedDepartment = null;
        if (scopedDepartmentId != null) {
            scopedDepartment = departmentRepository.findById(scopedDepartmentId)
                    .orElseThrow(() -> new ResourceNotFoundException("Department", "id", scopedDepartmentId));
            if (scopedProgram != null && scopedDepartment.getProgram() != null
                    && !scopedDepartment.getProgram().getId().equals(scopedProgram.getId())) {
                throw new BusinessRuleException("Selected department does not belong to the scoped degree program");
            }
        }

        AcademicYear scopedAcademicYear = null;
        if (scopedAcademicYearId != null) {
            scopedAcademicYear = academicYearRepository.findById(scopedAcademicYearId)
                    .orElseThrow(() -> new ResourceNotFoundException("AcademicYear", "id", scopedAcademicYearId));
        }

        CourseOffering scopedOffering = null;
        if (courseOfferingId != null) {
            scopedOffering = courseOfferingRepository.findById(courseOfferingId)
                    .orElseThrow(() -> new ResourceNotFoundException("Course Assignment", "id", courseOfferingId));
            if (scopedProgram != null && scopedOffering.getProgram() != null
                    && !scopedOffering.getProgram().getId().equals(scopedProgram.getId())) {
                throw new BusinessRuleException("Selected course assignment does not belong to the scoped degree program");
            }
            if (!Boolean.TRUE.equals(scopedOffering.getIsActive())) {
                throw new BusinessRuleException("Cannot auto-enroll imported students into an inactive course assignment");
            }
        }

        List<BulkImportResultDto.ImportErrorDetail> errors = new ArrayList<>();
        int total = 0;
        int success = 0;
        int failed = 0;
        long activeEnrolled = scopedOffering != null
                ? enrollmentRepository.countByCourseOfferingIdAndStatus(scopedOffering.getId(), EnrollmentStatus.ACTIVE)
                : 0;

        Role studentRole = roleRepository.findByName(RoleName.ROLE_STUDENT)
                .orElseThrow(() -> new ResourceNotFoundException("Role", "name", RoleName.ROLE_STUDENT.name()));

        try (BufferedReader reader = new BufferedReader(new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            int lineNumber = 0;
            boolean headerSkipped = false;

            while ((line = reader.readLine()) != null) {
                lineNumber++;
                line = line.trim();
                if (line.isEmpty()) {
                    continue;
                }

                // Skip header if line matches common header keywords
                if (!headerSkipped) {
                    headerSkipped = true;
                    String lower = line.toLowerCase();
                    if (lower.contains("registration") || lower.contains("reg") || lower.contains("email")) {
                        continue;
                    }
                }

                total++;

                String[] tokens = line.split(",", -1);
                if (tokens.length < 5) {
                    failed++;
                    errors.add(new BulkImportResultDto.ImportErrorDetail(
                            lineNumber,
                            line,
                            "Insufficient columns. Expected: registrationNumber,firstName,lastName,email,programCode,[yearOfStudy]"
                    ));
                    continue;
                }

                String regNumber = tokens[0].trim().toUpperCase();
                String firstName = tokens[1].trim();
                String lastName = tokens[2].trim();
                String email = tokens[3].trim().toLowerCase();
                String programCode = tokens[4].trim().toUpperCase();
                int yearOfStudy = defaultYearOfStudy != null ? defaultYearOfStudy : 1;
                if (tokens.length > 5 && !tokens[5].trim().isEmpty()) {
                    try {
                        yearOfStudy = Integer.parseInt(tokens[5].trim());
                    } catch (NumberFormatException ignored) {
                        yearOfStudy = defaultYearOfStudy != null ? defaultYearOfStudy : 1;
                    }
                }
                String csvDeptCode = tokens.length > 6 ? tokens[6].trim().toUpperCase() : "";
                String csvAcademicYearName = tokens.length > 7 ? tokens[7].trim() : "";
                String csvSection = tokens.length > 8 && !tokens[8].trim().isEmpty()
                        ? tokens[8].trim().toUpperCase()
                        : (defaultSection != null && !defaultSection.trim().isEmpty() ? defaultSection.trim().toUpperCase() : "A");

                if (regNumber.isEmpty() || firstName.isEmpty() || lastName.isEmpty() || email.isEmpty() || programCode.isEmpty()) {
                    failed++;
                    errors.add(new BulkImportResultDto.ImportErrorDetail(
                            lineNumber,
                            regNumber.isEmpty() ? email : regNumber,
                            "Missing required fields (registrationNumber, firstName, lastName, email, programCode)"
                    ));
                    continue;
                }

                if (!email.contains("@") || !email.contains(".")) {
                    failed++;
                    errors.add(new BulkImportResultDto.ImportErrorDetail(lineNumber, email, "Invalid email address format"));
                    continue;
                }

                if (studentRepository.existsByRegistrationNumberIgnoreCase(regNumber)) {
                    failed++;
                    errors.add(new BulkImportResultDto.ImportErrorDetail(
                            lineNumber,
                            regNumber,
                            "Student with registration number " + regNumber + " already exists"
                    ));
                    continue;
                }

                var programOpt = programRepository.findByCodeIgnoreCase(programCode);
                if (programOpt.isEmpty()) {
                    failed++;
                    errors.add(new BulkImportResultDto.ImportErrorDetail(
                            lineNumber,
                            regNumber,
                            "Program with code '" + programCode + "' does not exist"
                    ));
                    continue;
                }

                if (scopedProgram != null && !programOpt.get().getId().equals(scopedProgram.getId())) {
                    failed++;
                    errors.add(new BulkImportResultDto.ImportErrorDetail(
                            lineNumber,
                            regNumber,
                            "Program code '" + programCode + "' does not match the currently scoped program '" + scopedProgram.getCode() + "'"
                    ));
                    continue;
                }

                Department rowDepartment = scopedDepartment;
                if (!csvDeptCode.isEmpty()) {
                    var deptOpt = departmentRepository.findByCodeIgnoreCase(csvDeptCode);
                    if (deptOpt.isEmpty()) {
                        failed++;
                        errors.add(new BulkImportResultDto.ImportErrorDetail(
                                lineNumber, regNumber,
                                "Department with code '" + csvDeptCode + "' does not exist"
                        ));
                        continue;
                    }
                    rowDepartment = deptOpt.get();
                    if (rowDepartment.getProgram() != null && !rowDepartment.getProgram().getId().equals(programOpt.get().getId())) {
                        failed++;
                        errors.add(new BulkImportResultDto.ImportErrorDetail(
                                lineNumber, regNumber,
                                "Department '" + csvDeptCode + "' does not belong to program '" + programCode + "'"
                        ));
                        continue;
                    }
                    if (scopedDepartment != null && !rowDepartment.getId().equals(scopedDepartment.getId())) {
                        failed++;
                        errors.add(new BulkImportResultDto.ImportErrorDetail(
                                lineNumber, regNumber,
                                "Department '" + csvDeptCode + "' does not match selected department '" + scopedDepartment.getCode() + "'"
                        ));
                        continue;
                    }
                }

                AcademicYear rowAcademicYear = scopedAcademicYear;
                if (!csvAcademicYearName.isEmpty()) {
                    var yearOpt = academicYearRepository.findByName(csvAcademicYearName);
                    if (yearOpt.isEmpty()) {
                        failed++;
                        errors.add(new BulkImportResultDto.ImportErrorDetail(
                                lineNumber, regNumber,
                                "Academic Year '" + csvAcademicYearName + "' does not exist"
                        ));
                        continue;
                    }
                    rowAcademicYear = yearOpt.get();
                }

                // Check or create User
                User user;
                var userOpt = userRepository.findByEmailIgnoreCase(email);
                if (userOpt.isPresent()) {
                    user = userOpt.get();
                    if (studentRepository.existsByUserId(user.getId())) {
                        failed++;
                        errors.add(new BulkImportResultDto.ImportErrorDetail(
                                lineNumber,
                                email,
                                "User account with email " + email + " is already associated with a student record"
                        ));
                        continue;
                    }
                    user.getRoles().add(studentRole);
                    userRepository.save(user);
                } else {
                    user = User.builder()
                            .email(email)
                            .firstName(firstName)
                            .lastName(lastName)
                            .passwordHash(passwordEncoder.encode("Student@123"))
                            .isActive(true)
                            .roles(new HashSet<>(Set.of(studentRole)))
                            .build();
                    user = userRepository.save(user);
                }

                Student student = Student.builder()
                        .user(user)
                        .program(programOpt.get())
                        .department(rowDepartment)
                        .academicYear(rowAcademicYear)
                        .admissionAcademicYear(rowAcademicYear)
                        .registrationNumber(regNumber)
                        .yearOfStudy(yearOfStudy)
                        .section(csvSection)
                        .isActive(true)
                        .build();

                Student savedStudent = studentRepository.save(student);
                if (scopedOffering != null
                        && !enrollmentRepository.existsByStudentIdAndCourseOfferingId(savedStudent.getId(), scopedOffering.getId())) {
                    if (activeEnrolled < scopedOffering.getMaxStudents()) {
                        Enrollment enrollment = Enrollment.builder()
                                .student(savedStudent)
                                .courseOffering(scopedOffering)
                                .enrolledDate(java.time.LocalDate.now())
                                .status(EnrollmentStatus.ACTIVE)
                                .enrollmentSource(com.oes.onlineexamsystem.academic.entity.EnrollmentSource.BULK_CSV)
                                .reason("Imported via CSV")
                                .build();
                        enrollmentRepository.save(enrollment);
                        activeEnrolled++;
                    } else {
                        errors.add(new BulkImportResultDto.ImportErrorDetail(
                                lineNumber,
                                regNumber,
                                "Student profile created, but could not auto-enroll because course assignment capacity (" + scopedOffering.getMaxStudents() + ") was reached"
                        ));
                    }
                }
                success++;
            }
        } catch (Exception e) {
            throw new BusinessRuleException("Failed to process student CSV file: " + e.getMessage());
        }

        return BulkImportResultDto.builder()
                .totalRecords(total)
                .successfulRecords(success)
                .failedRecords(failed)
                .errors(errors)
                .build();
    }
}
