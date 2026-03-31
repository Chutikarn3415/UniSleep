package com.unisleep.controller;

import com.unisleep.dto.SleepPlanDto;
import com.unisleep.exception.ResourceNotFoundException;
import com.unisleep.model.User;
import com.unisleep.repository.SleepPlanRepository;
import com.unisleep.repository.UserRepository;
import com.unisleep.service.SleepPlannerService;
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
 * GET  /sleep-plans/today        — get today's plan (generates one if missing)
 * GET  /sleep-plans?startDate=&endDate= — list plans in date range
 * POST /sleep-plans/generate     — force re-generate plan for today (or ?date=YYYY-MM-DD)
 */
@RestController
@RequestMapping("/sleep-plans")
@RequiredArgsConstructor
public class SleepPlanController {

    private final UserRepository     userRepository;
    private final SleepPlanRepository sleepPlanRepository;
    private final SleepPlannerService plannerService;

    @GetMapping("/today")
    public ResponseEntity<SleepPlanDto> getToday(
            @AuthenticationPrincipal UserDetails principal) {

        User user = resolveUser(principal);
        LocalDate today = LocalDate.now();

        SleepPlanDto plan = sleepPlanRepository
                .findByUserIdAndPlanDate(user.getId(), today)
                .map(SleepPlanDto::from)
                .orElseGet(() -> SleepPlanDto.from(plannerService.generatePlan(user, today)));

        return ResponseEntity.ok(plan);
    }

    @GetMapping
    public ResponseEntity<List<SleepPlanDto>> getRange(
            @AuthenticationPrincipal UserDetails principal,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        UUID userId = UUID.fromString(principal.getUsername());
        List<SleepPlanDto> plans = sleepPlanRepository
                .findByUserIdAndPlanDateBetweenOrderByPlanDateAsc(userId, startDate, endDate)
                .stream()
                .map(SleepPlanDto::from)
                .toList();
        return ResponseEntity.ok(plans);
    }

    @PostMapping("/generate")
    public ResponseEntity<SleepPlanDto> generate(
            @AuthenticationPrincipal UserDetails principal,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {

        User user = resolveUser(principal);
        LocalDate planDate = date != null ? date : LocalDate.now();
        SleepPlanDto plan = SleepPlanDto.from(plannerService.generatePlan(user, planDate));
        return ResponseEntity.ok(plan);
    }

    private User resolveUser(UserDetails principal) {
        UUID userId = UUID.fromString(principal.getUsername());
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
    }
}
