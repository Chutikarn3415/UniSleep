package com.unisleep.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalTime;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CreateSleepLogRequest {

    private LocalDate date;

    @JsonFormat(pattern = "HH:mm")
    private LocalTime plannedBedtime;

    @JsonFormat(pattern = "HH:mm")
    private LocalTime actualBedtime;

    @JsonFormat(pattern = "HH:mm")
    private LocalTime actualWakeTime;

    private Integer quality;
    private String notes;
}
