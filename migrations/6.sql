
-- Insert sample reputation events to demonstrate the system
INSERT INTO reputation_events (user_id, event_type, points, reference_id, reference_type) VALUES
('sample_user_1', 'event_hosted', 10, 1, 'event'),
('sample_user_1', 'event_hosted', 10, 2, 'event'),
('sample_user_1', 'event_attended', 5, 3, 'event'),
('sample_user_1', 'marketplace_sale', 15, 1, 'marketplace_listing'),
('sample_user_1', 'marketplace_purchase', 3, 2, 'marketplace_listing'),
('sample_user_2', 'event_hosted', 10, 4, 'event'),
('sample_user_2', 'event_attended', 5, 1, 'event'),
('sample_user_2', 'event_attended', 5, 2, 'event'),
('sample_user_2', 'marketplace_sale', 15, 3, 'marketplace_listing'),
('sample_user_3', 'event_attended', 5, 1, 'event'),
('sample_user_3', 'event_attended', 5, 2, 'event'),
('sample_user_3', 'marketplace_purchase', 3, 1, 'marketplace_listing'),
('sample_user_3', 'marketplace_purchase', 3, 2, 'marketplace_listing');

-- Update user profiles with calculated reputation scores
UPDATE user_profiles 
SET reputation_score = (
  SELECT COALESCE(SUM(points), 0) 
  FROM reputation_events 
  WHERE user_id = user_profiles.user_id
), updated_at = datetime('now');
