package com.unisleep.repository;

import com.unisleep.model.SleepPlan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SleepPlanRepository extends JpaRepository<SleepPlan, UUID> {
    Optional<SleepPlan> findByUserIdAndPlanDate(UUID userId, LocalDate planDate);
    List<SleepPlan> findByUserIdAndPlanDateBetweenOrderByPlanDateAsc(UUID userId, LocalDate from, LocalDate to);
}
