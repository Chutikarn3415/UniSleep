package com.unisleep.repository;

import com.unisleep.model.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TaskRepository extends JpaRepository<Task, UUID> {

    /**
     * Native query to avoid Hibernate JPQL ordering issues with the PostgreSQL
     * custom 'task_priority' enum type. Sorts by due_date nulls last, then created_at desc.
     */
    @Query(value = "SELECT * FROM tasks WHERE user_id = :userId ORDER BY due_date ASC NULLS LAST, created_at DESC",
           nativeQuery = true)
    List<Task> findByUserIdOrderByDueDateAscPriorityDesc(@Param("userId") UUID userId);

    List<Task> findByUserIdAndDueDateBetween(UUID userId, LocalDate from, LocalDate to);
    List<Task> findByUserIdAndDueDate(UUID userId, LocalDate dueDate);
    Optional<Task> findByGoogleTaskId(String googleTaskId);
}
