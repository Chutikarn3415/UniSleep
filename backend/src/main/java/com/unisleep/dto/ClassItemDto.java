package com.unisleep.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.unisleep.model.ClassItem;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ClassItemDto {

    private UUID id;
    private UUID userId;
    private String name;
    private String dayOfWeek;

    @JsonFormat(pattern = "HH:mm")
    private LocalTime startTime;

    @JsonFormat(pattern = "HH:mm")
    private LocalTime endTime;

    private String location;

    /** @JsonProperty forces the key to "isRecurring" — without it Lombok's is*() getter
     *  causes Jackson to strip the "is" prefix and serialize as "recurring". */
    @JsonProperty("isRecurring")
    private boolean isRecurring;

    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate eventDate;

    private String googleEventId;

    public static ClassItemDto from(ClassItem c) {
        return ClassItemDto.builder()
                .id(c.getId())
                .userId(c.getUser().getId())
                .name(c.getName())
                .dayOfWeek(c.getDayOfWeek().name())
                .startTime(c.getStartTime())
                .endTime(c.getEndTime())
                .location(c.getLocation())
                .isRecurring(c.isRecurring())
                .eventDate(c.getEventDate())
                .googleEventId(c.getGoogleEventId())
                .build();
    }
}
