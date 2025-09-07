
-- Remove indexes
DROP INDEX IF EXISTS idx_user_moderation_user;
DROP INDEX IF EXISTS idx_content_flags_content;
DROP INDEX IF EXISTS idx_content_flags_status;
DROP INDEX IF EXISTS idx_content_reports_content;
DROP INDEX IF EXISTS idx_content_reports_status;

-- Remove moderation columns
ALTER TABLE marketplace_listings DROP COLUMN moderation_notes;
ALTER TABLE marketplace_listings DROP COLUMN is_hidden;
ALTER TABLE marketplace_listings DROP COLUMN is_flagged;

ALTER TABLE post_comments DROP COLUMN moderation_notes;
ALTER TABLE post_comments DROP COLUMN is_hidden;
ALTER TABLE post_comments DROP COLUMN is_flagged;

ALTER TABLE posts DROP COLUMN moderation_notes;
ALTER TABLE posts DROP COLUMN is_hidden;
ALTER TABLE posts DROP COLUMN is_flagged;

ALTER TABLE user_profiles DROP COLUMN is_moderator;

-- Drop moderation tables
DROP TABLE user_moderation;
DROP TABLE moderation_actions;
DROP TABLE content_flags;
DROP TABLE content_reports;
