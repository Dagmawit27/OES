package com.oes.onlineexamsystem.academic.service;

import com.oes.onlineexamsystem.academic.dto.CourseDto;
import com.oes.onlineexamsystem.academic.entity.Course;
import com.oes.onlineexamsystem.academic.entity.Department;
import com.oes.onlineexamsystem.academic.repository.CourseRepository;
import com.oes.onlineexamsystem.academic.repository.DepartmentRepository;
import com.oes.onlineexamsystem.academic.repository.ProgramRepository;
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
        key = "#departmentId != null ? 'department_' + #departmentId + (#programId != null ? '_program_' + #programId : '') : (#programId != null ? 'program_' + #programId : 'all')"
    )
    public List<CourseDto> getScopedCourses(Long departmentId, Long programId) {
        if (departmentId != null) {
            Department department = departmentRepository.findById(departmentId)
                    .orElseThrow(() -> new ResourceNotFoundException("Department", "id", departmentId));
            if (programId != null && !department.getProgram().getId().equals(programId)) {
                return List.of();
            }
            return courseRepository.findByDepartmentId(departmentId).stream()
                    .map(CourseDto::fromEntity)
                    .toList();
        }
        if (programId != null) {
            if (!programRepository.existsById(programId)) {
                throw new ResourceNotFoundException("Program", "id", programId);
            }
            return courseRepository.findByDepartmentProgramId(programId).stream()
                    .map(CourseDto::fromEntity)
                    .toList();
        }
        return getAllCourses();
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

        Course course = Course.builder()
                .department(department)
                .name(dto.getName().trim())
                .code(dto.getCode().trim().toUpperCase())
                .description(dto.getDescription())
                .credits(dto.getCredits() != null ? dto.getCredits() : 3)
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
        if (dto.getIsActive() != null) {
            course.setIsActive(dto.getIsActive());
        }

        return CourseDto.fromEntity(courseRepository.save(course));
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
