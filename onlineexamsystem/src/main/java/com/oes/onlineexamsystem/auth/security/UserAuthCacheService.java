package com.oes.onlineexamsystem.auth.security;

import com.oes.onlineexamsystem.auth.dto.CachedUserAuth;
import com.oes.onlineexamsystem.user.entity.User;
import com.oes.onlineexamsystem.user.repository.UserRepository;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
public class UserAuthCacheService {

    private final UserRepository userRepository;
    private final CacheManager cacheManager;

    public UserAuthCacheService(UserRepository userRepository, CacheManager cacheManager) {
        this.userRepository = userRepository;
        this.cacheManager = cacheManager;
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "userAuthByEmail", key = "#email == null ? '' : #email.trim().toLowerCase()")
    public CachedUserAuth getByEmail(String email) {
        String normalized = email != null ? email.trim() : "";
        User user = userRepository.findByEmailIgnoreCase(normalized)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + email));
        return CachedUserAuth.fromEntity(user);
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "userAuthById", key = "#id")
    public CachedUserAuth getById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with id: " + id));
        return CachedUserAuth.fromEntity(user);
    }

    public void evictUserAuth(Long userId, String email) {
        if (userId != null) {
            Cache byIdCache = cacheManager.getCache("userAuthById");
            if (byIdCache != null) {
                byIdCache.evict(userId);
            }
        }
        if (StringUtils.hasText(email)) {
            Cache byEmailCache = cacheManager.getCache("userAuthByEmail");
            if (byEmailCache != null) {
                byEmailCache.evict(email.trim().toLowerCase());
            }
        }
    }
}
