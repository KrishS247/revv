
-- Add new fields to user_profiles for enhanced onboarding
ALTER TABLE user_profiles ADD COLUMN real_name TEXT;
ALTER TABLE user_profiles ADD COLUMN is_verified BOOLEAN DEFAULT 0;
ALTER TABLE user_profiles ADD COLUMN verification_status TEXT DEFAULT 'pending'; -- 'pending', 'id_verified', 'face_verified', 'fully_verified'
ALTER TABLE user_profiles ADD COLUMN phone_number TEXT;
ALTER TABLE user_profiles ADD COLUMN onboarding_completed BOOLEAN DEFAULT 0;

-- Create verification records table for tracking verification attempts
CREATE TABLE user_verifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  verification_type TEXT NOT NULL, -- 'id_document', 'facial_scan'
  status TEXT NOT NULL, -- 'pending', 'in_progress', 'verified', 'failed'
  provider TEXT, -- 'stripe_identity', 'onfido', etc.
  provider_session_id TEXT,
  verification_data TEXT, -- JSON data from provider
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_verifications_user_id ON user_verifications(user_id);
CREATE INDEX idx_user_verifications_type ON user_verifications(verification_type);
