package com.amazonclone.backend.admin;

import com.amazonclone.backend.common.BadRequestException;
import com.amazonclone.backend.common.NotFoundException;
import com.amazonclone.backend.order.OrderRepository;
import com.amazonclone.backend.security.CurrentUser;
import com.amazonclone.backend.user.Role;
import com.amazonclone.backend.user.User;
import com.amazonclone.backend.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

/** Customer management for admins. Requires the ADMIN role (see SecurityConfig). */
@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    public record RoleRequest(@NotNull Role role) {
    }

    public record AdminUserDto(Long id, String name, String email, String phone, String avatarUrl,
                               Role role, Instant createdAt, long orderCount) {
    }

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final CurrentUser currentUser;

    public AdminUserController(UserRepository userRepository, OrderRepository orderRepository,
                               CurrentUser currentUser) {
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.currentUser = currentUser;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<AdminUserDto> list() {
        return userRepository.findAll().stream()
                .map(u -> new AdminUserDto(u.getId(), u.getName(), u.getEmail(), u.getPhone(),
                        u.getAvatarUrl(), u.getRole(), u.getCreatedAt(),
                        orderRepository.countByUserId(u.getId())))
                .sorted((a, b) -> Long.compare(b.id(), a.id()))
                .toList();
    }

    @PatchMapping("/{id}/role")
    @Transactional
    public AdminUserDto setRole(@PathVariable Long id, @Valid @RequestBody RoleRequest req, Authentication auth) {
        User target = userRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("User not found"));
        User me = currentUser.get(auth);

        // Guard against an admin removing their own access and locking everyone out.
        if (target.getId().equals(me.getId()) && req.role() != Role.ADMIN) {
            throw new BadRequestException("You cannot remove your own admin access");
        }
        if (target.getRole() == Role.ADMIN && req.role() != Role.ADMIN
                && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new BadRequestException("The store must have at least one admin");
        }

        target.setRole(req.role());
        userRepository.save(target);
        return new AdminUserDto(target.getId(), target.getName(), target.getEmail(), target.getPhone(),
                target.getAvatarUrl(), target.getRole(), target.getCreatedAt(),
                orderRepository.countByUserId(target.getId()));
    }
}
