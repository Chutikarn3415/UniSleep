ALTER TABLE sleep_logs
    ADD COLUMN actual_wake_time TIME,
    ADD COLUMN quality          SMALLINT CHECK (quality >= 1 AND quality <= 5),
    ADD COLUMN notes            TEXT;
