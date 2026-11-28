CREATE TABLE IF NOT EXISTS reviewer_rejections (
  submission_id TEXT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  judge_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (submission_id, judge_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS idx_reviewer_rejections_submission ON reviewer_rejections(submission_id);
