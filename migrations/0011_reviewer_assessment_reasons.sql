-- Record why a reviewer is adding or updating an assessment after prior reviews exist.
ALTER TABLE evaluations ADD COLUMN review_reason TEXT;
