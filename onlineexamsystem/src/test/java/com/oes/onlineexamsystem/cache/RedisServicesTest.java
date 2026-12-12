package com.oes.onlineexamsystem.cache;

import com.oes.onlineexamsystem.academic.dto.AcademicYearDto;
import com.oes.onlineexamsystem.academic.dto.CourseDto;
import com.oes.onlineexamsystem.academic.dto.CourseOfferingDto;
import com.oes.onlineexamsystem.academic.dto.SemesterDto;
import com.oes.onlineexamsystem.academic.entity.Student;
import com.oes.onlineexamsystem.auth.dto.CachedUserAuth;
import com.oes.onlineexamsystem.auth.security.TokenBlacklistService;
import com.oes.onlineexamsystem.auth.security.UserAuthCacheService;
import com.oes.onlineexamsystem.auth.security.UserPrincipal;
import com.oes.onlineexamsystem.common.exception.BusinessRuleException;
import com.oes.onlineexamsystem.examination.dto.ExamQuestionDto;
import com.oes.onlineexamsystem.examination.dto.ExaminationDto;
import com.oes.onlineexamsystem.examination.entity.ExamQuestion;
import com.oes.onlineexamsystem.examination.entity.ExamStatus;
import com.oes.onlineexamsystem.examination.repository.ExamQuestionRepository;
import com.oes.onlineexamsystem.execution.dto.CachedExamPaperDto;
import com.oes.onlineexamsystem.execution.dto.ExamQuestionDeliveryDto;
import com.oes.onlineexamsystem.execution.dto.QuestionOptionDeliveryDto;
import com.oes.onlineexamsystem.execution.repository.AttemptPasscodeAttemptRepository;
import com.oes.onlineexamsystem.execution.service.ExamPaperCacheService;
import com.oes.onlineexamsystem.execution.service.PasscodeSecurityService;
import com.oes.onlineexamsystem.question.entity.Question;
import com.oes.onlineexamsystem.question.entity.QuestionOption;
import com.oes.onlineexamsystem.question.entity.QuestionType;
import com.oes.onlineexamsystem.question.repository.QuestionOptionRepository;
import com.oes.onlineexamsystem.schedule.entity.ExamSchedule;
import com.oes.onlineexamsystem.user.entity.Role;
import com.oes.onlineexamsystem.user.entity.RoleName;
import com.oes.onlineexamsystem.user.entity.User;
import com.oes.onlineexamsystem.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.data.redis.serializer.JacksonJsonRedisSerializer;
import org.springframework.security.crypto.password.PasswordEncoder;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RedisServicesTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private CacheManager cacheManager;
    @Mock
    private Cache byIdCache;
    @Mock
    private Cache byEmailCache;
    @Mock
    private ExamQuestionRepository examQuestionRepository;
    @Mock
    private QuestionOptionRepository questionOptionRepository;
    @Mock
    private StringRedisTemplate redisTemplate;
    @Mock
    private ValueOperations<String, String> valueOperations;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private AttemptPasscodeAttemptRepository passcodeAttemptRepository;

    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        objectMapper = JsonMapper.builder().build();
    }

    @Test
    void jacksonRedisSerializersRoundTripCachedDtos() {
        JacksonJsonRedisSerializer<CachedUserAuth> authSerializer =
                new JacksonJsonRedisSerializer<>(objectMapper, objectMapper.constructType(CachedUserAuth.class));
        CachedUserAuth authDto = CachedUserAuth.builder()
                .id(1L)
                .email("admin@college.edu")
                .passwordHash("hashed")
                .firstName("Admin")
                .lastName("User")
                .active(true)
                .roles(List.of("ROLE_ADMIN"))
                .build();
        CachedUserAuth authDecoded = authSerializer.deserialize(authSerializer.serialize(authDto));
        assertNotNull(authDecoded);
        assertEquals("admin@college.edu", authDecoded.getEmail());
        UserPrincipal principal = authDecoded.toUserPrincipal();
        assertTrue(principal.isEnabled());
        assertEquals(1, principal.getAuthorities().size());

        JacksonJsonRedisSerializer<CachedExamPaperDto> paperSerializer =
                new JacksonJsonRedisSerializer<>(objectMapper, objectMapper.constructType(CachedExamPaperDto.class));
        CachedExamPaperDto paperDto = CachedExamPaperDto.builder()
                .examinationId(10L)
                .totalQuestions(1)
                .questions(List.of(ExamQuestionDeliveryDto.builder()
                        .examQuestionId(100L)
                        .questionId(200L)
                        .questionOrder(1)
                        .marks(BigDecimal.valueOf(5))
                        .questionText("What is 2+2?")
                        .questionType(QuestionType.SINGLE_CHOICE)
                        .options(List.of(QuestionOptionDeliveryDto.builder()
                                .id(1000L)
                                .optionOrder(1)
                                .optionText("4")
                                .build()))
                        .build()))
                .build();
        CachedExamPaperDto paperDecoded = paperSerializer.deserialize(paperSerializer.serialize(paperDto));
        assertNotNull(paperDecoded);
        assertEquals(1, paperDecoded.getTotalQuestions());
        assertEquals("4", paperDecoded.getQuestions().get(0).getOptions().get(0).getOptionText());

        JacksonJsonRedisSerializer<ExaminationDto> examSerializer =
                new JacksonJsonRedisSerializer<>(objectMapper, objectMapper.constructType(ExaminationDto.class));
        ExaminationDto examDto = ExaminationDto.builder()
                .id(10L)
                .title("Midterm")
                .totalMarks(BigDecimal.TEN)
                .passingMarks(BigDecimal.valueOf(5))
                .status(ExamStatus.APPROVED)
                .createdAt(Instant.now())
                .questions(List.of(ExamQuestionDto.builder()
                        .id(100L)
                        .examinationId(10L)
                        .questionId(200L)
                        .questionOrder(1)
                        .marks(BigDecimal.TEN)
                        .build()))
                .build();
        ExaminationDto examDecoded = examSerializer.deserialize(examSerializer.serialize(examDto));
        assertNotNull(examDecoded);
        assertEquals("Midterm", examDecoded.getTitle());
        assertEquals(ExamStatus.APPROVED, examDecoded.getStatus());

        JacksonJsonRedisSerializer<AcademicYearDto> yearSerializer =
                new JacksonJsonRedisSerializer<>(objectMapper, objectMapper.constructType(AcademicYearDto.class));
        AcademicYearDto yearDto = AcademicYearDto.builder()
                .id(2L)
                .name("2026/2027")
                .startDate(java.time.LocalDate.of(2026, 9, 1))
                .endDate(java.time.LocalDate.of(2027, 6, 30))
                .isCurrent(true)
                .isActive(true)
                .build();
        AcademicYearDto yearDecoded = yearSerializer.deserialize(yearSerializer.serialize(yearDto));
        assertNotNull(yearDecoded);
        assertEquals("2026/2027", yearDecoded.getName());
        assertTrue(Boolean.TRUE.equals(yearDecoded.getIsActive()));

        JacksonJsonRedisSerializer<SemesterDto> semesterSerializer =
                new JacksonJsonRedisSerializer<>(objectMapper, objectMapper.constructType(SemesterDto.class));
        SemesterDto semesterDto = SemesterDto.builder()
                .id(4L)
                .academicYearId(2L)
                .academicYearName("2026/2027")
                .name("Semester 1")
                .semesterNumber(1)
                .startDate(java.time.LocalDate.of(2026, 9, 1))
                .endDate(java.time.LocalDate.of(2027, 1, 31))
                .isCurrent(true)
                .isActive(true)
                .build();
        SemesterDto semesterDecoded = semesterSerializer.deserialize(semesterSerializer.serialize(semesterDto));
        assertNotNull(semesterDecoded);
        assertEquals("Semester 1", semesterDecoded.getName());
        assertTrue(Boolean.TRUE.equals(semesterDecoded.getIsActive()));

        JacksonJsonRedisSerializer<CourseOfferingDto> offeringSerializer =
                new JacksonJsonRedisSerializer<>(objectMapper, objectMapper.constructType(CourseOfferingDto.class));
        CourseOfferingDto offeringDto = CourseOfferingDto.builder()
                .id(9L)
                .courseId(3L)
                .courseCode("CS202")
                .courseName("Database Systems")
                .semesterId(4L)
                .semesterName("Semester 1")
                .academicYearId(2L)
                .academicYearName("2026/2027")
                .programId(1L)
                .programName("BSc Computer Science")
                .departmentId(1L)
                .departmentName("Computing")
                .studentYearLevel(2)
                .section("A")
                .enrolledStudentsCount(42L)
                .isActive(true)
                .build();
        CourseOfferingDto offeringDecoded = offeringSerializer.deserialize(offeringSerializer.serialize(offeringDto));
        assertNotNull(offeringDecoded);
        assertEquals("CS202", offeringDecoded.getCourseCode());
        assertEquals(42L, offeringDecoded.getEnrolledStudentsCount());

        JacksonJsonRedisSerializer<CourseDto> courseSerializer =
                new JacksonJsonRedisSerializer<>(objectMapper, objectMapper.constructType(CourseDto.class));
        CourseDto courseDto = CourseDto.builder()
                .id(3L)
                .departmentId(1L)
                .departmentName("Computing")
                .programId(1L)
                .programCode("CS")
                .programName("BSc Computer Science")
                .name("Database Systems")
                .code("CS202")
                .credits(3)
                .yearLevel(2)
                .isActive(true)
                .build();
        CourseDto courseDecoded = courseSerializer.deserialize(courseSerializer.serialize(courseDto));
        assertNotNull(courseDecoded);
        assertEquals(2, courseDecoded.getYearLevel());
        assertEquals("CS202", courseDecoded.getCode());
    }

    @Test
    void userAuthCacheServiceMapsAndEvictsBothKeys() {
        Role role = new Role();
        role.setName(RoleName.ROLE_ADMIN);
        User user = User.builder()
                .id(7L)
                .email("Test@College.edu")
                .passwordHash("pw")
                .firstName("Test")
                .lastName("User")
                .isActive(true)
                .roles(Set.of(role))
                .build();

        when(userRepository.findByEmailIgnoreCase("test@college.edu")).thenReturn(Optional.of(user));
        when(cacheManager.getCache("userAuthById")).thenReturn(byIdCache);
        when(cacheManager.getCache("userAuthByEmail")).thenReturn(byEmailCache);

        UserAuthCacheService service = new UserAuthCacheService(userRepository, cacheManager);
        CachedUserAuth loaded = service.getByEmail("  test@college.edu  ");
        assertEquals(7L, loaded.getId());
        assertEquals(List.of("ROLE_ADMIN"), loaded.getRoles());

        service.evictUserAuth(7L, "Test@College.edu");
        verify(byIdCache).evict(7L);
        verify(byEmailCache).evict("test@college.edu");
    }

    @Test
    void examPaperCacheServiceAssemblesDeliveryQuestions() {
        Question q = Question.builder()
                .id(20L)
                .questionText("Capital of France?")
                .questionType(QuestionType.SINGLE_CHOICE)
                .build();
        ExamQuestion eq = ExamQuestion.builder()
                .id(5L)
                .question(q)
                .questionOrder(1)
                .marks(BigDecimal.valueOf(2))
                .build();
        QuestionOption opt = QuestionOption.builder()
                .id(99L)
                .question(q)
                .optionOrder(1)
                .optionText("Paris")
                .isCorrect(true)
                .build();

        when(examQuestionRepository.findByExaminationIdOrderByQuestionOrderAsc(10L)).thenReturn(List.of(eq));
        when(questionOptionRepository.findByQuestionIdOrderByOptionOrderAsc(20L)).thenReturn(List.of(opt));

        ExamPaperCacheService service = new ExamPaperCacheService(examQuestionRepository, questionOptionRepository);
        CachedExamPaperDto paper = service.getExamPaper(10L);

        assertEquals(10L, paper.getExaminationId());
        assertEquals(1, paper.getTotalQuestions());
        assertEquals("Paris", paper.getQuestions().get(0).getOptions().get(0).getOptionText());
    }

    @Test
    void tokenBlacklistServiceDetectsDirectAndUserCutoffRevocations() {
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        TokenBlacklistService service = new TokenBlacklistService(redisTemplate);

        service.blacklistToken("jwt-1", 60_000L);
        verify(valueOperations).set(startsWith("auth:blacklist:token:"), eq("1"), eq(Duration.ofMillis(60_000L)));

        when(redisTemplate.hasKey(startsWith("auth:blacklist:token:"))).thenReturn(false);
        long cutoff = System.currentTimeMillis();
        when(valueOperations.get("auth:revoked-before:user:5")).thenReturn(String.valueOf(cutoff));

        assertTrue(service.isTokenRevoked("jwt-1", 5L, new Date(cutoff - 1000)));
        assertFalse(service.isTokenRevoked("jwt-1", 5L, new Date(cutoff + 1000)));
    }

    @Test
    void passcodeSecurityServiceUsesRedisRateLimitCounterAndFallsBackSafely() {
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        PasscodeSecurityService service =
                new PasscodeSecurityService(passwordEncoder, passcodeAttemptRepository, redisTemplate);

        ExamSchedule schedule = new ExamSchedule();
        schedule.setId(3L);
        schedule.setPasscodeHash1("hash1");
        Student student = new Student();
        student.setId(11L);

        when(valueOperations.get("passcode:fail:3:11")).thenReturn("5");
        assertThrows(BusinessRuleException.class, () -> service.checkRateLimit(schedule, student));
        verifyNoInteractions(passcodeAttemptRepository);

        when(valueOperations.get("passcode:fail:3:11")).thenReturn("0");
        when(passwordEncoder.matches("9999", "hash1")).thenReturn(false);
        when(valueOperations.increment("passcode:fail:3:11")).thenReturn(1L);

        assertThrows(BusinessRuleException.class,
                () -> service.verifyInitialStartPasscode(schedule, student, "9999", "127.0.0.1"));
        verify(redisTemplate).expire("passcode:fail:3:11", Duration.ofMinutes(5));

        when(passwordEncoder.matches("1234", "hash1")).thenReturn(true);
        service.verifyInitialStartPasscode(schedule, student, "1234", "127.0.0.1");
        verify(redisTemplate).delete("passcode:fail:3:11");
    }
}
