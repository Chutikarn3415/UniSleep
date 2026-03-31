package com.unisleep.controller;

import com.unisleep.dto.CreateTaskRequest;
import com.unisleep.dto.TaskDto;
import com.unisleep.dto.UpdateTaskRequest;
import com.unisleep.exception.ResourceNotFoundException;
import com.unisleep.model.Task;
import com.unisleep.model.User;
import com.unisleep.repository.TaskRepository;
import com.unisleep.repository.UserRepository;
import com.unisleep.service.GoogleTasksService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * GET  /tasks        — list all tasks for the authenticated user
 * POST /tasks        — manually create a new task
 * POST /tasks/sync   — trigger Google Tasks sync, returns updated list
 */
@RestController
@RequestMapping("/tasks")
@RequiredArgsConstructor
public class TaskController {

    private final UserRepository    userRepository;
    private final TaskRepository    taskRepository;
    private final GoogleTasksService tasksService;

    @GetMapping
    public ResponseEntity<List<TaskDto>> getTasks(
            @AuthenticationPrincipal UserDetails principal) {

        UUID userId = UUID.fromString(principal.getUsername());
        List<TaskDto> tasks = taskRepository
                .findByUserIdOrderByDueDateAscPriorityDesc(userId)
                .stream()
                .map(TaskDto::from)
                .toList();
        return ResponseEntity.ok(tasks);
    }

    @PostMapping
    public ResponseEntity<TaskDto> createTask(
            @AuthenticationPrincipal UserDetails principal,
            @RequestBody CreateTaskRequest request) {

        User user = resolveUser(principal);
        Task task = Task.builder()
                .user(user)
                .title(request.getTitle())
                .dueDate(request.getDueDate())
                .estimatedHours(request.getEstimatedHours() != null
                        ? request.getEstimatedHours()
                        : BigDecimal.ZERO)
                .priority(Task.Priority.valueOf(request.getPriority()))
                .status(Task.Status.PENDING)
                .build();
        Task saved = taskRepository.save(task);
        return ResponseEntity.ok(TaskDto.from(saved));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TaskDto> updateTask(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id,
            @RequestBody UpdateTaskRequest request) {

        UUID userId = UUID.fromString(principal.getUsername());
        Task task = taskRepository.findById(id)
                .filter(t -> t.getUser().getId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Task not found: " + id));

        if (request.getTitle() != null)          task.setTitle(request.getTitle());
        if (request.getDueDate() != null)        task.setDueDate(request.getDueDate());
        if (request.getEstimatedHours() != null) task.setEstimatedHours(request.getEstimatedHours());
        if (request.getPriority() != null)       task.setPriority(Task.Priority.valueOf(request.getPriority()));
        if (request.getStatus() != null)         task.setStatus(Task.Status.valueOf(request.getStatus()));

        return ResponseEntity.ok(TaskDto.from(taskRepository.save(task)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTask(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id) {

        UUID userId = UUID.fromString(principal.getUsername());
        Task task = taskRepository.findById(id)
                .filter(t -> t.getUser().getId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Task not found: " + id));

        taskRepository.delete(task);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/sync")
    public ResponseEntity<List<TaskDto>> syncTasks(
            @AuthenticationPrincipal UserDetails principal) {

        User user = resolveUser(principal);
        List<TaskDto> synced = tasksService.syncTasks(user)
                .stream()
                .map(TaskDto::from)
                .toList();
        return ResponseEntity.ok(synced);
    }

    private User resolveUser(UserDetails principal) {
        UUID userId = UUID.fromString(principal.getUsername());
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
    }
}
