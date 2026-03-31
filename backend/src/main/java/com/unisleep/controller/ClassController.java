package com.unisleep.controller;

import com.unisleep.dto.ClassItemDto;
import com.unisleep.dto.CreateClassRequest;
import com.unisleep.dto.UpdateClassRequest;
import com.unisleep.exception.ResourceNotFoundException;
import com.unisleep.model.ClassItem;
import com.unisleep.model.User;
import com.unisleep.repository.ClassRepository;
import com.unisleep.repository.UserRepository;
import com.unisleep.service.GoogleCalendarService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * GET  /classes        — list all classes for the authenticated user
 * POST /classes        — manually create a new class
 * POST /classes/sync   — trigger Google Calendar sync, returns updated list
 */
@RestController
@RequestMapping("/classes")
@RequiredArgsConstructor
public class ClassController {

    private final UserRepository         userRepository;
    private final ClassRepository        classRepository;
    private final GoogleCalendarService  calendarService;

    @GetMapping
    public ResponseEntity<List<ClassItemDto>> getClasses(
            @AuthenticationPrincipal UserDetails principal) {

        UUID userId = UUID.fromString(principal.getUsername());
        List<ClassItemDto> classes = classRepository
                .findByUserIdOrderByDayOfWeekAscStartTimeAsc(userId)
                .stream()
                .map(ClassItemDto::from)
                .toList();
        return ResponseEntity.ok(classes);
    }

    @PostMapping
    public ResponseEntity<ClassItemDto> createClass(
            @AuthenticationPrincipal UserDetails principal,
            @RequestBody CreateClassRequest request) {

        User user = resolveUser(principal);
        ClassItem item = ClassItem.builder()
                .user(user)
                .name(request.getName())
                .dayOfWeek(ClassItem.DayOfWeek.valueOf(request.getDayOfWeek()))
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .location(request.getLocation())
                .build();
        ClassItem saved = classRepository.save(item);
        return ResponseEntity.ok(ClassItemDto.from(saved));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ClassItemDto> updateClass(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id,
            @RequestBody UpdateClassRequest request) {

        UUID userId = UUID.fromString(principal.getUsername());
        ClassItem item = classRepository.findById(id)
                .filter(c -> c.getUser().getId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Class not found: " + id));

        if (request.getName() != null)       item.setName(request.getName());
        if (request.getDayOfWeek() != null)  item.setDayOfWeek(ClassItem.DayOfWeek.valueOf(request.getDayOfWeek()));
        if (request.getStartTime() != null)  item.setStartTime(request.getStartTime());
        if (request.getEndTime() != null)    item.setEndTime(request.getEndTime());
        if (request.getLocation() != null)   item.setLocation(request.getLocation());

        return ResponseEntity.ok(ClassItemDto.from(classRepository.save(item)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteClass(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id) {

        UUID userId = UUID.fromString(principal.getUsername());
        ClassItem item = classRepository.findById(id)
                .filter(c -> c.getUser().getId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Class not found: " + id));

        classRepository.delete(item);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/sync")
    public ResponseEntity<List<ClassItemDto>> syncClasses(
            @AuthenticationPrincipal UserDetails principal) {

        User user = resolveUser(principal);
        List<ClassItemDto> synced = calendarService.syncClasses(user)
                .stream()
                .map(ClassItemDto::from)
                .toList();
        return ResponseEntity.ok(synced);
    }

    private User resolveUser(UserDetails principal) {
        UUID userId = UUID.fromString(principal.getUsername());
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
    }
}
