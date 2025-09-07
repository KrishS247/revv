
-- Content reports table
CREATE TABLE content_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reporter_user_id TEXT NOT NULL,
  content_type TEXT NOT NULL, -- 'post', 'comment', 'listing'
  content_id INTEGER NOT NULL,
  report_reason TEXT NOT NULL, -- 'spam', 'harassment', 'scam', 'inappropriate', 'fake_listing', 'other'
  report_details TEXT,
  status TEXT DEFAULT 'pending', -- 'pending', 'reviewed', 'dismissed', 'actioned'
  reviewed_by TEXT,
  reviewed_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Content flags table (for auto-flagged content)
CREATE TABLE content_flags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content_type TEXT NOT NULL, -- 'post', 'comment', 'listing'
  content_id INTEGER NOT NULL,
  flag_type TEXT NOT NULL, -- 'auto_spam', 'auto_scam', 'auto_inappropriate', 'manual'
  flag_reason TEXT NOT NULL,
  confidence_score REAL, -- 0-1 for auto-flags
  status TEXT DEFAULT 'active', -- 'active', 'resolved', 'dismissed'
  resolved_by TEXT,
  resolved_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Moderation actions table
CREATE TABLE moderation_actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  moderator_user_id TEXT NOT NULL,
  content_type TEXT NOT NULL,
  content_id INTEGER NOT NULL,
  action_type TEXT NOT NULL, -- 'hide', 'delete', 'warn_user', 'suspend_user', 'no_action'
  reason TEXT,
  duration INTEGER, -- for temporary actions (hours)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- User warnings/suspensions table
CREATE TABLE user_moderation (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  moderator_user_id TEXT NOT NULL,
  action_type TEXT NOT NULL, -- 'warning', 'temporary_suspension', 'permanent_ban'
  reason TEXT NOT NULL,
  expires_at DATETIME, -- for temporary suspensions
  is_active BOOLEAN DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Add moderation status columns to existing tables
ALTER TABLE posts ADD COLUMN is_flagged BOOLEAN DEFAULT 0;
ALTER TABLE posts ADD COLUMN is_hidden BOOLEAN DEFAULT 0;
ALTER TABLE posts ADD COLUMN moderation_notes TEXT;

ALTER TABLE post_comments ADD COLUMN is_flagged BOOLEAN DEFAULT 0;
ALTER TABLE post_comments ADD COLUMN is_hidden BOOLEAN DEFAULT 0;
ALTER TABLE post_comments ADD COLUMN moderation_notes TEXT;

ALTER TABLE marketplace_listings ADD COLUMN is_flagged BOOLEAN DEFAULT 0;
ALTER TABLE marketplace_listings ADD COLUMN is_hidden BOOLEAN DEFAULT 0;
ALTER TABLE marketplace_listings ADD COLUMN moderation_notes TEXT;

-- Add moderator role to user profiles
ALTER TABLE user_profiles ADD COLUMN is_moderator BOOLEAN DEFAULT 0;

-- Indexes for performance
CREATE INDEX idx_content_reports_status ON content_reports(status);
CREATE INDEX idx_content_reports_content ON content_reports(content_type, content_id);
CREATE INDEX idx_content_flags_status ON content_flags(status);
CREATE INDEX idx_content_flags_content ON content_flags(content_type, content_id);
CREATE INDEX idx_user_moderation_user ON user_moderation(user_id, is_active);
