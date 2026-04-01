package com.unisleep.controller;

import com.unisleep.dto.CreateSleepLogRequest;
import com.unisleep.dto.SleepLogDto;
import com.unisleep.service.SleepLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * GET  /sleep-logs?startDate=&endDate=  — list logs for a date range
 * POST /sleep-logs                       — create/update a sleep log entry
 */
@RestController
@RequestMapping("/sleep-logs")
@RequiredArgsConstructor
public class SleepLogController {

    private final SleepLogService sleepLogService;

    @GetMapping
    public ResponseEntity<List<SleepLogDto>> getLogs(
            @AuthenticationPrincipal UserDetails principal,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        UUID userId = UUID.fromString(principal.getUsername());
        return ResponseEntity.ok(sleepLogService.getLogs(userId, startDate, endDate));
    }

    @PostMapping
    public ResponseEntity<SleepLogDto> upsertLog(
            @AuthenticationPrincipal UserDetails principal,
            @RequestBody CreateSleepLogRequest request) {

        UUID userId = UUID.fromString(principal.getUsername());
        return ResponseEntity.ok(sleepLogService.upsert(userId, request));
    }
}
