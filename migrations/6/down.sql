
-- Remove sample reputation events
DELETE FROM reputation_events WHERE user_id IN ('sample_user_1', 'sample_user_2', 'sample_user_3');

-- Reset reputation scores to 0
UPDATE user_profiles SET reputation_score = 0, updated_at = datetime('now');
