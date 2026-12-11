package com.oes.onlineexamsystem.academic.service;

import com.oes.onlineexamsystem.academic.dto.ProgramDto;
import com.oes.onlineexamsystem.academic.entity.Program;
import com.oes.onlineexamsystem.academic.repository.ProgramRepository;
import com.oes.onlineexamsystem.common.exception.BusinessRuleException;
import com.oes.onlineexamsystem.common.exception.DuplicateResourceException;
import com.oes.onlineexamsystem.common.exception.ResourceNotFoundException;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.Caching;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProgramService {

    private final ProgramRepository programRepository;

    public ProgramService(ProgramRepository programRepository) {
        this.programRepository = programRepository;
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "programs", key = "'all'")
    public List<ProgramDto> getAllPrograms() {
        return programRepository.findAll().stream()
                .map(ProgramDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "programById", key = "#id")
    public ProgramDto getProgramById(Long id) {
        Program program = programRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Program", "id", id));
        return ProgramDto.fromEntity(program);
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "programs", allEntries = true),
        @CacheEvict(value = "programById", allEntries = true)
    })
    public ProgramDto createProgram(ProgramDto dto) {
        String normalizedCode = dto.getCode().trim().toUpperCase();
        if (programRepository.existsByCodeIgnoreCase(normalizedCode)) {
            throw new DuplicateResourceException("Program", "code", dto.getCode());
        }
        if (dto.getDurationYears() != null && dto.getDurationYears() < 1) {
            throw new BusinessRuleException("Program duration must be at least 1 year");
        }

        Program program = Program.builder()
                .name(dto.getName().trim())
                .code(normalizedCode)
                .degreeType(dto.getDegreeType().trim())
                .durationYears(dto.getDurationYears() != null ? dto.getDurationYears() : 4)
                .isActive(dto.getIsActive() != null ? dto.getIsActive() : true)
                .build();

        return ProgramDto.fromEntity(programRepository.save(program));
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "programs", allEntries = true),
        @CacheEvict(value = "programById", key = "#id"),
        @CacheEvict(value = "departments", allEntries = true),
        @CacheEvict(value = "departmentsByProgram", key = "#id"),
        @CacheEvict(value = "departmentById", allEntries = true),
        @CacheEvict(value = "courses", allEntries = true),
        @CacheEvict(value = "coursesByScope", allEntries = true),
        @CacheEvict(value = "courseById", allEntries = true),
        @CacheEvict(value = "courseOfferings", allEntries = true),
        @CacheEvict(value = "courseOfferingsByScope", allEntries = true),
        @CacheEvict(value = "courseOfferingsBySemester", allEntries = true),
        @CacheEvict(value = "courseOfferingsByInstructor", allEntries = true),
        @CacheEvict(value = "courseOfferingById", allEntries = true),
        @CacheEvict(value = "examinationById", allEntries = true)
    })
    public ProgramDto updateProgram(Long id, ProgramDto dto) {
        Program program = programRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Program", "id", id));

        String normalizedCode = dto.getCode().trim().toUpperCase();
        programRepository.findByCodeIgnoreCase(normalizedCode)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException("Program", "code", dto.getCode());
                });

        if (dto.getDurationYears() != null && dto.getDurationYears() < 1) {
            throw new BusinessRuleException("Program duration must be at least 1 year");
        }

        program.setName(dto.getName().trim());
        program.setCode(normalizedCode);
        program.setDegreeType(dto.getDegreeType().trim());
        if (dto.getDurationYears() != null) {
            program.setDurationYears(dto.getDurationYears());
        }
        if (dto.getIsActive() != null) {
            program.setIsActive(dto.getIsActive());
        }

        return ProgramDto.fromEntity(programRepository.save(program));
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "programs", allEntries = true),
        @CacheEvict(value = "programById", key = "#id"),
        @CacheEvict(value = "departments", allEntries = true),
        @CacheEvict(value = "departmentsByProgram", key = "#id"),
        @CacheEvict(value = "departmentById", allEntries = true)
    })
    public void deactivateProgram(Long id) {
        Program program = programRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Program", "id", id));
        program.setIsActive(false);
        programRepository.save(program);
    }
}
