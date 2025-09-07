
-- Insert sample events to showcase the events hub
INSERT INTO events (
  user_id, title, description, event_type, date_time, location, 
  max_attendees, current_attendees, cover_image_url, is_featured
) VALUES 
(
  'sample_user_1', 
  'Summer Car Show Spectacular', 
  'Join us for the biggest car show of the summer! Featuring classic cars, supercars, and everything in between. Prizes for best in show, people''s choice, and more categories. Food trucks and live music all day.',
  'car_show',
  datetime('now', '+7 days', '10:00'),
  'Central Park, New York, NY',
  500,
  127,
  'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1200',
  1
),
(
  'sample_user_2',
  'BMW Track Day at Laguna Seca',
  'Experience the thrill of Laguna Seca raceway with your BMW! Professional instructors available for all skill levels. Helmets provided, bring your racing spirit!',
  'track_day',
  datetime('now', '+14 days', '08:00'),
  'WeatherTech Raceway Laguna Seca, Monterey, CA',
  40,
  32,
  'https://images.unsplash.com/photo-1558618644-fac30c8013e1?w=1200',
  1
),
(
  'sample_user_3',
  'Cars & Coffee Downtown',
  'Weekly meetup for car enthusiasts! Bring your ride and enjoy great coffee while admiring amazing automobiles. All makes and models welcome.',
  'meet_up',
  datetime('now', '+2 days', '08:00'),
  'Downtown Coffee Plaza, Austin, TX',
  100,
  45,
  'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=1200',
  0
),
(
  'sample_user_4',
  'DIY Car Maintenance Workshop',
  'Learn essential car maintenance skills from certified mechanics. Topics include oil changes, brake inspection, tire rotation, and basic diagnostics. Tools and materials provided.',
  'workshop',
  datetime('now', '+21 days', '14:00'),
  'AutoCare Learning Center, Denver, CO',
  25,
  18,
  'https://images.unsplash.com/photo-1487837647815-bbc8f90fdad7?w=1200',
  0
),
(
  'sample_user_5',
  'Midnight Street Racing Championship',
  'Legal street racing on closed course! Time trials, drag races, and circuit challenges. Safety gear required. Prize pool of $10,000 total.',
  'race',
  datetime('now', '+10 days', '20:00'),
  'Phoenix International Raceway, Phoenix, AZ',
  80,
  67,
  'https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=1200',
  1
);

-- Insert some sample event attendees
INSERT INTO event_attendees (event_id, user_id, status) VALUES
(1, 'attendee_1', 'attending'),
(1, 'attendee_2', 'attending'),
(1, 'attendee_3', 'maybe'),
(2, 'attendee_1', 'attending'),
(2, 'attendee_4', 'attending'),
(3, 'attendee_2', 'attending'),
(3, 'attendee_3', 'attending'),
(3, 'attendee_5', 'attending');
