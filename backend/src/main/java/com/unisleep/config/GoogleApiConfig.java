package com.unisleep.config;

import lombok.Getter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

@Configuration
@Getter
public class GoogleApiConfig {

    /** Web OAuth 2.0 client ID — used as the primary token audience. */
    @Value("${app.google.client-id}")
    private String clientId;

    @Value("${app.google.client-secret}")
    private String clientSecret;

    @Value("${app.google.redirect-uri}")
    private String redirectUri;

    /**
     * Android OAuth client ID (optional).
     * Add when the Android app uses a platform-specific client ID.
     * Required in Phase 3 when exchanging serverAuthCode for refresh tokens.
     */
    @Value("${app.google.android-client-id:}")
    private String androidClientId;

    /**
     * iOS OAuth client ID (optional).
     * Add when using a platform-specific iOS client ID.
     */
    @Value("${app.google.ios-client-id:}")
    private String iosClientId;

    @Value("${app.google.thai-holiday-calendar-id}")
    private String thaiHolidayCalendarId;
}
