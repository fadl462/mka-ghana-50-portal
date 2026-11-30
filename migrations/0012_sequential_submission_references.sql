CREATE TABLE IF NOT EXISTS submission_reference_sequence (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  last_number INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO submission_reference_sequence (id, last_number)
SELECT
  1,
  COALESCE(MAX(CASE
    WHEN SUBSTR(reference_code, 2) <> '' AND SUBSTR(reference_code, 2) NOT GLOB '*[^0-9]*'
    THEN CAST(SUBSTR(reference_code, 2) AS INTEGER)
    ELSE NULL
  END), 0)
FROM submissions;
