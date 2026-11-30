-- Sequential, database-backed public entry references.
-- Existing numeric #NNN references are respected; legacy references are left unchanged.
CREATE TABLE IF NOT EXISTS submission_reference_sequence (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  last_number INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO submission_reference_sequence (id, last_number)
SELECT
  1,
  COALESCE(MAX(CASE
    WHEN reference_code GLOB '#[0-9][0-9]*'
    THEN CAST(SUBSTR(reference_code, 2) AS INTEGER)
    ELSE NULL
  END), 0)
FROM submissions;
