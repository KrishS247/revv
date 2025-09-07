
-- Remove sample attendees
DELETE FROM event_attendees WHERE event_id IN (
  SELECT id FROM events WHERE user_id LIKE 'sample_user_%'
);

-- Remove sample events
DELETE FROM events WHERE user_id LIKE 'sample_user_%';
