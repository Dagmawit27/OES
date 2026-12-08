package com.oes.onlineexamsystem.config;

import com.oes.onlineexamsystem.academic.dto.DepartmentDto;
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
import java.util.List;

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

        JavaType departmentListType = objectMapper.getTypeFactory()
                .constructCollectionType(List.class, DepartmentDto.class);
        JavaType departmentType = objectMapper.constructType(DepartmentDto.class);

        return RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(baseConfig)
                .withCacheConfiguration("departments", jsonCacheConfig(baseConfig, objectMapper, departmentListType))
                .withCacheConfiguration("departmentById", jsonCacheConfig(baseConfig, objectMapper, departmentType))
                .build();
    }

    // Typed serializers avoid GenericJacksonJsonRedisSerializer failing on final collection types (e.g. List.toList()) and DevTools RestartClassLoader.
    private RedisCacheConfiguration jsonCacheConfig(
            RedisCacheConfiguration baseConfig,
            ObjectMapper objectMapper,
            JavaType targetType) {
        return baseConfig.serializeValuesWith(
                SerializationPair.fromSerializer(new JacksonJsonRedisSerializer<>(objectMapper, targetType)));
    }
}
