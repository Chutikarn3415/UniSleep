package com.unisleep.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

/**
 * GET  /sleep-logs             - list logs (?startDate=&endDate=)
 * POST /sleep-logs             - create/update a sleep log entry
 * GET  /sleep-logs/stats       - aggregated stats (weekly/monthly/yearly)
 */
@RestController
@RequestMapping("/sleep-logs")
@RequiredArgsConstructor
public class SleepLogController {
    // Phase 2: implement
}
