CREATE TYPE task_priority AS ENUM ('LOW', 'MEDIUM', 'HIGH');
CREATE TYPE task_status   AS ENUM ('PENDING', 'IN_PROGRESS', 'DONE');

CREATE TABLE tasks (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title            VARCHAR(500) NOT NULL,
    due_date         DATE,
    estimated_hours  NUMERIC(4,1) DEFAULT 0,
    priority         task_priority NOT NULL DEFAULT 'MEDIUM',
    status           task_status   NOT NULL DEFAULT 'PENDING',
    google_task_id   VARCHAR(255),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tasks_user_id  ON tasks(user_id);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);
CREATE INDEX idx_tasks_google_task_id ON tasks(google_task_id);
