
-- Remove added columns
ALTER TABLE user_profiles DROP COLUMN successful_transactions;
DROP TABLE marketplace_listing_hashtags;
DROP TABLE marketplace_hashtags;
ALTER TABLE marketplace_listings DROP COLUMN subcategory;
ALTER TABLE marketplace_listings DROP COLUMN hashtags;
ALTER TABLE marketplace_listings DROP COLUMN condition_type;
ALTER TABLE marketplace_listings DROP COLUMN successful_transactions;
