
-- Add new fields for enhanced marketplace listings
ALTER TABLE marketplace_listings ADD COLUMN condition_type TEXT DEFAULT 'used'; -- 'new' or 'used'
ALTER TABLE marketplace_listings ADD COLUMN hashtags TEXT; -- JSON array of hashtags
ALTER TABLE marketplace_listings ADD COLUMN subcategory TEXT; -- Engine, Exhaust, Wheels, etc.
ALTER TABLE marketplace_listings ADD COLUMN successful_transactions INTEGER DEFAULT 0;

-- Create marketplace hashtags table
CREATE TABLE marketplace_hashtags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tag TEXT NOT NULL UNIQUE,
  usage_count INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Junction table for listing hashtags
CREATE TABLE marketplace_listing_hashtags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL,
  hashtag_id INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Update user profiles to track successful transactions
ALTER TABLE user_profiles ADD COLUMN successful_transactions INTEGER DEFAULT 0;
