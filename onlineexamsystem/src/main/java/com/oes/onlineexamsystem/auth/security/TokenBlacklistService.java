package com.oes.onlineexamsystem.auth.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.Date;
import java.util.HexFormat;

@Service
public class TokenBlacklistService {

    private static final Logger log = LoggerFactory.getLogger(TokenBlacklistService.class);
    private static final String TOKEN_PREFIX = "auth:blacklist:token:";
    private static final String USER_REVOKED_BEFORE_PREFIX = "auth:revoked-before:user:";

    private final StringRedisTemplate redisTemplate;

    public TokenBlacklistService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public void blacklistToken(String token, long remainingMs) {
        if (!StringUtils.hasText(token) || remainingMs <= 0) {
            return;
        }
        try {
            String key = TOKEN_PREFIX + sha256(token);
            redisTemplate.opsForValue().set(key, "1", Duration.ofMillis(remainingMs));
        } catch (Exception ex) {
            log.warn("Failed to store blacklisted token in Redis: {}", ex.getMessage());
        }
    }

    public void revokeUserTokensIssuedBeforeNow(Long userId, long accessTokenTtlMs) {
        if (userId == null || accessTokenTtlMs <= 0) {
            return;
        }
        try {
            String key = USER_REVOKED_BEFORE_PREFIX + userId;
            // Store cutoff timestamp with access-token TTL so existing access tokens fail immediately
            redisTemplate.opsForValue().set(key, String.valueOf(System.currentTimeMillis()), Duration.ofMillis(accessTokenTtlMs));
        } catch (Exception ex) {
            log.warn("Failed to store user revocation timestamp in Redis for user {}: {}", userId, ex.getMessage());
        }
    }

    public boolean isTokenRevoked(String token, Long userId, Date issuedAt) {
        if (!StringUtils.hasText(token)) {
            return true;
        }
        try {
            Boolean tokenBlacklisted = redisTemplate.hasKey(TOKEN_PREFIX + sha256(token));
            if (Boolean.TRUE.equals(tokenBlacklisted)) {
                return true;
            }

            if (userId != null) {
                String revokedBeforeRaw = redisTemplate.opsForValue().get(USER_REVOKED_BEFORE_PREFIX + userId);
                if (StringUtils.hasText(revokedBeforeRaw)) {
                    long revokedBeforeMs = Long.parseLong(revokedBeforeRaw);
                    long tokenIssuedMs = issuedAt != null ? issuedAt.getTime() : 0L;
                    if (tokenIssuedMs <= revokedBeforeMs) {
                        return true;
                    }
                }
            }
        } catch (Exception ex) {
            log.warn("Redis blacklist check skipped due to error: {}", ex.getMessage());
        }
        return false;
    }

    private String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", e);
        }
    }
}
