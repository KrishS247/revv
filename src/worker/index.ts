import { Hono } from "hono";
import { cors } from "hono/cors";
import { getCookie, setCookie } from "hono/cookie";
import {
  exchangeCodeForSessionToken,
  getOAuthRedirectUrl,
  authMiddleware,
  deleteSession,
  MOCHA_SESSION_TOKEN_COOKIE_NAME,
} from "@getmocha/users-service/backend";
import { moderateContent } from "../shared/moderation";

const app = new Hono<{ Bindings: Env }>();

// Enable CORS for all routes
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}));

// Auth routes
app.get('/api/oauth/google/redirect_url', async (c) => {
  const redirectUrl = await getOAuthRedirectUrl('google', {
    apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
    apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
  });

  return c.json({ redirectUrl }, 200);
});

app.post("/api/sessions", async (c) => {
  const body = await c.req.json();

  if (!body.code) {
    return c.json({ error: "No authorization code provided" }, 400);
  }

  const sessionToken = await exchangeCodeForSessionToken(body.code, {
    apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
    apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
  });

  setCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    path: "/",
    sameSite: "none",
    secure: true,
    maxAge: 60 * 24 * 60 * 60, // 60 days
  });

  return c.json({ success: true }, 200);
});

app.get("/api/users/me", authMiddleware, async (c) => {
  return c.json(c.get("user"));
});

app.get('/api/logout', async (c) => {
  const sessionToken = getCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME);

  if (typeof sessionToken === 'string') {
    await deleteSession(sessionToken, {
      apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
      apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
    });
  }

  setCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME, '', {
    httpOnly: true,
    path: '/',
    sameSite: 'none',
    secure: true,
    maxAge: 0,
  });

  return c.json({ success: true }, 200);
});

// Posts API
app.get('/api/posts', async (c) => {
  const hashtag = c.req.query('hashtag');
  
  let query = `
    SELECT p.*, 
           COALESCE(up.username, up.real_name, 'Anonymous User') as username, 
           up.profile_image_url
    FROM posts p
    LEFT JOIN user_profiles up ON p.user_id = up.user_id
    WHERE p.is_hidden = 0
  `;
  
  const params = [];
  
  if (hashtag) {
    query += `
    AND p.id IN (
      SELECT DISTINCT ph.post_id 
      FROM post_hashtags ph
      JOIN hashtags h ON ph.hashtag_id = h.id
      WHERE h.tag = ? COLLATE NOCASE
    )`;
    params.push(hashtag);
  }
  
  query += ' ORDER BY p.created_at DESC LIMIT 50';

  const { results } = await c.env.DB.prepare(query).bind(...params).all();
  return c.json(results);
});

app.post('/api/posts', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const body = await c.req.json();

  // Ensure user has a profile
  let userProfile = await c.env.DB.prepare(`
    SELECT id FROM user_profiles WHERE user_id = ?
  `).bind(user.id).first();

  if (!userProfile) {
    // Create a basic profile if it doesn't exist
    await c.env.DB.prepare(`
      INSERT INTO user_profiles (user_id, username, real_name)
      VALUES (?, ?, ?)
    `).bind(
      user.id,
      user.google_user_data?.name || user.email.split('@')[0],
      user.google_user_data?.name || null
    ).run();
  }

  // Check if user is suspended
  const suspension = await c.env.DB.prepare(`
    SELECT id FROM user_moderation 
    WHERE user_id = ? AND is_active = 1 
    AND (expires_at IS NULL OR expires_at > datetime('now'))
  `).bind(user.id).first();

  if (suspension) {
    return c.json({ error: "Account suspended. Cannot create posts." }, 403);
  }

  // Moderate content
  const moderationResult = moderateContent(body.content, 'post');
  
  if (moderationResult.isBlocked) {
    return c.json({ 
      error: "Content blocked by automatic moderation",
      reason: moderationResult.reason 
    }, 400);
  }

  // Insert the post
  const { success, meta } = await c.env.DB.prepare(`
    INSERT INTO posts (user_id, content, image_urls, car_tags, is_flagged)
    VALUES (?, ?, ?, ?, ?)
  `).bind(
    user.id,
    body.content,
    JSON.stringify(body.image_urls || []),
    JSON.stringify(body.car_tags || []),
    moderationResult.flags.length > 0 ? 1 : 0
  ).run();

  if (!success) {
    return c.json({ error: "Failed to create post" }, 500);
  }

  const postId = meta.last_row_id;

  // Create auto-flags if content was flagged
  if (moderationResult.flags.length > 0) {
    for (const flag of moderationResult.flags) {
      await c.env.DB.prepare(`
        INSERT INTO content_flags (content_type, content_id, flag_type, flag_reason, confidence_score)
        VALUES (?, ?, ?, ?, ?)
      `).bind('post', postId, `auto_${flag}`, moderationResult.reason || `Auto-flagged for ${flag}`, moderationResult.confidenceScore).run();
    }
  }

  // Extract and process hashtags from content and car_tags
  const allHashtags = new Set<string>();
  
  // Extract hashtags from content
  const contentHashtags = body.content.match(/#(\w+)/g);
  if (contentHashtags) {
    contentHashtags.forEach((tag: string) => {
      allHashtags.add(tag.substring(1).toLowerCase());
    });
  }
  
  // Add car_tags as hashtags
  if (body.car_tags && Array.isArray(body.car_tags)) {
    body.car_tags.forEach((tag: string) => {
      allHashtags.add(tag.toLowerCase().trim());
    });
  }

  // Process hashtags
  for (const tag of allHashtags) {
    if (tag.length > 0) {
      // Insert or update hashtag
      await c.env.DB.prepare(`
        INSERT INTO hashtags (tag, usage_count) 
        VALUES (?, 1)
        ON CONFLICT(tag) DO UPDATE SET 
          usage_count = usage_count + 1,
          updated_at = datetime('now')
      `).bind(tag).run();

      // Get hashtag ID
      const hashtagResult = await c.env.DB.prepare(`
        SELECT id FROM hashtags WHERE tag = ?
      `).bind(tag).first();

      if (hashtagResult) {
        // Link post to hashtag
        await c.env.DB.prepare(`
          INSERT INTO post_hashtags (post_id, hashtag_id)
          VALUES (?, ?)
        `).bind(postId, hashtagResult.id).run();
      }
    }
  }

  return c.json({ success: true }, 201);
});

// Marketplace API
app.get('/api/marketplace', async (c) => {
  const category = c.req.query('category');
  const sort = c.req.query('sort') || 'newest';
  
  let query = `
    SELECT ml.*, 
           up.username, 
           up.profile_image_url, 
           up.reputation_score,
           up.successful_transactions as user_successful_transactions
    FROM marketplace_listings ml
    LEFT JOIN user_profiles up ON ml.user_id = up.user_id
    WHERE ml.is_sold = 0 AND ml.is_hidden = 0
  `;
  
  const params = [];
  
  if (category) {
    query += ' AND ml.category = ?';
    params.push(category);
  }
  
  // Add sorting
  switch (sort) {
    case 'oldest':
      query += ' ORDER BY ml.created_at ASC';
      break;
    case 'price_low':
      query += ' ORDER BY ml.price ASC';
      break;
    case 'price_high':
      query += ' ORDER BY ml.price DESC';
      break;
    case 'most_viewed':
      query += ' ORDER BY ml.views_count DESC';
      break;
    case 'newest':
    default:
      query += ' ORDER BY ml.created_at DESC';
      break;
  }
  
  query += ' LIMIT 50';

  const { results } = await c.env.DB.prepare(query).bind(...params).all();
  return c.json(results);
});

// Get single marketplace listing
app.get('/api/marketplace/:listingId', async (c) => {
  const listingId = c.req.param('listingId');
  
  const listing = await c.env.DB.prepare(`
    SELECT ml.*, 
           up.username, 
           up.profile_image_url, 
           up.reputation_score,
           up.successful_transactions as user_successful_transactions
    FROM marketplace_listings ml
    LEFT JOIN user_profiles up ON ml.user_id = up.user_id
    WHERE ml.id = ? AND ml.is_hidden = 0
  `).bind(listingId).first();

  if (!listing) {
    return c.json({ error: "Listing not found" }, 404);
  }

  return c.json(listing);
});

// Increment listing view count
app.post('/api/marketplace/:listingId/view', authMiddleware, async (c) => {
  const user = c.get("user");
  const listingId = c.req.param('listingId');
  
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  // Don't count views from the listing owner
  const listing = await c.env.DB.prepare(`
    SELECT user_id FROM marketplace_listings WHERE id = ?
  `).bind(listingId).first();

  if (listing && listing.user_id !== user.id) {
    await c.env.DB.prepare(`
      UPDATE marketplace_listings 
      SET views_count = views_count + 1, updated_at = datetime('now')
      WHERE id = ?
    `).bind(listingId).run();
  }

  return c.json({ success: true });
});

app.post('/api/marketplace', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const body = await c.req.json();

  // Ensure user has a profile first
  let userProfile = await c.env.DB.prepare(`
    SELECT id FROM user_profiles WHERE user_id = ?
  `).bind(user.id).first();

  if (!userProfile) {
    // Create a basic profile if it doesn't exist
    await c.env.DB.prepare(`
      INSERT INTO user_profiles (user_id, username, real_name)
      VALUES (?, ?, ?)
    `).bind(
      user.id,
      user.google_user_data?.name || user.email.split('@')[0],
      user.google_user_data?.name || null
    ).run();
  }

  // Check if user is suspended
  const suspension = await c.env.DB.prepare(`
    SELECT id FROM user_moderation 
    WHERE user_id = ? AND is_active = 1 
    AND (expires_at IS NULL OR expires_at > datetime('now'))
  `).bind(user.id).first();

  if (suspension) {
    return c.json({ error: "Account suspended. Cannot create listings." }, 403);
  }

  // Moderate content (title + description)
  const contentToModerate = `${body.title} ${body.description}`;
  const moderationResult = moderateContent(contentToModerate, 'listing');
  
  if (moderationResult.isBlocked) {
    return c.json({ 
      error: "Listing blocked by automatic moderation",
      reason: moderationResult.reason 
    }, 400);
  }

  const { success, meta } = await c.env.DB.prepare(`
    INSERT INTO marketplace_listings (
      user_id, title, description, price, currency, category, subcategory,
      make, model, year, mileage, condition_rating, condition_type, 
      hashtags, images, location, is_flagged
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    user.id,
    body.title,
    body.description,
    body.price,
    body.currency || 'USD',
    body.category,
    body.subcategory,
    body.make,
    body.model,
    body.year,
    body.mileage,
    body.condition_rating,
    body.condition_type,
    JSON.stringify(body.hashtags || []),
    JSON.stringify(body.images || []),
    body.location,
    moderationResult.flags.length > 0 ? 1 : 0
  ).run();

  if (!success) {
    return c.json({ error: "Failed to create listing" }, 500);
  }

  const listingId = meta.last_row_id;

  // Create auto-flags if content was flagged
  if (moderationResult.flags.length > 0) {
    for (const flag of moderationResult.flags) {
      await c.env.DB.prepare(`
        INSERT INTO content_flags (content_type, content_id, flag_type, flag_reason, confidence_score)
        VALUES (?, ?, ?, ?, ?)
      `).bind('listing', listingId, `auto_${flag}`, moderationResult.reason || `Auto-flagged for ${flag}`, moderationResult.confidenceScore).run();
    }
  }

  // Process hashtags
  if (body.hashtags && Array.isArray(body.hashtags)) {
    for (const tag of body.hashtags) {
      if (tag.trim()) {
        const cleanTag = tag.trim().toLowerCase();
        
        // Insert or update hashtag
        await c.env.DB.prepare(`
          INSERT INTO marketplace_hashtags (tag, usage_count) 
          VALUES (?, 1)
          ON CONFLICT(tag) DO UPDATE SET 
            usage_count = usage_count + 1,
            updated_at = datetime('now')
        `).bind(cleanTag).run();

        // Get hashtag ID
        const hashtagResult = await c.env.DB.prepare(`
          SELECT id FROM marketplace_hashtags WHERE tag = ?
        `).bind(cleanTag).first();

        if (hashtagResult) {
          // Link listing to hashtag
          await c.env.DB.prepare(`
            INSERT INTO marketplace_listing_hashtags (listing_id, hashtag_id)
            VALUES (?, ?)
          `).bind(listingId, hashtagResult.id).run();
        }
      }
    }
  }

  return c.json({ success: true }, 201);
});

// Events API
app.get('/api/events', async (c) => {
  const { results } = await c.env.DB.prepare(`
    SELECT e.*, up.username, up.profile_image_url
    FROM events e
    LEFT JOIN user_profiles up ON e.user_id = up.user_id
    WHERE e.date_time >= datetime('now')
    ORDER BY e.is_featured DESC, e.date_time ASC
    LIMIT 50
  `).all();

  return c.json(results);
});

app.post('/api/events', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  // Ensure user has a profile first
  let profile = await c.env.DB.prepare(`
    SELECT is_verified FROM user_profiles WHERE user_id = ?
  `).bind(user.id).first();

  if (!profile) {
    // Create a basic profile if it doesn't exist
    await c.env.DB.prepare(`
      INSERT INTO user_profiles (user_id, username, real_name, is_verified)
      VALUES (?, ?, ?, ?)
    `).bind(
      user.id,
      user.google_user_data?.name || user.email.split('@')[0],
      user.google_user_data?.name || null,
      0
    ).run();
    
    profile = { is_verified: 0 };
  }

  // For MVP, allow any user to create events (remove verification requirement)
  // if (!profile || !profile.is_verified) {
  //   return c.json({ error: "Only verified users can create events" }, 403);
  // }

  const body = await c.req.json();

  const { success, meta } = await c.env.DB.prepare(`
    INSERT INTO events (
      user_id, title, description, event_type, date_time, 
      location, max_attendees, cover_image_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    user.id,
    body.title,
    body.description,
    body.event_type,
    body.date_time,
    body.location,
    body.max_attendees,
    body.cover_image_url
  ).run();

  if (!success) {
    return c.json({ error: "Failed to create event" }, 500);
  }

  // Add reputation points for hosting an event
  await c.env.DB.prepare(`
    INSERT INTO reputation_events (user_id, event_type, points, reference_id, reference_type)
    VALUES (?, 'event_hosted', 10, ?, 'event')
  `).bind(user.id, meta.last_row_id).run();

  // Update user's reputation score
  await c.env.DB.prepare(`
    UPDATE user_profiles 
    SET reputation_score = (
      SELECT COALESCE(SUM(points), 0) 
      FROM reputation_events 
      WHERE user_id = ?
    ), updated_at = datetime('now')
    WHERE user_id = ?
  `).bind(user.id, user.id).run();

  return c.json({ success: true }, 201);
});

// Onboarding status check
app.get('/api/users/onboarding-status', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const profile = await c.env.DB.prepare(`
    SELECT onboarding_completed FROM user_profiles WHERE user_id = ?
  `).bind(user.id).first();

  return c.json({ 
    needsOnboarding: !profile || !profile.onboarding_completed 
  });
});

// Complete onboarding
app.post('/api/onboarding/complete', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  
  const body = await c.req.json();

  // Check if profile exists
  const existingProfile = await c.env.DB.prepare(`
    SELECT id FROM user_profiles WHERE user_id = ?
  `).bind(user.id).first();

  if (existingProfile) {
    // Update existing profile
    const { success } = await c.env.DB.prepare(`
      UPDATE user_profiles 
      SET real_name = ?, username = ?, phone_number = ?, onboarding_completed = 1, updated_at = datetime('now')
      WHERE user_id = ?
    `).bind(
      body.real_name,
      body.username,
      body.phone_number,
      user.id
    ).run();

    if (!success) {
      return c.json({ error: "Failed to update profile" }, 500);
    }
  } else {
    // Create new profile
    const { success } = await c.env.DB.prepare(`
      INSERT INTO user_profiles (
        user_id, real_name, username, phone_number, onboarding_completed
      ) VALUES (?, ?, ?, ?, 1)
    `).bind(
      user.id,
      body.real_name,
      body.username,
      body.phone_number
    ).run();

    if (!success) {
      return c.json({ error: "Failed to create profile" }, 500);
    }
  }

  return c.json({ success: true });
});

// Verification endpoints (placeholders for future implementation)
app.post('/api/verification/id/initiate', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  // This would integrate with Stripe Identity or similar service
  // For now, return a placeholder response
  return c.json({ 
    error: "ID verification not yet implemented",
    message: "This feature requires integration with Stripe Identity or similar service"
  }, 501);
});

app.post('/api/verification/facial/initiate', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  // This would integrate with a facial verification service like Onfido
  // For now, return a placeholder response
  return c.json({ 
    error: "Facial verification not yet implemented",
    message: "This feature requires integration with a facial verification service"
  }, 501);
});

// User profile management
app.get('/api/profile/:userId', async (c) => {
  const userId = c.req.param('userId');
  
  const profile = await c.env.DB.prepare(`
    SELECT * FROM user_profiles WHERE user_id = ?
  `).bind(userId).first();

  if (!profile) {
    return c.json({ error: "Profile not found" }, 404);
  }

  return c.json(profile);
});

app.post('/api/profile', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  
  try {
    const body = await c.req.json();
    console.log('Profile update request:', { userId: user.id, body });

    // Check if profile exists
    const existingProfile = await c.env.DB.prepare(`
      SELECT id FROM user_profiles WHERE user_id = ?
    `).bind(user.id).first();

    if (existingProfile) {
      // Update existing profile including cover_image_url
      const { success, error } = await c.env.DB.prepare(`
        UPDATE user_profiles 
        SET username = ?, bio = ?, profile_image_url = ?, location = ?, 
            favorite_car_brands = ?, cover_image_url = ?, updated_at = datetime('now')
        WHERE user_id = ?
      `).bind(
        body.username || null,
        body.bio || null,
        body.profile_image_url || null,
        body.location || null,
        body.favorite_car_brands ? JSON.stringify(body.favorite_car_brands) : null,
        body.cover_image_url || null,
        user.id
      ).run();

      if (!success) {
        console.error('Profile update failed:', error);
        return c.json({ error: "Failed to update profile", details: error }, 500);
      }
    } else {
      // Create new profile
      const { success, error } = await c.env.DB.prepare(`
        INSERT INTO user_profiles (
          user_id, username, bio, profile_image_url, location, favorite_car_brands, cover_image_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `).bind(
        user.id,
        body.username || null,
        body.bio || null,
        body.profile_image_url || null,
        body.location || null,
        body.favorite_car_brands ? JSON.stringify(body.favorite_car_brands) : null,
        body.cover_image_url || null
      ).run();

      if (!success) {
        console.error('Profile creation failed:', error);
        return c.json({ error: "Failed to create profile", details: error }, 500);
      }
    }

    console.log('Profile updated successfully');
    return c.json({ success: true });
  } catch (error) {
    console.error('Profile update error:', error);
    return c.json({ error: "Internal server error", details: error instanceof Error ? error.message : 'Unknown error' }, 500);
  }
});

// Garage API endpoints
app.get('/api/garage/cars', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const { results } = await c.env.DB.prepare(`
    SELECT * FROM user_cars 
    WHERE user_id = ? 
    ORDER BY is_primary DESC, created_at DESC
  `).bind(user.id).all();

  return c.json(results);
});

app.post('/api/garage/cars', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const body = await c.req.json();

  const { success } = await c.env.DB.prepare(`
    INSERT INTO user_cars (
      user_id, make, model, year, variant, color, mods, images, is_primary
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    user.id,
    body.make,
    body.model,
    body.year,
    body.variant,
    body.color,
    JSON.stringify(body.mods || []),
    JSON.stringify(body.images || []),
    body.is_primary ? 1 : 0
  ).run();

  if (!success) {
    return c.json({ error: "Failed to add car" }, 500);
  }

  return c.json({ success: true }, 201);
});

app.get('/api/garage/stats', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  // Get follower/following counts
  const followersResult = await c.env.DB.prepare(`
    SELECT COUNT(*) as count FROM user_follows WHERE following_id = ?
  `).bind(user.id).first();
  
  const followingResult = await c.env.DB.prepare(`
    SELECT COUNT(*) as count FROM user_follows WHERE follower_id = ?
  `).bind(user.id).first();

  // Get posts count
  const postsResult = await c.env.DB.prepare(`
    SELECT COUNT(*) as count FROM posts WHERE user_id = ?
  `).bind(user.id).first();

  // Get events hosted count
  const eventsHostedResult = await c.env.DB.prepare(`
    SELECT COUNT(*) as count FROM events WHERE user_id = ?
  `).bind(user.id).first();

  // Get events attended count
  const eventsAttendedResult = await c.env.DB.prepare(`
    SELECT COUNT(*) as count FROM event_attendees WHERE user_id = ? AND status = 'attending'
  `).bind(user.id).first();

  return c.json({
    followers: followersResult?.count || 0,
    following: followingResult?.count || 0,
    posts: postsResult?.count || 0,
    eventsHosted: eventsHostedResult?.count || 0,
    eventsAttended: eventsAttendedResult?.count || 0,
  });
});

app.get('/api/garage/recent-events', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  // Get events hosted by user
  const hostedEvents = await c.env.DB.prepare(`
    SELECT e.*, 'hosted' as participation_type
    FROM events e
    WHERE e.user_id = ?
    ORDER BY e.date_time DESC
    LIMIT 5
  `).bind(user.id).all();

  // Get events attended by user
  const attendedEvents = await c.env.DB.prepare(`
    SELECT e.*, 'attended' as participation_type
    FROM events e
    INNER JOIN event_attendees ea ON e.id = ea.event_id
    WHERE ea.user_id = ? AND ea.status = 'attending' AND e.user_id != ?
    ORDER BY e.date_time DESC
    LIMIT 5
  `).bind(user.id, user.id).all();

  // Combine and sort by date
  const allEvents = [...hostedEvents.results, ...attendedEvents.results]
    .sort((a: any, b: any) => new Date(b.date_time as string).getTime() - new Date(a.date_time as string).getTime())
    .slice(0, 10);

  return c.json(allEvents);
});

// Follow/Unfollow users
app.post('/api/users/:userId/follow', authMiddleware, async (c) => {
  const user = c.get("user");
  const targetUserId = c.req.param('userId');
  
  if (!user || user.id === targetUserId) {
    return c.json({ error: "Invalid request" }, 400);
  }

  // Check if already following
  const existing = await c.env.DB.prepare(`
    SELECT id FROM user_follows WHERE follower_id = ? AND following_id = ?
  `).bind(user.id, targetUserId).first();

  if (existing) {
    return c.json({ error: "Already following" }, 400);
  }

  const { success } = await c.env.DB.prepare(`
    INSERT INTO user_follows (follower_id, following_id) VALUES (?, ?)
  `).bind(user.id, targetUserId).run();

  if (!success) {
    return c.json({ error: "Failed to follow user" }, 500);
  }

  return c.json({ success: true });
});

app.delete('/api/users/:userId/follow', authMiddleware, async (c) => {
  const user = c.get("user");
  const targetUserId = c.req.param('userId');
  
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const { success } = await c.env.DB.prepare(`
    DELETE FROM user_follows WHERE follower_id = ? AND following_id = ?
  `).bind(user.id, targetUserId).run();

  if (!success) {
    return c.json({ error: "Failed to unfollow user" }, 500);
  }

  return c.json({ success: true });
});

// Add reputation points (called internally when events/transactions happen)
app.post('/api/reputation/add', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const body = await c.req.json();

  // Add reputation event
  const { success: eventSuccess } = await c.env.DB.prepare(`
    INSERT INTO reputation_events (user_id, event_type, points, reference_id, reference_type)
    VALUES (?, ?, ?, ?, ?)
  `).bind(
    body.user_id || user.id,
    body.event_type,
    body.points,
    body.reference_id,
    body.reference_type
  ).run();

  if (!eventSuccess) {
    return c.json({ error: "Failed to add reputation event" }, 500);
  }

  // Update user's total reputation score
  const { success: updateSuccess } = await c.env.DB.prepare(`
    UPDATE user_profiles 
    SET reputation_score = (
      SELECT COALESCE(SUM(points), 0) 
      FROM reputation_events 
      WHERE user_id = ?
    ), updated_at = datetime('now')
    WHERE user_id = ?
  `).bind(body.user_id || user.id, body.user_id || user.id).run();

  if (!updateSuccess) {
    return c.json({ error: "Failed to update reputation score" }, 500);
  }

  return c.json({ success: true });
});

// Post likes API
app.post('/api/posts/:postId/like', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  
  const postId = c.req.param('postId');

  // Check if already liked
  const existingLike = await c.env.DB.prepare(`
    SELECT id FROM post_likes WHERE post_id = ? AND user_id = ?
  `).bind(postId, user.id).first();

  if (existingLike) {
    return c.json({ error: "Already liked" }, 400);
  }

  // Add like
  const { success } = await c.env.DB.prepare(`
    INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)
  `).bind(postId, user.id).run();

  if (!success) {
    return c.json({ error: "Failed to like post" }, 500);
  }

  // Update likes count
  await c.env.DB.prepare(`
    UPDATE posts 
    SET likes_count = (
      SELECT COUNT(*) FROM post_likes WHERE post_id = ?
    ), updated_at = datetime('now')
    WHERE id = ?
  `).bind(postId, postId).run();

  return c.json({ success: true });
});

app.post('/api/posts/:postId/unlike', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  
  const postId = c.req.param('postId');

  // Remove like
  const { success } = await c.env.DB.prepare(`
    DELETE FROM post_likes WHERE post_id = ? AND user_id = ?
  `).bind(postId, user.id).run();

  if (!success) {
    return c.json({ error: "Failed to unlike post" }, 500);
  }

  // Update likes count
  await c.env.DB.prepare(`
    UPDATE posts 
    SET likes_count = (
      SELECT COUNT(*) FROM post_likes WHERE post_id = ?
    ), updated_at = datetime('now')
    WHERE id = ?
  `).bind(postId, postId).run();

  return c.json({ success: true });
});

// Post comments API
app.post('/api/posts/:postId/comment', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  
  const postId = c.req.param('postId');
  const body = await c.req.json();

  if (!body.content || !body.content.trim()) {
    return c.json({ error: "Comment content is required" }, 400);
  }

  // Check if user is suspended
  const suspension = await c.env.DB.prepare(`
    SELECT id FROM user_moderation 
    WHERE user_id = ? AND is_active = 1 
    AND (expires_at IS NULL OR expires_at > datetime('now'))
  `).bind(user.id).first();

  if (suspension) {
    return c.json({ error: "Account suspended. Cannot post comments." }, 403);
  }

  // Moderate content
  const moderationResult = moderateContent(body.content.trim(), 'comment');
  
  if (moderationResult.isBlocked) {
    return c.json({ 
      error: "Comment blocked by automatic moderation",
      reason: moderationResult.reason 
    }, 400);
  }

  // Add comment
  const { success, meta } = await c.env.DB.prepare(`
    INSERT INTO post_comments (post_id, user_id, content, is_flagged) 
    VALUES (?, ?, ?, ?)
  `).bind(postId, user.id, body.content.trim(), moderationResult.flags.length > 0 ? 1 : 0).run();

  if (!success) {
    return c.json({ error: "Failed to add comment" }, 500);
  }

  // Create auto-flags if content was flagged
  if (moderationResult.flags.length > 0) {
    for (const flag of moderationResult.flags) {
      await c.env.DB.prepare(`
        INSERT INTO content_flags (content_type, content_id, flag_type, flag_reason, confidence_score)
        VALUES (?, ?, ?, ?, ?)
      `).bind('comment', meta.last_row_id, `auto_${flag}`, moderationResult.reason || `Auto-flagged for ${flag}`, moderationResult.confidenceScore).run();
    }
  }

  // Update comments count
  await c.env.DB.prepare(`
    UPDATE posts 
    SET comments_count = (
      SELECT COUNT(*) FROM post_comments WHERE post_id = ?
    ), updated_at = datetime('now')
    WHERE id = ?
  `).bind(postId, postId).run();

  return c.json({ success: true });
});

// Get post comments
app.get('/api/posts/:postId/comments', async (c) => {
  const postId = c.req.param('postId');
  
  const { results } = await c.env.DB.prepare(`
    SELECT pc.*, up.username, up.profile_image_url
    FROM post_comments pc
    LEFT JOIN user_profiles up ON pc.user_id = up.user_id
    WHERE pc.post_id = ? AND pc.is_hidden = 0
    ORDER BY pc.created_at ASC
    LIMIT 100
  `).bind(postId).all();

  return c.json(results);
});

// Popular hashtags API
app.get('/api/hashtags/popular', async (c) => {
  const { results } = await c.env.DB.prepare(`
    SELECT tag, usage_count
    FROM hashtags
    ORDER BY usage_count DESC
    LIMIT 20
  `).all();

  return c.json(results);
});

// Check if user liked a post
app.get('/api/posts/:postId/liked', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  
  const postId = c.req.param('postId');

  const like = await c.env.DB.prepare(`
    SELECT id FROM post_likes WHERE post_id = ? AND user_id = ?
  `).bind(postId, user.id).first();

  return c.json({ liked: !!like });
});

// Event RSVP API
app.post('/api/events/:eventId/rsvp', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  // Ensure user has a profile first
  let profile = await c.env.DB.prepare(`
    SELECT is_verified FROM user_profiles WHERE user_id = ?
  `).bind(user.id).first();

  if (!profile) {
    // Create a basic profile if it doesn't exist
    await c.env.DB.prepare(`
      INSERT INTO user_profiles (user_id, username, real_name, is_verified)
      VALUES (?, ?, ?, ?)
    `).bind(
      user.id,
      user.google_user_data?.name || user.email.split('@')[0],
      user.google_user_data?.name || null,
      0
    ).run();
    
    profile = { is_verified: 0 };
  }

  // For MVP, allow any user to RSVP (remove verification requirement)
  // if (!profile || !profile.is_verified) {
  //   return c.json({ error: "Only verified users can RSVP to events" }, 403);
  // }

  const eventId = c.req.param('eventId');
  const body = await c.req.json();
  const status = body.status || 'attending';

  // Check if event exists and get details
  const event = await c.env.DB.prepare(`
    SELECT id, max_attendees, current_attendees, user_id, date_time
    FROM events WHERE id = ?
  `).bind(eventId).first();

  if (!event) {
    return c.json({ error: "Event not found" }, 404);
  }

  // Check if event is in the past
  if (new Date(event.date_time as string) < new Date()) {
    return c.json({ error: "Cannot RSVP to past events" }, 400);
  }

  // Check if event is full (only for new RSVPs, not for changing status)
  const existingRsvp = await c.env.DB.prepare(`
    SELECT status FROM event_attendees WHERE event_id = ? AND user_id = ?
  `).bind(eventId, user.id).first();

  if (!existingRsvp && status === 'attending' && event.max_attendees && (event.current_attendees as number) >= (event.max_attendees as number)) {
    return c.json({ error: "Event is full" }, 400);
  }

  // Insert or update RSVP
  if (existingRsvp) {
    const { success } = await c.env.DB.prepare(`
      UPDATE event_attendees 
      SET status = ?, updated_at = datetime('now')
      WHERE event_id = ? AND user_id = ?
    `).bind(status, eventId, user.id).run();

    if (!success) {
      return c.json({ error: "Failed to update RSVP" }, 500);
    }
  } else {
    const { success } = await c.env.DB.prepare(`
      INSERT INTO event_attendees (event_id, user_id, status) 
      VALUES (?, ?, ?)
    `).bind(eventId, user.id, status).run();

    if (!success) {
      return c.json({ error: "Failed to create RSVP" }, 500);
    }
  }

  // Update event's current_attendees count
  await c.env.DB.prepare(`
    UPDATE events 
    SET current_attendees = (
      SELECT COUNT(*) FROM event_attendees 
      WHERE event_id = ? AND status = 'attending'
    ), updated_at = datetime('now')
    WHERE id = ?
  `).bind(eventId, eventId).run();

  // Add reputation points for attending an event (only for new attendees)
  if (!existingRsvp && status === 'attending') {
    await c.env.DB.prepare(`
      INSERT INTO reputation_events (user_id, event_type, points, reference_id, reference_type)
      VALUES (?, 'event_attended', 5, ?, 'event')
    `).bind(user.id, eventId).run();

    // Update user's reputation score
    await c.env.DB.prepare(`
      UPDATE user_profiles 
      SET reputation_score = (
        SELECT COALESCE(SUM(points), 0) 
        FROM reputation_events 
        WHERE user_id = ?
      ), updated_at = datetime('now')
      WHERE user_id = ?
    `).bind(user.id, user.id).run();
  }

  return c.json({ success: true });
});

// Get user's RSVP status for an event
app.get('/api/events/:eventId/rsvp', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const eventId = c.req.param('eventId');

  const rsvp = await c.env.DB.prepare(`
    SELECT status FROM event_attendees WHERE event_id = ? AND user_id = ?
  `).bind(eventId, user.id).first();

  return c.json({ 
    status: rsvp?.status || null,
    hasRsvped: !!rsvp 
  });
});

// Get event attendees (for organizers)
app.get('/api/events/:eventId/attendees', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const eventId = c.req.param('eventId');

  // Check if user is the event organizer
  const event = await c.env.DB.prepare(`
    SELECT user_id FROM events WHERE id = ?
  `).bind(eventId).first();

  if (!event || event.user_id !== user.id) {
    return c.json({ error: "Only event organizers can view attendees" }, 403);
  }

  const { results } = await c.env.DB.prepare(`
    SELECT ea.status, ea.created_at, up.username, up.profile_image_url, up.user_id
    FROM event_attendees ea
    LEFT JOIN user_profiles up ON ea.user_id = up.user_id
    WHERE ea.event_id = ?
    ORDER BY ea.created_at ASC
  `).bind(eventId).all();

  return c.json(results);
});

// Send message to event attendees (placeholder for future implementation)
app.post('/api/events/:eventId/message', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const eventId = c.req.param('eventId');

  // Check if user is the event organizer
  const event = await c.env.DB.prepare(`
    SELECT user_id FROM events WHERE id = ?
  `).bind(eventId).first();

  if (!event || event.user_id !== user.id) {
    return c.json({ error: "Only event organizers can message attendees" }, 403);
  }

  // This would implement in-app messaging functionality
  // For now, return a placeholder response
  return c.json({ 
    error: "Event messaging not yet implemented",
    message: "This feature requires a messaging system implementation"
  }, 501);
});

// Reputation leaderboard API
app.get('/api/reputation/leaderboard', async (c) => {
  const timeframe = c.req.query('timeframe') || 'all';
  
  let dateFilter = '';
  if (timeframe === 'week') {
    dateFilter = "AND re.created_at >= datetime('now', '-7 days')";
  } else if (timeframe === 'month') {
    dateFilter = "AND re.created_at >= datetime('now', '-30 days')";
  }

  const { results } = await c.env.DB.prepare(`
    SELECT 
      up.user_id,
      up.username,
      up.profile_image_url,
      COALESCE(SUM(re.points), 0) as reputation_score,
      ROW_NUMBER() OVER (ORDER BY COALESCE(SUM(re.points), 0) DESC) as rank
    FROM user_profiles up
    LEFT JOIN reputation_events re ON up.user_id = re.user_id ${dateFilter}
    GROUP BY up.user_id, up.username, up.profile_image_url
    HAVING reputation_score > 0
    ORDER BY reputation_score DESC
    LIMIT 50
  `).all();

  return c.json(results);
});

// Recent reputation activity
app.get('/api/reputation/recent-activity', async (c) => {
  const { results } = await c.env.DB.prepare(`
    SELECT 
      re.id,
      re.user_id,
      re.event_type,
      re.points,
      re.reference_id,
      re.reference_type,
      re.created_at,
      up.username
    FROM reputation_events re
    LEFT JOIN user_profiles up ON re.user_id = up.user_id
    ORDER BY re.created_at DESC
    LIMIT 50
  `).all();

  return c.json(results);
});

// Marketplace transaction completion (adds reputation)
app.post('/api/marketplace/:listingId/complete-transaction', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const listingId = c.req.param('listingId');
  const body = await c.req.json();
  const { buyer_id, seller_id } = body;

  // Verify the listing exists and isn't already sold
  const listing = await c.env.DB.prepare(`
    SELECT user_id, is_sold FROM marketplace_listings WHERE id = ?
  `).bind(listingId).first();

  if (!listing) {
    return c.json({ error: "Listing not found" }, 404);
  }

  if (listing.is_sold) {
    return c.json({ error: "Listing already sold" }, 400);
  }

  // Mark listing as sold
  await c.env.DB.prepare(`
    UPDATE marketplace_listings 
    SET is_sold = 1, updated_at = datetime('now')
    WHERE id = ?
  `).bind(listingId).run();

  // Add reputation for seller
  await c.env.DB.prepare(`
    INSERT INTO reputation_events (user_id, event_type, points, reference_id, reference_type)
    VALUES (?, 'marketplace_sale', 15, ?, 'marketplace_listing')
  `).bind(seller_id, listingId).run();

  // Add reputation for buyer
  await c.env.DB.prepare(`
    INSERT INTO reputation_events (user_id, event_type, points, reference_id, reference_type)
    VALUES (?, 'marketplace_purchase', 3, ?, 'marketplace_listing')
  `).bind(buyer_id, listingId).run();

  // Update both users' reputation scores
  await c.env.DB.prepare(`
    UPDATE user_profiles 
    SET reputation_score = (
      SELECT COALESCE(SUM(points), 0) 
      FROM reputation_events 
      WHERE user_id = ?
    ), updated_at = datetime('now')
    WHERE user_id = ?
  `).bind(seller_id, seller_id).run();

  await c.env.DB.prepare(`
    UPDATE user_profiles 
    SET reputation_score = (
      SELECT COALESCE(SUM(points), 0) 
      FROM reputation_events 
      WHERE user_id = ?
    ), updated_at = datetime('now')
    WHERE user_id = ?
  `).bind(buyer_id, buyer_id).run();

  return c.json({ success: true });
});

// Get user's reputation breakdown
app.get('/api/reputation/breakdown/:userId', async (c) => {
  const userId = c.req.param('userId');
  
  const { results } = await c.env.DB.prepare(`
    SELECT 
      event_type,
      SUM(points) as total_points
    FROM reputation_events
    WHERE user_id = ?
    GROUP BY event_type
  `).bind(userId).all();

  const breakdown: any = {};
  results.forEach((row: any) => {
    breakdown[row.event_type] = row.total_points;
  });

  return c.json(breakdown);
});

// Messaging API endpoints

// Get conversations for a user
app.get('/api/conversations', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const { results } = await c.env.DB.prepare(`
    SELECT 
      c.*,
      m.content as last_message_content,
      m.created_at as last_message_time,
      CASE 
        WHEN c.participant_1_id = ? THEN up2.username
        ELSE up1.username
      END as other_user_name,
      CASE 
        WHEN c.participant_1_id = ? THEN up2.profile_image_url
        ELSE up1.profile_image_url
      END as other_user_image,
      CASE 
        WHEN c.participant_1_id = ? THEN c.participant_2_id
        ELSE c.participant_1_id
      END as other_user_id,
      CASE 
        WHEN c.participant_1_id = ? THEN c.participant_1_unread_count
        ELSE c.participant_2_unread_count
      END as unread_count
    FROM conversations c
    LEFT JOIN messages m ON c.last_message_id = m.id
    LEFT JOIN user_profiles up1 ON c.participant_1_id = up1.user_id
    LEFT JOIN user_profiles up2 ON c.participant_2_id = up2.user_id
    WHERE c.participant_1_id = ? OR c.participant_2_id = ?
    ORDER BY c.last_message_at DESC NULLS LAST
  `).bind(user.id, user.id, user.id, user.id, user.id, user.id).all();

  return c.json(results);
});

// Get or create conversation between two users
app.post('/api/conversations', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const body = await c.req.json();
  const { other_user_id } = body;

  if (!other_user_id || other_user_id === user.id) {
    return c.json({ error: "Invalid user ID" }, 400);
  }

  // Check if conversation already exists
  const existing = await c.env.DB.prepare(`
    SELECT id FROM conversations 
    WHERE (participant_1_id = ? AND participant_2_id = ?) 
       OR (participant_1_id = ? AND participant_2_id = ?)
  `).bind(user.id, other_user_id, other_user_id, user.id).first();

  if (existing) {
    return c.json({ conversation_id: existing.id });
  }

  // Create new conversation
  const { success, meta } = await c.env.DB.prepare(`
    INSERT INTO conversations (participant_1_id, participant_2_id)
    VALUES (?, ?)
  `).bind(user.id, other_user_id).run();

  if (!success) {
    return c.json({ error: "Failed to create conversation" }, 500);
  }

  return c.json({ conversation_id: meta.last_row_id });
});

// Get messages in a conversation
app.get('/api/conversations/:conversationId/messages', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const conversationId = c.req.param('conversationId');

  // Verify user is part of this conversation
  const conversation = await c.env.DB.prepare(`
    SELECT id FROM conversations 
    WHERE id = ? AND (participant_1_id = ? OR participant_2_id = ?)
  `).bind(conversationId, user.id, user.id).first();

  if (!conversation) {
    return c.json({ error: "Conversation not found" }, 404);
  }

  const { results } = await c.env.DB.prepare(`
    SELECT 
      m.*,
      up.username,
      up.profile_image_url
    FROM messages m
    LEFT JOIN user_profiles up ON m.sender_id = up.user_id
    WHERE m.conversation_id = ? AND m.is_deleted = 0
    ORDER BY m.created_at ASC
    LIMIT 100
  `).bind(conversationId).all();

  return c.json(results);
});

// Send a message
app.post('/api/conversations/:conversationId/messages', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const conversationId = c.req.param('conversationId');
  const body = await c.req.json();
  const { content } = body;

  if (!content?.trim()) {
    return c.json({ error: "Message content is required" }, 400);
  }

  // Verify user is part of this conversation
  const conversation = await c.env.DB.prepare(`
    SELECT participant_1_id, participant_2_id FROM conversations 
    WHERE id = ? AND (participant_1_id = ? OR participant_2_id = ?)
  `).bind(conversationId, user.id, user.id).first();

  if (!conversation) {
    return c.json({ error: "Conversation not found" }, 404);
  }

  // Check if user is suspended
  const suspension = await c.env.DB.prepare(`
    SELECT id FROM user_moderation 
    WHERE user_id = ? AND is_active = 1 
    AND (expires_at IS NULL OR expires_at > datetime('now'))
  `).bind(user.id).first();

  if (suspension) {
    return c.json({ error: "Account suspended. Cannot send messages." }, 403);
  }

  // Insert message
  const { success, meta } = await c.env.DB.prepare(`
    INSERT INTO messages (conversation_id, sender_id, content)
    VALUES (?, ?, ?)
  `).bind(conversationId, user.id, content.trim()).run();

  if (!success) {
    return c.json({ error: "Failed to send message" }, 500);
  }

  const messageId = meta.last_row_id;

  // Update conversation with last message info and increment unread count
  const unreadField = conversation.participant_1_id === user.id 
    ? 'participant_2_unread_count' 
    : 'participant_1_unread_count';

  await c.env.DB.prepare(`
    UPDATE conversations 
    SET last_message_id = ?, 
        last_message_at = datetime('now'),
        ${unreadField} = ${unreadField} + 1,
        updated_at = datetime('now')
    WHERE id = ?
  `).bind(messageId, conversationId).run();

  return c.json({ success: true, message_id: messageId });
});

// Mark messages as read
app.post('/api/conversations/:conversationId/mark-read', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const conversationId = c.req.param('conversationId');

  // Verify user is part of this conversation
  const conversation = await c.env.DB.prepare(`
    SELECT participant_1_id, participant_2_id FROM conversations 
    WHERE id = ? AND (participant_1_id = ? OR participant_2_id = ?)
  `).bind(conversationId, user.id, user.id).first();

  if (!conversation) {
    return c.json({ error: "Conversation not found" }, 404);
  }

  // Mark messages as read for this user
  await c.env.DB.prepare(`
    UPDATE messages 
    SET is_read = 1, updated_at = datetime('now')
    WHERE conversation_id = ? AND sender_id != ? AND is_read = 0
  `).bind(conversationId, user.id).run();

  // Reset unread count for this user
  const unreadField = conversation.participant_1_id === user.id 
    ? 'participant_1_unread_count' 
    : 'participant_2_unread_count';

  await c.env.DB.prepare(`
    UPDATE conversations 
    SET ${unreadField} = 0, updated_at = datetime('now')
    WHERE id = ?
  `).bind(conversationId).run();

  return c.json({ success: true });
});

// Get unread message count for user
app.get('/api/messages/unread-count', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const result = await c.env.DB.prepare(`
    SELECT 
      SUM(CASE WHEN participant_1_id = ? THEN participant_1_unread_count ELSE participant_2_unread_count END) as total_unread
    FROM conversations 
    WHERE participant_1_id = ? OR participant_2_id = ?
  `).bind(user.id, user.id, user.id).first();

  return c.json({ unread_count: result?.total_unread || 0 });
});

// Moderation API endpoints

// Report content
app.post('/api/moderation/report', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  
  const body = await c.req.json();
  const { content_type, content_id, report_reason, report_details } = body;

  // Check if user already reported this content
  const existingReport = await c.env.DB.prepare(`
    SELECT id FROM content_reports 
    WHERE reporter_user_id = ? AND content_type = ? AND content_id = ?
  `).bind(user.id, content_type, content_id).first();

  if (existingReport) {
    return c.json({ error: "You have already reported this content" }, 400);
  }

  // Check if content exists
  let contentExists = false;
  if (content_type === 'post') {
    const post = await c.env.DB.prepare(`SELECT id FROM posts WHERE id = ?`).bind(content_id).first();
    contentExists = !!post;
  } else if (content_type === 'comment') {
    const comment = await c.env.DB.prepare(`SELECT id FROM post_comments WHERE id = ?`).bind(content_id).first();
    contentExists = !!comment;
  } else if (content_type === 'listing') {
    const listing = await c.env.DB.prepare(`SELECT id FROM marketplace_listings WHERE id = ?`).bind(content_id).first();
    contentExists = !!listing;
  }

  if (!contentExists) {
    return c.json({ error: "Content not found" }, 404);
  }

  // Create report
  const { success } = await c.env.DB.prepare(`
    INSERT INTO content_reports (reporter_user_id, content_type, content_id, report_reason, report_details)
    VALUES (?, ?, ?, ?, ?)
  `).bind(user.id, content_type, content_id, report_reason, report_details).run();

  if (!success) {
    return c.json({ error: "Failed to submit report" }, 500);
  }

  // Auto-flag content if it gets multiple reports
  const reportCount = await c.env.DB.prepare(`
    SELECT COUNT(*) as count FROM content_reports 
    WHERE content_type = ? AND content_id = ? AND status != 'dismissed'
  `).bind(content_type, content_id).first();

  if (reportCount && (reportCount.count as number) >= 3) {
    // Auto-flag after 3 reports
    await c.env.DB.prepare(`
      INSERT OR IGNORE INTO content_flags (content_type, content_id, flag_type, flag_reason, confidence_score)
      VALUES (?, ?, 'manual', 'Multiple user reports', 0.8)
    `).bind(content_type, content_id).run();

    // Mark content as flagged
    if (content_type === 'post') {
      await c.env.DB.prepare(`UPDATE posts SET is_flagged = 1 WHERE id = ?`).bind(content_id).run();
    } else if (content_type === 'comment') {
      await c.env.DB.prepare(`UPDATE post_comments SET is_flagged = 1 WHERE id = ?`).bind(content_id).run();
    } else if (content_type === 'listing') {
      await c.env.DB.prepare(`UPDATE marketplace_listings SET is_flagged = 1 WHERE id = ?`).bind(content_id).run();
    }
  }

  return c.json({ success: true });
});

// Get moderation queue (for moderators)
app.get('/api/moderation/queue', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  // Check if user is a moderator
  const profile = await c.env.DB.prepare(`
    SELECT is_moderator FROM user_profiles WHERE user_id = ?
  `).bind(user.id).first();

  if (!profile || !profile.is_moderator) {
    return c.json({ error: "Moderator access required" }, 403);
  }

  // Get flagged content
  const { results: flaggedContent } = await c.env.DB.prepare(`
    SELECT 
      cf.id as flag_id,
      cf.content_type,
      cf.content_id,
      cf.flag_type,
      cf.flag_reason,
      cf.confidence_score,
      cf.created_at as flagged_at,
      CASE 
        WHEN cf.content_type = 'post' THEN p.content
        WHEN cf.content_type = 'comment' THEN pc.content
        WHEN cf.content_type = 'listing' THEN ml.title || ': ' || ml.description
      END as content,
      CASE 
        WHEN cf.content_type = 'post' THEN p.user_id
        WHEN cf.content_type = 'comment' THEN pc.user_id
        WHEN cf.content_type = 'listing' THEN ml.user_id
      END as content_user_id,
      up.username as content_username
    FROM content_flags cf
    LEFT JOIN posts p ON cf.content_type = 'post' AND cf.content_id = p.id
    LEFT JOIN post_comments pc ON cf.content_type = 'comment' AND cf.content_id = pc.id
    LEFT JOIN marketplace_listings ml ON cf.content_type = 'listing' AND cf.content_id = ml.id
    LEFT JOIN user_profiles up ON (
      (cf.content_type = 'post' AND up.user_id = p.user_id) OR
      (cf.content_type = 'comment' AND up.user_id = pc.user_id) OR
      (cf.content_type = 'listing' AND up.user_id = ml.user_id)
    )
    WHERE cf.status = 'active'
    ORDER BY cf.confidence_score DESC, cf.created_at ASC
    LIMIT 50
  `).all();

  // Get pending reports
  const { results: pendingReports } = await c.env.DB.prepare(`
    SELECT 
      cr.id as report_id,
      cr.content_type,
      cr.content_id,
      cr.report_reason,
      cr.report_details,
      cr.created_at as reported_at,
      COUNT(*) OVER (PARTITION BY cr.content_type, cr.content_id) as report_count,
      rp.username as reporter_username,
      CASE 
        WHEN cr.content_type = 'post' THEN p.content
        WHEN cr.content_type = 'comment' THEN pc.content
        WHEN cr.content_type = 'listing' THEN ml.title || ': ' || ml.description
      END as content,
      CASE 
        WHEN cr.content_type = 'post' THEN p.user_id
        WHEN cr.content_type = 'comment' THEN pc.user_id
        WHEN cr.content_type = 'listing' THEN ml.user_id
      END as content_user_id,
      up.username as content_username
    FROM content_reports cr
    LEFT JOIN user_profiles rp ON cr.reporter_user_id = rp.user_id
    LEFT JOIN posts p ON cr.content_type = 'post' AND cr.content_id = p.id
    LEFT JOIN post_comments pc ON cr.content_type = 'comment' AND cr.content_id = pc.id
    LEFT JOIN marketplace_listings ml ON cr.content_type = 'listing' AND cr.content_id = ml.id
    LEFT JOIN user_profiles up ON (
      (cr.content_type = 'post' AND up.user_id = p.user_id) OR
      (cr.content_type = 'comment' AND up.user_id = pc.user_id) OR
      (cr.content_type = 'listing' AND up.user_id = ml.user_id)
    )
    WHERE cr.status = 'pending'
    ORDER BY cr.created_at ASC
    LIMIT 50
  `).all();

  return c.json({
    flaggedContent,
    pendingReports
  });
});

// Take moderation action
app.post('/api/moderation/action', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  // Check if user is a moderator
  const profile = await c.env.DB.prepare(`
    SELECT is_moderator FROM user_profiles WHERE user_id = ?
  `).bind(user.id).first();

  if (!profile || !profile.is_moderator) {
    return c.json({ error: "Moderator access required" }, 403);
  }

  const body = await c.req.json();
  const { content_type, content_id, action_type, reason, duration } = body;

  // Record moderation action
  await c.env.DB.prepare(`
    INSERT INTO moderation_actions (moderator_user_id, content_type, content_id, action_type, reason, duration)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(user.id, content_type, content_id, action_type, reason, duration).run();

  // Apply the action
  if (action_type === 'hide') {
    if (content_type === 'post') {
      await c.env.DB.prepare(`UPDATE posts SET is_hidden = 1, moderation_notes = ? WHERE id = ?`).bind(reason, content_id).run();
    } else if (content_type === 'comment') {
      await c.env.DB.prepare(`UPDATE post_comments SET is_hidden = 1, moderation_notes = ? WHERE id = ?`).bind(reason, content_id).run();
    } else if (content_type === 'listing') {
      await c.env.DB.prepare(`UPDATE marketplace_listings SET is_hidden = 1, moderation_notes = ? WHERE id = ?`).bind(reason, content_id).run();
    }
  } else if (action_type === 'delete') {
    if (content_type === 'post') {
      await c.env.DB.prepare(`DELETE FROM posts WHERE id = ?`).bind(content_id).run();
    } else if (content_type === 'comment') {
      await c.env.DB.prepare(`DELETE FROM post_comments WHERE id = ?`).bind(content_id).run();
    } else if (content_type === 'listing') {
      await c.env.DB.prepare(`DELETE FROM marketplace_listings WHERE id = ?`).bind(content_id).run();
    }
  } else if (action_type === 'warn_user' || action_type === 'suspend_user') {
    // Get content owner
    let contentUserId = null;
    if (content_type === 'post') {
      const post = await c.env.DB.prepare(`SELECT user_id FROM posts WHERE id = ?`).bind(content_id).first();
      contentUserId = post?.user_id;
    } else if (content_type === 'comment') {
      const comment = await c.env.DB.prepare(`SELECT user_id FROM post_comments WHERE id = ?`).bind(content_id).first();
      contentUserId = comment?.user_id;
    } else if (content_type === 'listing') {
      const listing = await c.env.DB.prepare(`SELECT user_id FROM marketplace_listings WHERE id = ?`).bind(content_id).first();
      contentUserId = listing?.user_id;
    }

    if (contentUserId) {
      const actionTypeForUser = action_type === 'warn_user' ? 'warning' : 'temporary_suspension';
      const expiresAt = duration ? new Date(Date.now() + duration * 60 * 60 * 1000).toISOString() : null;
      
      await c.env.DB.prepare(`
        INSERT INTO user_moderation (user_id, moderator_user_id, action_type, reason, expires_at)
        VALUES (?, ?, ?, ?, ?)
      `).bind(contentUserId, user.id, actionTypeForUser, reason, expiresAt).run();
    }
  }

  // Resolve related flags and reports
  await c.env.DB.prepare(`
    UPDATE content_flags 
    SET status = 'resolved', resolved_by = ?, resolved_at = datetime('now')
    WHERE content_type = ? AND content_id = ? AND status = 'active'
  `).bind(user.id, content_type, content_id).run();

  await c.env.DB.prepare(`
    UPDATE content_reports 
    SET status = 'actioned', reviewed_by = ?, reviewed_at = datetime('now')
    WHERE content_type = ? AND content_id = ? AND status = 'pending'
  `).bind(user.id, content_type, content_id).run();

  return c.json({ success: true });
});

// MVP Metrics API endpoints
app.get('/api/metrics/overview', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const days = parseInt(c.req.query('days') || '30');
  const dateFilter = `datetime('now', '-${days} days')`;

  // Total users
  const totalUsersResult = await c.env.DB.prepare(`
    SELECT COUNT(DISTINCT user_id) as count FROM user_profiles
  `).first();

  // Verified users
  const verifiedUsersResult = await c.env.DB.prepare(`
    SELECT COUNT(*) as count FROM user_profiles WHERE is_verified = 1
  `).first();

  // Total posts
  const totalPostsResult = await c.env.DB.prepare(`
    SELECT COUNT(*) as count FROM posts WHERE created_at >= ${dateFilter}
  `).first();

  // Marketplace metrics
  const marketplaceResults = await c.env.DB.prepare(`
    SELECT 
      COUNT(*) as total_listings,
      SUM(is_sold) as completed_transactions
    FROM marketplace_listings 
    WHERE created_at >= ${dateFilter}
  `).first();

  // Events metrics
  const eventsResults = await c.env.DB.prepare(`
    SELECT 
      COUNT(DISTINCT e.id) as total_events,
      COUNT(DISTINCT ea.id) as events_attended
    FROM events e
    LEFT JOIN event_attendees ea ON e.id = ea.event_id AND ea.status = 'attending'
    WHERE e.created_at >= ${dateFilter}
  `).first();

  // Average reputation score
  const avgRepResult = await c.env.DB.prepare(`
    SELECT AVG(COALESCE(reputation_score, 0)) as avg_score FROM user_profiles
  `).first();

  // Reputation growth
  const weeklyRepGrowth = await c.env.DB.prepare(`
    SELECT COALESCE(SUM(points), 0) as total 
    FROM reputation_events 
    WHERE created_at >= datetime('now', '-7 days')
  `).first();

  const monthlyRepGrowth = await c.env.DB.prepare(`
    SELECT COALESCE(SUM(points), 0) as total 
    FROM reputation_events 
    WHERE created_at >= datetime('now', '-30 days')
  `).first();

  // Daily stats for the period
  const { results: dailyStats } = await c.env.DB.prepare(`
    WITH RECURSIVE dates(date) AS (
      SELECT date('now', '-${Math.min(days, 30)} days')
      UNION ALL
      SELECT date(date, '+1 day')
      FROM dates
      WHERE date < date('now')
    )
    SELECT 
      d.date,
      COALESCE(u.new_users, 0) as new_users,
      COALESCE(p.new_posts, 0) as new_posts,
      COALESCE(l.new_listings, 0) as new_listings,
      COALESCE(e.new_events, 0) as new_events
    FROM dates d
    LEFT JOIN (
      SELECT date(created_at) as date, COUNT(*) as new_users
      FROM user_profiles
      GROUP BY date(created_at)
    ) u ON d.date = u.date
    LEFT JOIN (
      SELECT date(created_at) as date, COUNT(*) as new_posts
      FROM posts
      GROUP BY date(created_at)
    ) p ON d.date = p.date
    LEFT JOIN (
      SELECT date(created_at) as date, COUNT(*) as new_listings
      FROM marketplace_listings
      GROUP BY date(created_at)
    ) l ON d.date = l.date
    LEFT JOIN (
      SELECT date(created_at) as date, COUNT(*) as new_events
      FROM events
      GROUP BY date(created_at)
    ) e ON d.date = e.date
    ORDER BY d.date
  `).all();

  return c.json({
    totalUsers: totalUsersResult?.count || 0,
    verifiedUsers: verifiedUsersResult?.count || 0,
    totalPosts: totalPostsResult?.count || 0,
    totalListings: marketplaceResults?.total_listings || 0,
    completedTransactions: marketplaceResults?.completed_transactions || 0,
    totalEvents: eventsResults?.total_events || 0,
    eventsHosted: eventsResults?.total_events || 0,
    eventsAttended: eventsResults?.events_attended || 0,
    averageRepScore: avgRepResult?.avg_score || 0,
    repScoreGrowth: {
      thisWeek: weeklyRepGrowth?.total || 0,
      thisMonth: monthlyRepGrowth?.total || 0,
    },
    dailyStats: dailyStats || []
  });
});

app.get('/api/metrics/reputation-trend', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const days = parseInt(c.req.query('days') || '30');

  const { results } = await c.env.DB.prepare(`
    WITH RECURSIVE dates(date) AS (
      SELECT date('now', '-${Math.min(days, 90)} days')
      UNION ALL
      SELECT date(date, '+1 day')
      FROM dates
      WHERE date < date('now')
    )
    SELECT 
      d.date,
      COALESCE(AVG(up.reputation_score), 0) as average_score,
      COUNT(DISTINCT up.user_id) as new_users
    FROM dates d
    LEFT JOIN user_profiles up ON date(up.created_at) <= d.date
    GROUP BY d.date
    ORDER BY d.date
  `).all();

  return c.json(results);
});

// Get moderation stats
app.get('/api/moderation/stats', authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  // Check if user is a moderator
  const profile = await c.env.DB.prepare(`
    SELECT is_moderator FROM user_profiles WHERE user_id = ?
  `).bind(user.id).first();

  if (!profile || !profile.is_moderator) {
    return c.json({ error: "Moderator access required" }, 403);
  }

  // Get various stats
  const pendingReports = await c.env.DB.prepare(`
    SELECT COUNT(*) as count FROM content_reports WHERE status = 'pending'
  `).first();

  const activeFlags = await c.env.DB.prepare(`
    SELECT COUNT(*) as count FROM content_flags WHERE status = 'active'
  `).first();

  const suspendedUsers = await c.env.DB.prepare(`
    SELECT COUNT(DISTINCT user_id) as count FROM user_moderation 
    WHERE is_active = 1 AND (expires_at IS NULL OR expires_at > datetime('now'))
  `).first();

  const actionsToday = await c.env.DB.prepare(`
    SELECT COUNT(*) as count FROM moderation_actions 
    WHERE date(created_at) = date('now')
  `).first();

  return c.json({
    pendingReports: pendingReports?.count || 0,
    activeFlags: activeFlags?.count || 0,
    suspendedUsers: suspendedUsers?.count || 0,
    actionsToday: actionsToday?.count || 0
  });
});

export { app as default };
