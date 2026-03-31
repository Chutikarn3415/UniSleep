package com.unisleep.controller;

import com.unisleep.dto.UpdateUserRequest;
import com.unisleep.dto.UserDto;
import com.unisleep.exception.ResourceNotFoundException;
import com.unisleep.model.User;
import com.unisleep.repository.UserRepository;
import com.unisleep.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalTime;
import java.util.UUID;

@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
public class UserController {

    private final UserRepository userRepository;
    private final AuthService    authService;

    /**
     * GET /users/me — returns the authenticated user's profile.
     */
    @GetMapping("/me")
    public ResponseEntity<UserDto> getMe(
            @AuthenticationPrincipal UserDetails principal) {

        UUID userId = UUID.fromString(principal.getUsername());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + userId + " not found"));
        return ResponseEntity.ok(authService.toDto(user));
    }

    /**
     * PUT /users/me — update sleep preferences (wake times, target hours, nap preference).
     * Only non-null fields in the request body are applied.
     */
    @PutMapping("/me")
    public ResponseEntity<UserDto> updateMe(
            @AuthenticationPrincipal UserDetails principal,
            @RequestBody UpdateUserRequest request) {

        UUID userId = UUID.fromString(principal.getUsername());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + userId + " not found"));

        if (request.getWeekdayWakeTime() != null) {
            user.setWeekdayWakeTime(LocalTime.parse(request.getWeekdayWakeTime()));
        }
        if (request.getWeekendWakeTime() != null) {
            user.setWeekendWakeTime(LocalTime.parse(request.getWeekendWakeTime()));
        }
        if (request.getTargetSleepHours() != null) {
            user.setTargetSleepHours(request.getTargetSleepHours());
        }
        if (request.getAllowNaps() != null) {
            user.setAllowNaps(request.getAllowNaps());
        }

        User saved = userRepository.save(user);
        return ResponseEntity.ok(authService.toDto(saved));
    }
}
