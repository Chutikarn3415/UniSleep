package com.unisleep.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter @Setter @NoArgsConstructor
public class CreateTaskRequest {
    private String title;
    private LocalDate dueDate;
    private BigDecimal estimatedHours;
    private String priority;   // "HIGH" | "MEDIUM" | "LOW"
}
