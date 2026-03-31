package com.unisleep.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class GoogleAuthRequest {

    @NotBlank(message = "idToken is required")
    private String idToken;

    /** Optional. Provided when offlineAccess=true on the client.
     *  Backend exchanges this for access+refresh tokens to call Calendar/Tasks APIs. */
    private String serverAuthCode;

    /** Optional. Direct Google OAuth access token from the mobile client.
     *  Stored as fallback when serverAuthCode exchange is unavailable (e.g. iOS simulator). */
    private String accessToken;
}
