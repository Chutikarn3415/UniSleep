package com.unisleep.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.unisleep.model.SleepLog;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SleepLogDto {

    private UUID id;
    private UUID userId;
    private LocalDate date;

    @JsonFormat(pattern = "HH:mm")
    private LocalTime plannedBedtime;

    @JsonFormat(pattern = "HH:mm")
    private LocalTime actualBedtime;

    @JsonFormat(pattern = "HH:mm")
    private LocalTime actualWakeTime;

    private BigDecimal actualHours;
    private Integer quality;
    private String notes;

    public static SleepLogDto from(SleepLog log) {
        return SleepLogDto.builder()
                .id(log.getId())
                .userId(log.getUser().getId())
                .date(log.getDate())
                .plannedBedtime(log.getPlannedBedtime())
                .actualBedtime(log.getActualBedtime())
                .actualWakeTime(log.getActualWakeTime())
                .actualHours(log.getActualHours())
                .quality(log.getQuality())
                .notes(log.getNotes())
                .build();
    }
}
