package com.unisleep.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalTime;

@Getter
@Setter
public class UpdateClassRequest {
    private String name;
    private String dayOfWeek;
    @JsonFormat(pattern = "HH:mm") private LocalTime startTime;
    @JsonFormat(pattern = "HH:mm") private LocalTime endTime;
    private String location;
}
