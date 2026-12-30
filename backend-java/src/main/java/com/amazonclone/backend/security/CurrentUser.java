package com.amazonclone.backend.security;

import com.amazonclone.backend.common.NotFoundException;
import com.amazonclone.backend.user.User;
import com.amazonclone.backend.user.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/** Resolves the logged-in User from the Spring Security Authentication. */
@Component
public class CurrentUser {

    private final UserRepository userRepository;

    public CurrentUser(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User get(Authentication authentication) {
        return userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new NotFoundException("User not found"));
    }
}
