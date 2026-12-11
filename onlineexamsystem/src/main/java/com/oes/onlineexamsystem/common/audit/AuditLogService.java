package com.oes.onlineexamsystem.common.audit;

import com.oes.onlineexamsystem.auth.security.UserPrincipal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditLogService {

    private static final Logger log = LoggerFactory.getLogger(AuditLogService.class);

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void record(String action, String entityType, Long entityId, String details) {
        try {
            Long actorId = null;
            String actorEmail = "SYSTEM";

            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getPrincipal() instanceof UserPrincipal principal) {
                actorId = principal.getId();
                actorEmail = principal.getEmail();
            } else if (auth != null && auth.getName() != null) {
                actorEmail = auth.getName();
            }

            AuditLog entry = AuditLog.builder()
                    .actorUserId(actorId)
                    .actorEmail(actorEmail)
                    .action(action)
                    .entityType(entityType)
                    .entityId(entityId)
                    .details(details)
                    .build();
            auditLogRepository.save(entry);
        } catch (Exception ex) {
            log.warn("Failed to record admin audit log ({} {} #{}): {}", action, entityType, entityId, ex.getMessage());
        }
    }
}
