package com.oes.onlineexamsystem.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResetPasswordResponse {
    private Long userId;
    private String email;
    private boolean resetToDefault;
    private String temporaryPassword;
}
