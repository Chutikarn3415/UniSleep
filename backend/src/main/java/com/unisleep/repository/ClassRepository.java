package com.unisleep.repository;

import com.unisleep.model.ClassItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ClassRepository extends JpaRepository<ClassItem, UUID> {

    /**
     * Native query to avoid Hibernate JPQL ordering issues with the PostgreSQL
     * custom 'day_of_week' enum type. The enum's definition order governs the sort.
     */
    @Query(value = "SELECT * FROM classes WHERE user_id = :userId ORDER BY start_time ASC",
           nativeQuery = true)
    List<ClassItem> findByUserIdOrderByDayOfWeekAscStartTimeAsc(@Param("userId") UUID userId);

    /**
     * Native query: recurring classes for a given day-of-week (used by sleep planner).
     * Filters is_recurring=true so one-time events don't affect the weekly schedule.
     */
    @Query(value = "SELECT * FROM classes WHERE user_id = :userId AND day_of_week = CAST(:dayOfWeek AS day_of_week) AND is_recurring = true",
           nativeQuery = true)
    List<ClassItem> findByUserIdAndDayOfWeek(@Param("userId") UUID userId, @Param("dayOfWeek") String dayOfWeek);

    /** One-time events on a specific date (used by sleep planner for the exact tomorrow date). */
    List<ClassItem> findByUserIdAndEventDate(UUID userId, LocalDate eventDate);

    Optional<ClassItem> findByGoogleEventId(String googleEventId);
}
