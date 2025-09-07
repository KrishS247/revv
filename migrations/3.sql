
-- User cars table for "My Garage"
CREATE TABLE user_cars (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL,
  variant TEXT,
  color TEXT,
  mods TEXT, -- JSON array of modifications
  images TEXT, -- JSON array of image URLs
  is_primary BOOLEAN DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User reputation tracking
CREATE TABLE reputation_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  event_type TEXT NOT NULL, -- 'event_hosted', 'event_attended', 'marketplace_sale', 'marketplace_purchase'
  points INTEGER NOT NULL,
  reference_id INTEGER, -- ID of the event/listing
  reference_type TEXT, -- 'event', 'marketplace_listing'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User followers/following
CREATE TABLE user_follows (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  follower_id TEXT NOT NULL,
  following_id TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add reputation score to user profiles
ALTER TABLE user_profiles ADD COLUMN reputation_score INTEGER DEFAULT 0;
ALTER TABLE user_profiles ADD COLUMN cover_image_url TEXT;
