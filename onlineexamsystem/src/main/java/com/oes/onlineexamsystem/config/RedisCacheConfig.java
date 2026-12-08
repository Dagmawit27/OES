package com.oes.onlineexamsystem.config;

import com.oes.onlineexamsystem.academic.dto.AcademicYearDto;
import com.oes.onlineexamsystem.academic.dto.CourseDto;
import com.oes.onlineexamsystem.academic.dto.CourseOfferingDto;
import com.oes.onlineexamsystem.academic.dto.DepartmentDto;
import com.oes.onlineexamsystem.academic.dto.InstructorDto;
import com.oes.onlineexamsystem.academic.dto.ProgramDto;
import com.oes.onlineexamsystem.academic.dto.SemesterDto;
import com.oes.onlineexamsystem.question.dto.QuestionCategoryDto;
import com.oes.onlineexamsystem.schedule.dto.ExamRoomDto;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.serializer.JacksonJsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext.SerializationPair;
import org.springframework.data.redis.serializer.RedisSerializer;
import tools.jackson.databind.JavaType;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Configuration
@EnableCaching
public class RedisCacheConfig {

    @Bean
    public CacheManager cacheManager(RedisConnectionFactory connectionFactory) {
        ObjectMapper objectMapper = JsonMapper.builder().build();

        RedisCacheConfiguration baseConfig = RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(10))
                .disableCachingNullValues()
                .serializeKeysWith(SerializationPair.fromSerializer(RedisSerializer.string()))
                .serializeValuesWith(SerializationPair.fromSerializer(RedisSerializer.json()));

        Map<String, RedisCacheConfiguration> cacheConfigs = new HashMap<>();
        registerDtoCaches(cacheConfigs, baseConfig, objectMapper, ProgramDto.class, "programById", "programs");
        registerDtoCaches(cacheConfigs, baseConfig, objectMapper, DepartmentDto.class, "departmentById", "departments", "departmentsByProgram");
        registerDtoCaches(cacheConfigs, baseConfig, objectMapper, CourseDto.class, "courseById", "courses", "coursesByScope");
        registerDtoCaches(cacheConfigs, baseConfig, objectMapper, InstructorDto.class, "instructorByUserId", "instructors", "instructorsByScope");
        registerDtoCaches(cacheConfigs, baseConfig, objectMapper, CourseOfferingDto.class,
                "courseOfferingById", "courseOfferings", "courseOfferingsByScope", "courseOfferingsBySemester", "courseOfferingsByInstructor");
        registerDtoCaches(cacheConfigs, baseConfig, objectMapper, ExamRoomDto.class, "examRoomById", "examRooms");
        registerDtoCaches(cacheConfigs, baseConfig, objectMapper, QuestionCategoryDto.class, "questionCategoryById", "questionCategories", "questionCategoriesByCourse");
        registerListCaches(cacheConfigs, baseConfig, objectMapper, AcademicYearDto.class, "academicYears");
        registerListCaches(cacheConfigs, baseConfig, objectMapper, SemesterDto.class, "semesters", "semestersByAcademicYear");

        return RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(baseConfig)
                .withInitialCacheConfigurations(cacheConfigs)
                .build();
    }

    // Typed serializers avoid GenericJacksonJsonRedisSerializer failing on final collection types (e.g. List.toList()) and DevTools RestartClassLoader.
    private void registerDtoCaches(
            Map<String, RedisCacheConfiguration> cacheConfigs,
            RedisCacheConfiguration baseConfig,
            ObjectMapper objectMapper,
            Class<?> dtoClass,
            String byIdCacheName,
            String... listCacheNames) {
        JavaType singleType = objectMapper.constructType(dtoClass);
        cacheConfigs.put(byIdCacheName, jsonCacheConfig(baseConfig, objectMapper, singleType));
        registerListCaches(cacheConfigs, baseConfig, objectMapper, dtoClass, listCacheNames);
    }

    private void registerListCaches(
            Map<String, RedisCacheConfiguration> cacheConfigs,
            RedisCacheConfiguration baseConfig,
            ObjectMapper objectMapper,
            Class<?> dtoClass,
            String... listCacheNames) {
        JavaType listType = objectMapper.getTypeFactory().constructCollectionType(List.class, dtoClass);
        RedisCacheConfiguration listConfig = jsonCacheConfig(baseConfig, objectMapper, listType);
        for (String listCacheName : listCacheNames) {
            cacheConfigs.put(listCacheName, listConfig);
        }
    }

    private RedisCacheConfiguration jsonCacheConfig(
            RedisCacheConfiguration baseConfig,
            ObjectMapper objectMapper,
            JavaType targetType) {
        return baseConfig.serializeValuesWith(
                SerializationPair.fromSerializer(new JacksonJsonRedisSerializer<>(objectMapper, targetType)));
    }
}
