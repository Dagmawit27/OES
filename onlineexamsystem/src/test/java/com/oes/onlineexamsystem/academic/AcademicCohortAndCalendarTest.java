package com.oes.onlineexamsystem.academic;

import com.oes.onlineexamsystem.academic.dto.BulkEnrollmentRequest;
import com.oes.onlineexamsystem.academic.dto.BulkEnrollmentResultDto;
import com.oes.onlineexamsystem.academic.dto.CourseOfferingDto;
import com.oes.onlineexamsystem.academic.dto.EligibleStudentDto;
import com.oes.onlineexamsystem.academic.dto.EnrollmentDto;
import com.oes.onlineexamsystem.academic.dto.SemesterDto;
import com.oes.onlineexamsystem.academic.entity.*;
import com.oes.onlineexamsystem.academic.repository.*;
import com.oes.onlineexamsystem.academic.service.AcademicYearService;
import com.oes.onlineexamsystem.academic.service.CourseOfferingService;
import com.oes.onlineexamsystem.academic.service.EnrollmentService;
import com.oes.onlineexamsystem.academic.service.InstructorService;
import com.oes.onlineexamsystem.common.audit.AuditLogService;
import com.oes.onlineexamsystem.common.exception.BusinessRuleException;
import com.oes.onlineexamsystem.user.entity.User;
import com.oes.onlineexamsystem.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AcademicCohortAndCalendarTest {

    @Mock
    private AcademicYearRepository academicYearRepository;
    @Mock
    private SemesterRepository semesterRepository;
    @Mock
    private EnrollmentRepository enrollmentRepository;
    @Mock
    private StudentRepository studentRepository;
    @Mock
    private CourseOfferingRepository courseOfferingRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ProgramRepository programRepository;
    @Mock
    private InstructorRepository instructorRepository;
    @Mock
    private AuditLogService auditLogService;

    @Test
    void semesterCannotExceedParentAcademicYearDatesOrOverlap() {
        AcademicYearService service = new AcademicYearService(academicYearRepository, semesterRepository, auditLogService);
        LocalDate yearStart = LocalDate.now().plusDays(10);
        LocalDate yearEnd = LocalDate.now().plusDays(200);
        AcademicYear year = AcademicYear.builder()
                .id(1L)
                .name("2027")
                .startDate(yearStart)
                .endDate(yearEnd)
                .isActive(true)
                .build();

        when(academicYearRepository.findById(1L)).thenReturn(Optional.of(year));

        SemesterDto tooLong = SemesterDto.builder()
                .academicYearId(1L)
                .name("Sem 1")
                .semesterNumber(1)
                .startDate(yearStart)
                .endDate(yearEnd.plusDays(1))
                .build();
        assertThrows(BusinessRuleException.class, () -> service.createSemester(tooLong));

        Semester existingSem1 = Semester.builder()
                .id(10L)
                .academicYear(year)
                .name("Sem 1")
                .semesterNumber(1)
                .startDate(yearStart)
                .endDate(yearStart.plusDays(80))
                .isActive(true)
                .build();
        when(semesterRepository.findByAcademicYearId(1L)).thenReturn(List.of(existingSem1));

        SemesterDto overlappingSem2 = SemesterDto.builder()
                .academicYearId(1L)
                .name("Sem 2")
                .semesterNumber(2)
                .startDate(yearStart.plusDays(75))
                .endDate(yearEnd)
                .build();
        assertThrows(BusinessRuleException.class, () -> service.createSemester(overlappingSem2));

        SemesterDto validSem2 = SemesterDto.builder()
                .academicYearId(1L)
                .name("Sem 2")
                .semesterNumber(2)
                .startDate(yearStart.plusDays(81))
                .endDate(yearEnd)
                .build();
        when(semesterRepository.save(any())).thenAnswer(inv -> {
            Semester s = inv.getArgument(0);
            s.setId(11L);
            return s;
        });
        SemesterDto created = service.createSemester(validSem2);
        assertEquals(11L, created.getId());
        assertTrue(Boolean.TRUE.equals(created.getIsActive()));
    }

    @Test
    void examValidationAllowsOnlyActiveOrNextUpcomingSemesterAndInBoundsDate() {
        AcademicYearService service = new AcademicYearService(academicYearRepository, semesterRepository, auditLogService);
        LocalDate today = LocalDate.now();
        AcademicYear activeYear = AcademicYear.builder().id(1L).name("2027").isActive(true).build();

        Semester activeSem1 = Semester.builder()
                .id(1L).academicYear(activeYear).name("Semester 1").semesterNumber(1)
                .startDate(today.minusDays(5)).endDate(today.plusDays(60)).isActive(true).build();
        Semester futureSem2 = Semester.builder()
                .id(2L).academicYear(activeYear).name("Semester 2").semesterNumber(2)
                .startDate(today.plusDays(61)).endDate(today.plusDays(150)).isActive(true).build();
        when(semesterRepository.findAll()).thenReturn(List.of(activeSem1, futureSem2));

        assertDoesNotThrow(() -> service.validateSemesterAllowedForExam(activeSem1, today.plusDays(10)));
        assertThrows(BusinessRuleException.class,
                () -> service.validateSemesterAllowedForExam(activeSem1, today.plusDays(70)));
        assertThrows(BusinessRuleException.class,
                () -> service.validateSemesterAllowedForExam(futureSem2, today.plusDays(70)));

        Semester upcomingSem1 = Semester.builder()
                .id(3L).academicYear(activeYear).name("2027 Semester 1").semesterNumber(1)
                .startDate(today.plusDays(10)).endDate(today.plusDays(180)).isActive(true).build();
        Semester upcomingSem2 = Semester.builder()
                .id(4L).academicYear(activeYear).name("2027 Semester 2").semesterNumber(2)
                .startDate(today.plusDays(181)).endDate(today.plusDays(350)).isActive(true).build();
        when(semesterRepository.findAll()).thenReturn(List.of(upcomingSem2, upcomingSem1));

        assertDoesNotThrow(() -> service.validateSemesterAllowedForExam(upcomingSem1, today.plusDays(20)));
        assertThrows(BusinessRuleException.class,
                () -> service.validateSemesterAllowedForExam(upcomingSem2, today.plusDays(200)));

        Semester inactiveSem = Semester.builder()
                .id(5L).academicYear(activeYear).name("Disabled").semesterNumber(3)
                .startDate(today.plusDays(10)).endDate(today.plusDays(180)).isActive(false).build();
        assertThrows(BusinessRuleException.class,
                () -> service.validateSemesterAllowedForExam(inactiveSem, today.plusDays(20)));
    }

    @Test
    void eligibleIdentificationMatchesSectionAndBulkConfirmRespectsCrossDepartmentRules() {
        EnrollmentService service = new EnrollmentService(
                enrollmentRepository,
                studentRepository,
                courseOfferingRepository,
                userRepository,
                programRepository,
                instructorRepository,
                auditLogService
        );

        Program csProg = Program.builder().id(1L).code("CS").name("BSc CS").build();
        Program itProg = Program.builder().id(2L).code("IT").name("BSc IT").build();
        Department compDept = Department.builder().id(5L).code("COMP").name("Computing").program(csProg).build();
        Department itDept = Department.builder().id(6L).code("ITD").name("IT Dept").program(itProg).build();
        AcademicYear ay = AcademicYear.builder().id(2L).name("2026/2027").isActive(true).build();
        Semester sem1 = Semester.builder().id(3L).name("Sem 1").academicYear(ay).isActive(true).build();
        Course cs202 = Course.builder().id(8L).code("CS202").name("Database Systems").department(compDept).build();

        CourseOffering offering = CourseOffering.builder()
                .id(11L)
                .course(cs202)
                .program(csProg)
                .semester(sem1)
                .studentYearLevel(2)
                .section("A")
                .maxStudents(50)
                .isActive(true)
                .build();

        User u1 = User.builder().id(1L).firstName("Student").lastName("A").email("a@college.edu").isActive(true).build();
        User u2 = User.builder().id(2L).firstName("Student").lastName("C").email("c@college.edu").isActive(true).build();
        User u3 = User.builder().id(3L).firstName("Student").lastName("D").email("d@college.edu").isActive(true).build();

        Student cs001 = Student.builder()
                .id(101L).user(u1).registrationNumber("CS001").program(csProg).department(compDept)
                .academicYear(ay).yearOfStudy(2).section("A").isActive(true).build();
        Student cs003 = Student.builder()
                .id(102L).user(u2).registrationNumber("CS003").program(csProg).department(compDept)
                .academicYear(ay).yearOfStudy(2).section("B").isActive(true).build();
        Student it001 = Student.builder()
                .id(103L).user(u3).registrationNumber("IT001").program(itProg).department(itDept)
                .academicYear(ay).yearOfStudy(2).section("A").isActive(true).build();

        when(courseOfferingRepository.findById(11L)).thenReturn(Optional.of(offering));
        when(enrollmentRepository.findByCourseOfferingId(11L)).thenReturn(List.of());
        when(studentRepository.findScopedStudents(1L, null, null, null, null, true))
                .thenReturn(List.of(cs001, cs003));
        when(studentRepository.findScopedStudents(null, null, null, null, null, true))
                .thenReturn(List.of(cs001, cs003, it001));

        // Default cohort review: Year 2 + Section A only
        List<EligibleStudentDto> defaultCohort = service.getEligibleStudentsForOffering(11L, false, false);
        assertEquals(1, defaultCohort.size());
        assertEquals(101L, defaultCohort.get(0).getStudentId());
        assertTrue(defaultCohort.get(0).isRecommendedSelected());

        // With All Sections toggle: both CS Year 2 Sec A & Sec B appear
        List<EligibleStudentDto> allSectionsCohort = service.getEligibleStudentsForOffering(11L, false, true);
        assertEquals(2, allSectionsCohort.size());
        assertTrue(allSectionsCohort.stream().filter(e -> e.getStudentId().equals(101L)).findFirst().orElseThrow().isRecommendedSelected());
        assertFalse(allSectionsCohort.stream().filter(e -> e.getStudentId().equals(102L)).findFirst().orElseThrow().isRecommendedSelected());

        // With Cross-Department toggle: IT001 also appears for manual exception review
        List<EligibleStudentDto> eligible = service.getEligibleStudentsForOffering(11L, true);
        assertEquals(3, eligible.size());
        assertTrue(eligible.stream().filter(e -> e.getStudentId().equals(101L)).findFirst().orElseThrow().isRecommendedSelected());
        assertFalse(eligible.stream().filter(e -> e.getStudentId().equals(102L)).findFirst().orElseThrow().isRecommendedSelected());
        assertFalse(eligible.stream().filter(e -> e.getStudentId().equals(103L)).findFirst().orElseThrow().isRecommendedSelected());

        when(enrollmentRepository.countByCourseOfferingIdAndStatus(11L, EnrollmentStatus.ACTIVE)).thenReturn(0L);
        when(studentRepository.findById(101L)).thenReturn(Optional.of(cs001));
        when(studentRepository.findById(103L)).thenReturn(Optional.of(it001));
        when(enrollmentRepository.findByStudentIdAndCourseOfferingId(101L, 11L)).thenReturn(Optional.empty());

        BulkEnrollmentResultDto result = service.confirmBulkEnrollment(BulkEnrollmentRequest.builder()
                .courseOfferingId(11L)
                .studentIds(List.of(101L, 103L))
                .allowCrossDepartment(false)
                .reason("Cohort review")
                .build());
        assertEquals(1, result.getEnrolledCount());
        assertEquals(1, result.getFailedCount());
    }

    @Test
    void courseAssignmentAndEnrollmentEnforceYearLevelInstructorDepartmentAndAllSections() {
        CourseRepository courseRepo = mock(CourseRepository.class);
        InstructorService insService = mock(InstructorService.class);
        CourseOfferingService offeringService = new CourseOfferingService(
                courseOfferingRepository,
                courseRepo,
                semesterRepository,
                instructorRepository,
                programRepository,
                enrollmentRepository,
                insService,
                auditLogService
        );
        EnrollmentService enrollmentService = new EnrollmentService(
                enrollmentRepository,
                studentRepository,
                courseOfferingRepository,
                userRepository,
                programRepository,
                instructorRepository,
                auditLogService
        );

        Program csProg = Program.builder().id(1L).code("CS").name("BSc CS").build();
        Department compDept = Department.builder().id(5L).code("COMP").name("Computing").program(csProg).build();
        Department itDept = Department.builder().id(6L).code("IT").name("IT").program(csProg).build();
        AcademicYear ay = AcademicYear.builder().id(2L).name("2026/2027").isActive(true).build();
        Semester sem1 = Semester.builder().id(3L).name("Sem 1").academicYear(ay).isActive(true).build();
        Course cs101Year1 = Course.builder().id(8L).code("CS101").name("Intro CS").department(compDept).yearLevel(1).build();

        User insUser1 = User.builder().id(20L).firstName("Alice").lastName("Comp").isActive(true).build();
        User insUser2 = User.builder().id(21L).firstName("Bob").lastName("IT").isActive(true).build();
        Instructor compInstructor = Instructor.builder().id(30L).user(insUser1).department(compDept).employeeId("INS-030").build();
        Instructor itInstructor = Instructor.builder().id(31L).user(insUser2).department(itDept).employeeId("INS-031").build();

        when(courseOfferingRepository.existsByCourseIdAndSemesterIdAndSection(any(), any(), any())).thenReturn(false);
        when(courseRepo.findById(8L)).thenReturn(Optional.of(cs101Year1));
        when(semesterRepository.findById(3L)).thenReturn(Optional.of(sem1));
        when(programRepository.findById(1L)).thenReturn(Optional.of(csProg));
        when(instructorRepository.findById(30L)).thenReturn(Optional.of(compInstructor));
        when(instructorRepository.findById(31L)).thenReturn(Optional.of(itInstructor));

        // 1. Year 1 course cannot be assigned to Year 2 students
        assertThrows(BusinessRuleException.class, () -> offeringService.createOffering(
                CourseOfferingDto.builder()
                        .courseId(8L).semesterId(3L).programId(1L)
                        .instructorId(30L).studentYearLevel(2).section("A")
                        .build()
        ));

        // 2. Instructor from IT department cannot be assigned to COMP department course
        assertThrows(BusinessRuleException.class, () -> offeringService.createOffering(
                CourseOfferingDto.builder()
                        .courseId(8L).semesterId(3L).programId(1L)
                        .instructorId(31L).studentYearLevel(1).section("A")
                        .build()
        ));

        // 3. Valid assignment with "ALL" sections & Year 1 succeeds
        when(courseOfferingRepository.save(any())).thenAnswer(inv -> {
            CourseOffering saved = inv.getArgument(0);
            saved.setId(55L);
            return saved;
        });
        CourseOfferingDto createdAll = offeringService.createOffering(
                CourseOfferingDto.builder()
                        .courseId(8L).semesterId(3L).programId(1L)
                        .instructorId(30L).studentYearLevel(1).section("All Sections")
                        .build()
        );
        assertEquals("ALL", createdAll.getSection());
        assertEquals(1, createdAll.getStudentYearLevel());

        // 4. Enrollment blocks Year 2 student from Year 1 offering, and Section "ALL" selects both Sec A & Sec B Year 1 students
        CourseOffering year1AllSections = CourseOffering.builder()
                .id(55L).course(cs101Year1).program(csProg).semester(sem1)
                .instructor(compInstructor).studentYearLevel(1).section("ALL").maxStudents(100).isActive(true)
                .build();
        Student year2Student = Student.builder()
                .id(201L).user(User.builder().id(40L).firstName("Yr2").lastName("Stu").email("y2@c.edu").isActive(true).build())
                .registrationNumber("CS201").program(csProg).department(compDept).academicYear(ay).yearOfStudy(2).section("A").isActive(true)
                .build();
        Student year1SecA = Student.builder()
                .id(202L).user(User.builder().id(41L).firstName("Yr1").lastName("A").email("y1a@c.edu").isActive(true).build())
                .registrationNumber("CS101A").program(csProg).department(compDept).academicYear(ay).yearOfStudy(1).section("A").isActive(true)
                .build();
        Student year1SecB = Student.builder()
                .id(203L).user(User.builder().id(42L).firstName("Yr1").lastName("B").email("y1b@c.edu").isActive(true).build())
                .registrationNumber("CS101B").program(csProg).department(compDept).academicYear(ay).yearOfStudy(1).section("B").isActive(true)
                .build();

        when(courseOfferingRepository.findById(55L)).thenReturn(Optional.of(year1AllSections));
        when(studentRepository.findById(201L)).thenReturn(Optional.of(year2Student));
        assertThrows(BusinessRuleException.class, () -> enrollmentService.enrollStudent(
                EnrollmentDto.builder().studentId(201L).courseOfferingId(55L).build()
        ));

        when(enrollmentRepository.findByCourseOfferingId(55L)).thenReturn(List.of());
        when(studentRepository.findScopedStudents(1L, null, null, null, null, true))
                .thenReturn(List.of(year1SecA, year1SecB, year2Student));
        List<EligibleStudentDto> allSecEligible = enrollmentService.getEligibleStudentsForOffering(55L, false, false);
        assertEquals(2, allSecEligible.size());
        assertTrue(allSecEligible.stream().allMatch(EligibleStudentDto::isRecommendedSelected));
    }
}
