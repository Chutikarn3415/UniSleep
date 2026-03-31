package com.unisleep.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Public-facing user representation — never exposes tokens or internal fields.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserDto {
    private UUID   id;
    private String googleId;
    private String email;
    private String name;
    private String photoUrl;
    private String weekdayWakeTime;   // "HH:mm"
    private String weekendWakeTime;   // "HH:mm"
    private BigDecimal targetSleepHours;
    private Boolean allowNaps;
}
