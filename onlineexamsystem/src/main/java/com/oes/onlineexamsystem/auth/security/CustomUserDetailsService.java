package com.oes.onlineexamsystem.auth.security;

import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserAuthCacheService userAuthCacheService;

    public CustomUserDetailsService(UserAuthCacheService userAuthCacheService) {
        this.userAuthCacheService = userAuthCacheService;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        return userAuthCacheService.getByEmail(email).toUserPrincipal();
    }

    public UserDetails loadUserById(Long id) {
        return userAuthCacheService.getById(id).toUserPrincipal();
    }
}
