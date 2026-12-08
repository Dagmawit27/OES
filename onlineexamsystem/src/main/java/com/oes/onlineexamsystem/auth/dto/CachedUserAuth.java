package com.oes.onlineexamsystem.auth.dto;

import com.oes.onlineexamsystem.auth.security.UserPrincipal;
import com.oes.onlineexamsystem.user.entity.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CachedUserAuth {

    private Long id;
    private String email;
    private String passwordHash;
    private String firstName;
    private String lastName;
    private boolean active;

    @Builder.Default
    private List<String> roles = new ArrayList<>();

    public static CachedUserAuth fromEntity(User user) {
        List<String> roleNames = user.getRoles().stream()
                .map(role -> role.getName().name())
                .toList();

        return CachedUserAuth.builder()
                .id(user.getId())
                .email(user.getEmail())
                .passwordHash(user.getPasswordHash())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .active(Boolean.TRUE.equals(user.getIsActive()))
                .roles(new ArrayList<>(roleNames))
                .build();
    }

    public UserPrincipal toUserPrincipal() {
        List<SimpleGrantedAuthority> authorities = (roles != null ? roles : List.<String>of()).stream()
                .map(SimpleGrantedAuthority::new)
                .toList();

        return UserPrincipal.builder()
                .id(id)
                .email(email)
                .password(passwordHash)
                .firstName(firstName)
                .lastName(lastName)
                .active(active)
                .authorities(authorities)
                .build();
    }
}
