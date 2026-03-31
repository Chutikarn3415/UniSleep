package com.unisleep.dto;

import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
public class UpdateTaskRequest {
    private String title;
    private LocalDate dueDate;
    private BigDecimal estimatedHours;
    private String priority;
    private String status;
}
