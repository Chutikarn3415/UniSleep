package com.unisleep.dto;

import com.unisleep.model.Task;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TaskDto {

    private UUID id;
    private UUID userId;
    private String title;
    private LocalDate dueDate;
    private BigDecimal estimatedHours;
    private String priority;
    private String status;
    private String googleTaskId;

    public static TaskDto from(Task t) {
        return TaskDto.builder()
                .id(t.getId())
                .userId(t.getUser().getId())
                .title(t.getTitle())
                .dueDate(t.getDueDate())
                .estimatedHours(t.getEstimatedHours())
                .priority(t.getPriority().name())
                .status(t.getStatus().name())
                .googleTaskId(t.getGoogleTaskId())
                .build();
    }
}
