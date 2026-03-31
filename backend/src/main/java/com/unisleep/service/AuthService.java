package com.unisleep.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleAuthorizationCodeTokenRequest;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken.Payload;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.googleapis.auth.oauth2.GoogleTokenResponse;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.unisleep.config.GoogleApiConfig;
import com.unisleep.dto.AuthResponse;
import com.unisleep.dto.UserDto;
import com.unisleep.exception.UnauthorizedException;
import com.unisleep.model.User;
import com.unisleep.repository.UserRepository;
import com.unisleep.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final JwtUtil        jwtUtil;
    private final GoogleApiConfig googleApiConfig;

    @Value("${app.jwt.expiration-ms}")
    private long jwtExpirationMs;

    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Main entry point for the mobile native sign-in flow.
     * Verifies the Google idToken, finds-or-creates the local user,
     * then issues our own JWT so the frontend never calls Google APIs directly.
     * If serverAuthCode is provided it is exchanged for OAuth tokens stored on the user.
     */
    @Transactional
    public AuthResponse googleAuth(String rawIdToken, String serverAuthCode, String accessToken) {
        Payload googlePayload = verifyAndParseGoogleToken(rawIdToken);

        String googleId = googlePayload.getSubject();
        String email    = googlePayload.getEmail();
        String name     = (String) googlePayload.get("name");
        String photoUrl = (String) googlePayload.get("picture");

        User user = userRepository.findByGoogleId(googleId)
                .map(existing -> refreshProfile(existing, name, photoUrl))
                .orElseGet(() -> createUser(googleId, email, name, photoUrl));

        if (serverAuthCode != null && !serverAuthCode.isBlank()) {
            exchangeAndStoreTokens(user, serverAuthCode);
        }

        // Fallback: store the direct access token from mobile client when serverAuthCode
        // is unavailable (e.g. iOS simulator) and we don't have a token stored yet.
        if ((serverAuthCode == null || serverAuthCode.isBlank())
                && StringUtils.hasText(accessToken)
                && user.getGoogleAccessToken() == null) {
            user.setGoogleAccessToken(accessToken);
            userRepository.save(user);
            log.info("Stored direct Google access token for user {}", user.getId());
        }

        String jwt = jwtUtil.generateToken(user.getId(), user.getEmail(), user.getName());

        return AuthResponse.builder()
                .accessToken(jwt)
                .tokenType("Bearer")
                .expiresIn(jwtExpirationMs / 1000L)
                .user(toDto(user))
                .build();
    }

    /**
     * Exchange a serverAuthCode (from native mobile sign-in with offlineAccess=true)
     * for Google OAuth access + refresh tokens.  Uses the web client credentials.
     * Failures are logged but do not abort the auth flow.
     */
    private void exchangeAndStoreTokens(User user, String serverAuthCode) {
        try {
            GoogleTokenResponse tokenResponse = new GoogleAuthorizationCodeTokenRequest(
                    new NetHttpTransport(),
                    GsonFactory.getDefaultInstance(),
                    googleApiConfig.getClientId(),
                    googleApiConfig.getClientSecret(),
                    serverAuthCode,
                    ""   // empty redirect URI for mobile native apps
            ).execute();

            user.setGoogleAccessToken(tokenResponse.getAccessToken());
            if (tokenResponse.getRefreshToken() != null) {
                user.setGoogleRefreshToken(tokenResponse.getRefreshToken());
            }
            userRepository.save(user);
            log.info("Stored Google OAuth tokens for user {}", user.getId());

        } catch (Exception e) {
            log.warn("Failed to exchange serverAuthCode for user {}: {}", user.getId(), e.getMessage());
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Private helpers
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Verifies the Google ID token against Google's public keys and checks that
     * the audience matches one of the configured OAuth client IDs.
     * Throws {@link UnauthorizedException} on any verification failure.
     */
    private Payload verifyAndParseGoogleToken(String rawToken) {
        try {
            List<String> audiences = buildAudienceList();

            GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(
                    new NetHttpTransport(),
                    GsonFactory.getDefaultInstance())
                    .setAudience(audiences)
                    .build();

            GoogleIdToken idToken = verifier.verify(rawToken);
            if (idToken == null) {
                throw new UnauthorizedException("Google ID token verification failed");
            }

            return idToken.getPayload();

        } catch (UnauthorizedException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error verifying Google ID token: {}", e.getMessage());
            throw new UnauthorizedException("Unable to verify Google ID token");
        }
    }

    /**
     * Build the list of acceptable token audiences.
     * Always includes the web client ID; optionally includes platform-specific IDs
     * when they are configured (useful if iOS/Android tokens are verified server-side).
     */
    private List<String> buildAudienceList() {
        List<String> audiences = new ArrayList<>();
        audiences.add(googleApiConfig.getClientId());

        if (StringUtils.hasText(googleApiConfig.getAndroidClientId())) {
            audiences.add(googleApiConfig.getAndroidClientId());
        }
        if (StringUtils.hasText(googleApiConfig.getIosClientId())) {
            audiences.add(googleApiConfig.getIosClientId());
        }
        return audiences;
    }

    /** Refresh mutable profile fields on every login so they stay current. */
    private User refreshProfile(User user, String name, String photoUrl) {
        user.setName(name);
        user.setPhotoUrl(photoUrl);
        return userRepository.save(user);
    }

    /** First-time sign-in: create a user with sensible defaults. */
    private User createUser(String googleId, String email, String name, String photoUrl) {
        log.info("Creating new UniSleep user for email={}", email);
        User user = User.builder()
                .googleId(googleId)
                .email(email)
                .name(name)
                .photoUrl(photoUrl)
                .weekdayWakeTime(LocalTime.of(7, 0))
                .weekendWakeTime(LocalTime.of(8, 30))
                .targetSleepHours(BigDecimal.valueOf(8.0))
                .allowNaps(false)
                .build();
        return userRepository.save(user);
    }

    public UserDto toDto(User user) {
        return UserDto.builder()
                .id(user.getId())
                .googleId(user.getGoogleId())
                .email(user.getEmail())
                .name(user.getName())
                .photoUrl(user.getPhotoUrl())
                .weekdayWakeTime(user.getWeekdayWakeTime().toString())
                .weekendWakeTime(user.getWeekendWakeTime().toString())
                .targetSleepHours(user.getTargetSleepHours())
                .allowNaps(user.getAllowNaps())
                .build();
    }
}
