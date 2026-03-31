CREATE TABLE sleep_plans (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id               UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_date             DATE NOT NULL,
    recommended_bedtime   TIME NOT NULL,
    wake_time             TIME NOT NULL,
    expected_hours        NUMERIC(3,1) NOT NULL,
    has_conflict          BOOLEAN NOT NULL DEFAULT FALSE,
    reasons               JSONB NOT NULL DEFAULT '[]',
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, plan_date)
);

CREATE INDEX idx_sleep_plans_user_id   ON sleep_plans(user_id);
CREATE INDEX idx_sleep_plans_plan_date ON sleep_plans(plan_date);
