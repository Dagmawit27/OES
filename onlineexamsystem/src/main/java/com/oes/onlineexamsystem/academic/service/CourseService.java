package com.oes.onlineexamsystem.academic.service;

import com.oes.onlineexamsystem.academic.dto.CourseDto;
import com.oes.onlineexamsystem.academic.entity.Course;
import com.oes.onlineexamsystem.academic.entity.Department;
import com.oes.onlineexamsystem.academic.repository.CourseRepository;
import com.oes.onlineexamsystem.academic.repository.DepartmentRepository;
import com.oes.onlineexamsystem.academic.repository.ProgramRepository;
import com.oes.onlineexamsystem.common.exception.BusinessRuleException;
import com.oes.onlineexamsystem.common.exception.DuplicateResourceException;
import com.oes.onlineexamsystem.common.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Caching;
import java.util.List;

@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final DepartmentRepository departmentRepository;
    private final ProgramRepository programRepository;

    public CourseService(CourseRepository courseRepository,
                         DepartmentRepository departmentRepository,
                         ProgramRepository programRepository) {
        this.courseRepository = courseRepository;
        this.departmentRepository = departmentRepository;
        this.programRepository = programRepository;
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "courses", key = "'all'")
    public List<CourseDto> getAllCourses() {
        return courseRepository.findAll().stream()
                .map(CourseDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    @Cacheable(
        value = "coursesByScope",
        key = "(#departmentId ?: 'all') + '_' + (#programId ?: 'all') + '_' + (#yearLevel ?: 'all')"
    )
    public List<CourseDto> getScopedCourses(Long departmentId, Long programId, Integer yearLevel) {
        if (departmentId != null) {
            Department department = departmentRepository.findById(departmentId)
                    .orElseThrow(() -> new ResourceNotFoundException("Department", "id", departmentId));
            if (programId != null && !department.getProgram().getId().equals(programId)) {
                return List.of();
            }
            List<Course> list = yearLevel != null
                    ? courseRepository.findByDepartmentIdAndYearLevel(departmentId, yearLevel)
                    : courseRepository.findByDepartmentId(departmentId);
            return list.stream().map(CourseDto::fromEntity).toList();
        }
        if (programId != null) {
            if (!programRepository.existsById(programId)) {
                throw new ResourceNotFoundException("Program", "id", programId);
            }
            List<Course> list = yearLevel != null
                    ? courseRepository.findByDepartmentProgramIdAndYearLevel(programId, yearLevel)
                    : courseRepository.findByDepartmentProgramId(programId);
            return list.stream().map(CourseDto::fromEntity).toList();
        }
        if (yearLevel != null) {
            return courseRepository.findByYearLevel(yearLevel).stream()
                    .map(CourseDto::fromEntity)
                    .toList();
        }
        return getAllCourses();
    }

    @Transactional(readOnly = true)
    public List<CourseDto> getScopedCourses(Long departmentId, Long programId) {
        return getScopedCourses(departmentId, programId, null);
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "courseById", key = "#id")
    public CourseDto getCourseById(Long id) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course", "id", id));
        return CourseDto.fromEntity(course);
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courses", allEntries = true),
        @CacheEvict(value = "coursesByScope", allEntries = true),
        @CacheEvict(value = "courseById", allEntries = true)
    })
    public CourseDto createCourse(CourseDto dto) {
        if (courseRepository.existsByCodeIgnoreCase(dto.getCode().trim())) {
            throw new DuplicateResourceException("Course", "code", dto.getCode());
        }

        Department department = departmentRepository.findById(dto.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department", "id", dto.getDepartmentId()));

        int yearLevel = resolveAndValidateYearLevel(dto.getYearLevel(), department, 1);

        Course course = Course.builder()
                .department(department)
                .name(dto.getName().trim())
                .code(dto.getCode().trim().toUpperCase())
                .description(dto.getDescription())
                .credits(dto.getCredits() != null ? dto.getCredits() : 3)
                .yearLevel(yearLevel)
                .isActive(dto.getIsActive() != null ? dto.getIsActive() : true)
                .build();

        return CourseDto.fromEntity(courseRepository.save(course));
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courses", allEntries = true),
        @CacheEvict(value = "coursesByScope", allEntries = true),
        @CacheEvict(value = "courseById", key = "#id"),
        @CacheEvict(value = "questionCategories", allEntries = true),
        @CacheEvict(value = "questionCategoriesByCourse", allEntries = true),
        @CacheEvict(value = "questionCategoryById", allEntries = true),
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", allEntries = true),
        @CacheEvict(value = "examinationById", allEntries = true)
    })
    public CourseDto updateCourse(Long id, CourseDto dto) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course", "id", id));

        if (!course.getDepartment().getId().equals(dto.getDepartmentId())) {
            Department department = departmentRepository.findById(dto.getDepartmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department", "id", dto.getDepartmentId()));
            course.setDepartment(department);
        }

        course.setName(dto.getName().trim());
        course.setDescription(dto.getDescription());
        if (dto.getCredits() != null) {
            course.setCredits(dto.getCredits());
        }
        if (dto.getYearLevel() != null) {
            course.setYearLevel(resolveAndValidateYearLevel(dto.getYearLevel(), course.getDepartment(), course.getYearLevel()));
        }
        if (dto.getIsActive() != null) {
            course.setIsActive(dto.getIsActive());
        }

        return CourseDto.fromEntity(courseRepository.save(course));
    }

    private int resolveAndValidateYearLevel(Integer requestedYear, Department department, Integer fallback) {
        int resolved = requestedYear != null ? requestedYear : (fallback != null ? fallback : 1);
        int maxYears = (department != null && department.getProgram() != null && department.getProgram().getDurationYears() != null)
                ? Math.max(department.getProgram().getDurationYears(), 5)
                : 5;
        if (resolved < 1 || resolved > maxYears) {
            throw new BusinessRuleException("Course year level must be between Year 1 and Year " + maxYears + ".");
        }
        return resolved;
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "courses", allEntries = true),
        @CacheEvict(value = "coursesByScope", allEntries = true),
        @CacheEvict(value = "courseById", key = "#id")
    })
    public void deactivateCourse(Long id) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course", "id", id));
        course.setIsActive(false);
        courseRepository.save(course);
    }
}
