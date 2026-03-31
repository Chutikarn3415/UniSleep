package com.unisleep.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "sleep_plans",
       uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "plan_date"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SleepPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "plan_date", nullable = false)
    private LocalDate planDate;

    @Column(name = "recommended_bedtime", nullable = false)
    private LocalTime recommendedBedtime;

    @Column(name = "wake_time", nullable = false)
    private LocalTime wakeTime;

    @Column(name = "expected_hours", nullable = false)
    private BigDecimal expectedHours;

    @Column(name = "has_conflict", nullable = false)
    private Boolean hasConflict = false;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "reasons", columnDefinition = "jsonb")
    private List<PlanReason> reasons;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @Getter @Setter @NoArgsConstructor @AllArgsConstructor
    public static class PlanReason {
        private String key;
        private String detail;
    }
}
