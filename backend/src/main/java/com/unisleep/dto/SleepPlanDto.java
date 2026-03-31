package com.unisleep.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.unisleep.model.SleepPlan;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SleepPlanDto {

    private UUID id;
    private UUID userId;
    private LocalDate planDate;

    @JsonFormat(pattern = "HH:mm")
    private LocalTime recommendedBedtime;

    @JsonFormat(pattern = "HH:mm")
    private LocalTime wakeTime;

    private BigDecimal expectedHours;
    private Boolean hasConflict;
    private List<SleepPlan.PlanReason> reasons;

    public static SleepPlanDto from(SleepPlan p) {
        return SleepPlanDto.builder()
                .id(p.getId())
                .userId(p.getUser().getId())
                .planDate(p.getPlanDate())
                .recommendedBedtime(p.getRecommendedBedtime())
                .wakeTime(p.getWakeTime())
                .expectedHours(p.getExpectedHours())
                .hasConflict(p.getHasConflict())
                .reasons(p.getReasons())
                .build();
    }
}
