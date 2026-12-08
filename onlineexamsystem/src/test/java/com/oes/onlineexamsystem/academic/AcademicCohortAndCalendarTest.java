package com.oes.onlineexamsystem.academic;

import com.oes.onlineexamsystem.academic.dto.SemesterDto;
import com.oes.onlineexamsystem.academic.entity.*;
import com.oes.onlineexamsystem.academic.repository.*;
import com.oes.onlineexamsystem.academic.service.AcademicYearService;
import com.oes.onlineexamsystem.academic.service.EnrollmentService;
import com.oes.onlineexamsystem.common.exception.BusinessRuleException;
import com.oes.onlineexamsystem.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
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

    @Test
    void semesterCannotExceedParentAcademicYearDatesOrOverlap() {
        AcademicYearService service = new AcademicYearService(academicYearRepository, semesterRepository);
        LocalDate yearStart = LocalDate.now().plusDays(10);
        LocalDate yearEnd = LocalDate.now().plusDays(200);
        AcademicYear year = AcademicYear.builder()
                .id(1L)
                .name("2027")
                .startDate(yearStart)
                .endDate(yearEnd)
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
    }

    @Test
    void examValidationAllowsOnlyActiveOrNextUpcomingSemesterAndInBoundsDate() {
        AcademicYearService service = new AcademicYearService(academicYearRepository, semesterRepository);
        LocalDate today = LocalDate.now();

        // Case 1: Active Semester exists -> block Semester 2
        Semester activeSem1 = Semester.builder()
                .id(1L).name("Semester 1").semesterNumber(1)
                .startDate(today.minusDays(5)).endDate(today.plusDays(60)).build();
        Semester futureSem2 = Semester.builder()
                .id(2L).name("Semester 2").semesterNumber(2)
                .startDate(today.plusDays(61)).endDate(today.plusDays(150)).build();
        when(semesterRepository.findAll()).thenReturn(List.of(activeSem1, futureSem2));

        assertDoesNotThrow(() -> service.validateSemesterAllowedForExam(activeSem1, today.plusDays(10)));
        assertThrows(BusinessRuleException.class,
                () -> service.validateSemesterAllowedForExam(activeSem1, today.plusDays(70)));
        assertThrows(BusinessRuleException.class,
                () -> service.validateSemesterAllowedForExam(futureSem2, today.plusDays(70)));

        // Case 2: No active semester yet -> allow earliest upcoming Sem 1, block Sem 2
        Semester upcomingSem1 = Semester.builder()
                .id(3L).name("2027 Semester 1").semesterNumber(1)
                .startDate(today.plusDays(10)).endDate(today.plusDays(180)).build();
        Semester upcomingSem2 = Semester.builder()
                .id(4L).name("2027 Semester 2").semesterNumber(2)
                .startDate(today.plusDays(181)).endDate(today.plusDays(350)).build();
        when(semesterRepository.findAll()).thenReturn(List.of(upcomingSem2, upcomingSem1));

        assertDoesNotThrow(() -> service.validateSemesterAllowedForExam(upcomingSem1, today.plusDays(20)));
        assertThrows(BusinessRuleException.class,
                () -> service.validateSemesterAllowedForExam(upcomingSem2, today.plusDays(200)));
    }

    @Test
    void autoEnrollMatchesCohortOfferingsAndPreservesSingleCourseDeactivations() {
        EnrollmentService service = new EnrollmentService(
                enrollmentRepository,
                studentRepository,
                courseOfferingRepository,
                userRepository,
                programRepository,
                instructorRepository
        );

        Department dept = Department.builder().id(5L).name("CS").build();
        AcademicYear ay = AcademicYear.builder().id(2L).name("2027").build();
        Student student = Student.builder()
                .id(100L)
                .department(dept)
                .academicYear(ay)
                .yearOfStudy(2)
                .build();

        CourseOffering c1 = CourseOffering.builder().id(11L).maxStudents(50).isActive(true).build();
        CourseOffering c2 = CourseOffering.builder().id(12L).maxStudents(50).isActive(true).build();

        when(courseOfferingRepository.findMatchingActiveOfferingsForCohort(5L, 2L, 2))
                .thenReturn(List.of(c1, c2));
        // c1 has no prior enrollment; c2 was previously DROPPED by admin -> must NOT be re-enrolled automatically
        when(enrollmentRepository.existsByStudentIdAndCourseOfferingId(100L, 11L)).thenReturn(false);
        when(enrollmentRepository.existsByStudentIdAndCourseOfferingId(100L, 12L)).thenReturn(true);
        when(enrollmentRepository.countByCourseOfferingIdAndStatus(11L, EnrollmentStatus.ACTIVE)).thenReturn(0L);

        service.autoEnrollStudentInCohortOfferings(student);

        ArgumentCaptor<Enrollment> captor = ArgumentCaptor.forClass(Enrollment.class);
        verify(enrollmentRepository, times(1)).save(captor.capture());
        assertEquals(11L, captor.getValue().getCourseOffering().getId());
        assertEquals(EnrollmentStatus.ACTIVE, captor.getValue().getStatus());
    }
}
