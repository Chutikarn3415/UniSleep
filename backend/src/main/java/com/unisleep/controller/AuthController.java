package com.unisleep.controller;

import com.unisleep.dto.AuthResponse;
import com.unisleep.dto.GoogleAuthRequest;
import com.unisleep.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    /**
     * POST /auth/google
     *
     * Accepts the Google ID token obtained by the mobile app via the native
     * Google Sign-In SDK, verifies it with Google, and returns a UniSleep JWT.
     *
     * Request body:  { "idToken": "<Google ID token>" }
     * Response:      { "accessToken", "tokenType", "expiresIn", "user": {...} }
     */
    @PostMapping("/google")
    public ResponseEntity<AuthResponse> googleAuth(
            @Valid @RequestBody GoogleAuthRequest request) {
        return ResponseEntity.ok(authService.googleAuth(request.getIdToken(), request.getServerAuthCode(), request.getAccessToken()));
    }

    /** Quick liveness probe — not guarded by JWT. */
    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("UniSleep API is running");
    }
}
