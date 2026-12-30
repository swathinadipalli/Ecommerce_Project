package com.amazonclone.backend.user;

import com.amazonclone.backend.common.BadRequestException;
import com.amazonclone.backend.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** Lets a signed-in customer manage their own account. */
@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    public record ProfileRequest(
            @NotBlank(message = "Name is required") @Size(max = 120) String name,
            @Pattern(regexp = "^$|^[0-9+\\-()\\s]{7,20}$", message = "Enter a valid phone number") String phone,
            String avatarUrl) {
    }

    public record PasswordRequest(
            @NotBlank(message = "Current password is required") String currentPassword,
            @NotBlank @Size(min = 6, max = 100, message = "New password must be at least 6 characters") String newPassword) {
    }

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final CurrentUser currentUser;

    public ProfileController(UserRepository userRepository, PasswordEncoder passwordEncoder, CurrentUser currentUser) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.currentUser = currentUser;
    }

    @PutMapping
    @Transactional
    public AuthDtos.UserDto updateProfile(@Valid @RequestBody ProfileRequest req, Authentication auth) {
        User user = currentUser.get(auth);
        user.setName(req.name().trim());
        user.setPhone(req.phone() == null || req.phone().isBlank() ? null : req.phone().trim());
        if (req.avatarUrl() != null) {
            user.setAvatarUrl(req.avatarUrl().isBlank() ? null : req.avatarUrl());
        }
        return AuthDtos.UserDto.from(userRepository.save(user));
    }

    @PutMapping("/password")
    @Transactional
    public void changePassword(@Valid @RequestBody PasswordRequest req, Authentication auth) {
        User user = currentUser.get(auth);
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Your current password is incorrect");
        }
        if (passwordEncoder.matches(req.newPassword(), user.getPasswordHash())) {
            throw new BadRequestException("The new password must be different from the current one");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
    }
}
