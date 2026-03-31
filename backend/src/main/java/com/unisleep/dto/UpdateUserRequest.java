package com.unisleep.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Payload for PUT /users/me — all fields are optional.
 * Only non-null fields are applied to the stored user.
 */
@Getter @Setter @NoArgsConstructor
public class UpdateUserRequest {
    private String     weekdayWakeTime;    // "HH:mm"
    private String     weekendWakeTime;    // "HH:mm"
    private BigDecimal targetSleepHours;
    private Boolean    allowNaps;
}
