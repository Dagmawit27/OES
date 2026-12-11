package com.oes.onlineexamsystem.academic.service;

import com.oes.onlineexamsystem.academic.dto.DepartmentDto;
import com.oes.onlineexamsystem.academic.entity.Department;
import com.oes.onlineexamsystem.academic.entity.Program;
import com.oes.onlineexamsystem.academic.repository.DepartmentRepository;
import com.oes.onlineexamsystem.academic.repository.ProgramRepository;
import com.oes.onlineexamsystem.common.exception.DuplicateResourceException;
import com.oes.onlineexamsystem.common.exception.ResourceNotFoundException;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.Caching;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final ProgramRepository programRepository;

    public DepartmentService(
            DepartmentRepository departmentRepository,
            ProgramRepository programRepository) {
        this.departmentRepository = departmentRepository;
        this.programRepository = programRepository;
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "departments", key = "'all'")
    public List<DepartmentDto> getAllDepartments() {
        return departmentRepository.findAll().stream()
                .map(DepartmentDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "departmentsByProgram", key = "#programId")
    public List<DepartmentDto> getDepartmentsByProgram(Long programId) {
        if (!programRepository.existsById(programId)) {
            throw new ResourceNotFoundException("Program", "id", programId);
        }
        return departmentRepository.findByProgramId(programId).stream()
                .map(DepartmentDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "departmentById", key = "#id")
    public DepartmentDto getDepartmentById(Long id) {
        Department dept = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", "id", id));
        return DepartmentDto.fromEntity(dept);
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "departments", allEntries = true),
        @CacheEvict(value = "departmentsByProgram", allEntries = true),
        @CacheEvict(value = "departmentById", allEntries = true)
    })
    public DepartmentDto createDepartment(DepartmentDto dto) {
        Program program = programRepository.findById(dto.getProgramId())
                .orElseThrow(() -> new ResourceNotFoundException("Program", "id", dto.getProgramId()));

        String trimmedCode = dto.getCode().trim().toUpperCase();
        String trimmedName = dto.getName().trim();

        if (departmentRepository.existsByCodeIgnoreCase(trimmedCode)) {
            throw new DuplicateResourceException("Department", "code", dto.getCode());
        }
        if (departmentRepository.existsByProgramIdAndNameIgnoreCase(program.getId(), trimmedName)) {
            throw new DuplicateResourceException("Department", "name", dto.getName());
        }

        Department department = Department.builder()
                .program(program)
                .name(trimmedName)
                .code(trimmedCode)
                .description(dto.getDescription())
                .isActive(dto.getIsActive() != null ? dto.getIsActive() : true)
                .build();

        return DepartmentDto.fromEntity(departmentRepository.save(department));
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "departments", allEntries = true),
        @CacheEvict(value = "departmentsByProgram", allEntries = true),
        @CacheEvict(value = "departmentById", key = "#id"),
        @CacheEvict(value = "courses", allEntries = true),
        @CacheEvict(value = "coursesByScope", allEntries = true),
        @CacheEvict(value = "courseById", allEntries = true),
        @CacheEvict(value = "instructors", allEntries = true),
        @CacheEvict(value = "instructorsByScope", allEntries = true),
        @CacheEvict(value = "instructorByUserId", allEntries = true),
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", allEntries = true),
        @CacheEvict(value = "examinationById", allEntries = true)
    })
    public DepartmentDto updateDepartment(Long id, DepartmentDto dto) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", "id", id));

        Program program = programRepository.findById(dto.getProgramId())
                .orElseThrow(() -> new ResourceNotFoundException("Program", "id", dto.getProgramId()));

        String trimmedName = dto.getName().trim();
        if (departmentRepository.existsByProgramIdAndNameIgnoreCaseAndIdNot(program.getId(), trimmedName, id)) {
            throw new DuplicateResourceException("Department", "name", dto.getName());
        }

        department.setProgram(program);
        department.setName(trimmedName);
        department.setDescription(dto.getDescription());
        if (dto.getIsActive() != null) {
            department.setIsActive(dto.getIsActive());
        }

        return DepartmentDto.fromEntity(departmentRepository.save(department));
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "departments", allEntries = true),
        @CacheEvict(value = "departmentsByProgram", allEntries = true),
        @CacheEvict(value = "departmentById", key = "#id")
    })
    public void deactivateDepartment(Long id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", "id", id));
        department.setIsActive(false);
        departmentRepository.save(department);
    }
}
