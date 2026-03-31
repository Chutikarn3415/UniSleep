package com.unisleep.service;

import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.google.api.services.tasks.Tasks;
import com.google.api.services.tasks.model.TaskList;
import com.google.api.services.tasks.model.TaskLists;
import com.unisleep.model.Task;
import com.unisleep.model.User;
import com.unisleep.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

/**
 * Wraps Google Tasks API v1.
 * Syncs all incomplete tasks from all task lists for the user.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class GoogleTasksService {

    private static final GsonFactory JSON_FACTORY = GsonFactory.getDefaultInstance();

    private final TaskRepository taskRepository;

    /**
     * Sync all incomplete tasks from the user's Google Tasks.
     * Tasks already stored (matched by googleTaskId) are updated in-place.
     * Returns the full updated task list for this user.
     */
    public List<Task> syncTasks(User user) {
        if (!StringUtils.hasText(user.getGoogleAccessToken())) {
            log.warn("No Google access token for user {} — skipping Tasks sync", user.getId());
            return taskRepository.findByUserIdOrderByDueDateAscPriorityDesc(user.getId());
        }

        try {
            Tasks tasksService = buildTasksService(user.getGoogleAccessToken());

            // Collect all task lists (paginated)
            List<TaskList> allLists = new ArrayList<>();
            String listPageToken = null;
            do {
                TaskLists taskLists = tasksService.tasklists().list()
                        .setMaxResults(100)
                        .setPageToken(listPageToken)
                        .execute();
                if (taskLists.getItems() != null) allLists.addAll(taskLists.getItems());
                listPageToken = taskLists.getNextPageToken();
            } while (listPageToken != null);

            if (allLists.isEmpty()) {
                log.info("No task lists found for user {}", user.getId());
                return taskRepository.findByUserIdOrderByDueDateAscPriorityDesc(user.getId());
            }

            log.info("Syncing {} task lists for user {}", allLists.size(), user.getId());
            List<Task> saved = new ArrayList<>();

            for (TaskList list : allLists) {
                // Paginate through all tasks in each list
                String taskPageToken = null;
                do {
                    com.google.api.services.tasks.model.Tasks googleTasks = tasksService.tasks()
                            .list(list.getId())
                            .setShowCompleted(true)   // fetch all — we store status, not filter it
                            .setShowHidden(true)       // include hidden/archived tasks
                            .setMaxResults(100)
                            .setPageToken(taskPageToken)
                            .execute();

                    if (googleTasks.getItems() != null) {
                        for (com.google.api.services.tasks.model.Task gt : googleTasks.getItems()) {
                            if (gt.getTitle() == null || gt.getTitle().isBlank()) continue;

                            Task task = buildTask(gt, user);
                            Task persisted = taskRepository
                                    .findByGoogleTaskId(gt.getId())
                                    .map(existing -> {
                                        existing.setTitle(task.getTitle());
                                        existing.setDueDate(task.getDueDate());
                                        existing.setStatus(task.getStatus());
                                        return existing;
                                    })
                                    .orElse(task);
                            saved.add(taskRepository.save(persisted));
                        }
                    }
                    taskPageToken = googleTasks.getNextPageToken();
                } while (taskPageToken != null);
            }

            log.info("Tasks sync complete for user {}: {} tasks synced from {} lists",
                    user.getId(), saved.size(), allLists.size());

        } catch (Exception e) {
            log.error("Tasks sync failed for user {} [{}]: {}", user.getId(), e.getClass().getName(), e.getMessage(), e);
        }

        return taskRepository.findByUserIdOrderByDueDateAscPriorityDesc(user.getId());
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private Tasks buildTasksService(String accessToken) throws Exception {
        NetHttpTransport transport = GoogleNetHttpTransport.newTrustedTransport();
        return new Tasks.Builder(transport, JSON_FACTORY,
                request -> request.getHeaders().setAuthorization("Bearer " + accessToken))
                .setApplicationName("UniSleep")
                .build();
    }

    private Task buildTask(com.google.api.services.tasks.model.Task gt, User user) {
        LocalDate dueDate = null;
        if (gt.getDue() != null) {
            try {
                // Google Tasks due date format: "2026-03-25T00:00:00.000Z"
                dueDate = LocalDate.parse(gt.getDue().substring(0, 10));
            } catch (DateTimeParseException | StringIndexOutOfBoundsException ignored) {}
        }

        Task.Status status = "completed".equalsIgnoreCase(gt.getStatus())
                ? Task.Status.DONE
                : Task.Status.PENDING;

        return Task.builder()
                .user(user)
                .title(gt.getTitle())
                .dueDate(dueDate)
                .estimatedHours(BigDecimal.ZERO)   // Google Tasks has no time estimate
                .priority(Task.Priority.MEDIUM)     // Google Tasks has no priority field
                .status(status)
                .googleTaskId(gt.getId())
                .build();
    }
}
