
-- Drop indexes
DROP INDEX idx_post_comments_post_id;
DROP INDEX idx_post_likes_user_id;
DROP INDEX idx_post_likes_post_id;
DROP INDEX idx_event_attendees_user_id;
DROP INDEX idx_event_attendees_event_id;
DROP INDEX idx_events_user_id;
DROP INDEX idx_events_date_time;
DROP INDEX idx_marketplace_created_at;
DROP INDEX idx_marketplace_category;
DROP INDEX idx_marketplace_user_id;
DROP INDEX idx_posts_created_at;
DROP INDEX idx_posts_user_id;
DROP INDEX idx_user_profiles_user_id;

-- Drop tables
DROP TABLE post_comments;
DROP TABLE post_likes;
DROP TABLE event_attendees;
DROP TABLE events;
DROP TABLE marketplace_listings;
DROP TABLE posts;
DROP TABLE user_profiles;
