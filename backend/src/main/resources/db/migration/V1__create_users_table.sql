CREATE TABLE users (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    google_id           VARCHAR(255) NOT NULL UNIQUE,
    email               VARCHAR(255) NOT NULL UNIQUE,
    name                VARCHAR(255) NOT NULL,
    photo_url           TEXT,
    weekday_wake_time   TIME NOT NULL DEFAULT '07:00',
    weekend_wake_time   TIME NOT NULL DEFAULT '08:30',
    target_sleep_hours  NUMERIC(3,1) NOT NULL DEFAULT 8.0,
    allow_naps          BOOLEAN NOT NULL DEFAULT FALSE,
    google_access_token TEXT,
    google_refresh_token TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_google_id ON users(google_id);
CREATE INDEX idx_users_email ON users(email);
