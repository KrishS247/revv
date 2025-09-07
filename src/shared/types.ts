import z from "zod";

// User Profile
export const UserProfileSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  username: z.string().nullable(),
  bio: z.string().nullable(),
  profile_image_url: z.string().nullable(),
  location: z.string().nullable(),
  favorite_car_brands: z.string().nullable(),
  reputation_score: z.number().nullable(),
  cover_image_url: z.string().nullable(),
  real_name: z.string().nullable(),
  is_verified: z.number().nullable(),
  verification_status: z.string().nullable(),
  phone_number: z.string().nullable(),
  onboarding_completed: z.number().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type UserProfile = z.infer<typeof UserProfileSchema>;

// Post
export const PostSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  content: z.string(),
  image_urls: z.string().nullable(),
  car_tags: z.string().nullable(),
  likes_count: z.number(),
  comments_count: z.number(),
  username: z.string().nullable(),
  profile_image_url: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Post = z.infer<typeof PostSchema>;

// Marketplace Listing
export const MarketplaceListingSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  title: z.string(),
  description: z.string(),
  price: z.number(),
  currency: z.string(),
  category: z.string(),
  subcategory: z.string().nullable(),
  make: z.string().nullable(),
  model: z.string().nullable(),
  year: z.number().nullable(),
  mileage: z.number().nullable(),
  condition_rating: z.string().nullable(),
  condition_type: z.string().nullable(),
  hashtags: z.string().nullable(),
  images: z.string().nullable(),
  location: z.string().nullable(),
  is_verified: z.number(),
  is_sold: z.number(),
  views_count: z.number(),
  successful_transactions: z.number().nullable(),
  username: z.string().nullable(),
  profile_image_url: z.string().nullable(),
  reputation_score: z.number().nullable(),
  user_successful_transactions: z.number().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type MarketplaceListing = z.infer<typeof MarketplaceListingSchema>;

// Event
export const EventSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  title: z.string(),
  description: z.string(),
  event_type: z.string(),
  date_time: z.string(),
  location: z.string(),
  max_attendees: z.number().nullable(),
  current_attendees: z.number(),
  cover_image_url: z.string().nullable(),
  is_featured: z.number(),
  username: z.string().nullable(),
  profile_image_url: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Event = z.infer<typeof EventSchema>;

// Hashtag
export const HashtagSchema = z.object({
  id: z.number(),
  tag: z.string(),
  usage_count: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Hashtag = z.infer<typeof HashtagSchema>;

// Post Hashtag Junction
export const PostHashtagSchema = z.object({
  id: z.number(),
  post_id: z.number(),
  hashtag_id: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type PostHashtag = z.infer<typeof PostHashtagSchema>;

// Post Like
export const PostLikeSchema = z.object({
  id: z.number(),
  post_id: z.number(),
  user_id: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type PostLike = z.infer<typeof PostLikeSchema>;

// Post Comment
export const PostCommentSchema = z.object({
  id: z.number(),
  post_id: z.number(),
  user_id: z.string(),
  content: z.string(),
  username: z.string().nullable(),
  profile_image_url: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type PostComment = z.infer<typeof PostCommentSchema>;

// API Request Types
export const CreatePostSchema = z.object({
  content: z.string().min(1),
  image_urls: z.array(z.string().url()).optional(),
  car_tags: z.array(z.string()).optional(),
});

export type CreatePostRequest = z.infer<typeof CreatePostSchema>;

export const CreateCommentSchema = z.object({
  content: z.string().min(1),
});

export type CreateCommentRequest = z.infer<typeof CreateCommentSchema>;

export const CreateListingSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().max(2000).optional(),
  price: z.number().min(0.01),
  currency: z.string().default('USD'),
  category: z.enum(['car', 'parts', 'accessories', 'services']).default('parts'),
  subcategory: z.string().optional(),
  make: z.string().optional(),
  model: z.string().optional(),
  year: z.number().optional(),
  mileage: z.number().optional(),
  condition_rating: z.enum(['excellent', 'good', 'fair', 'poor']).default('good'),
  condition_type: z.enum(['new', 'used']).default('used'),
  hashtags: z.array(z.string()).optional(),
  images: z.array(z.string().url()).optional(),
  location: z.string().optional(),
});

export type CreateListingRequest = z.infer<typeof CreateListingSchema>;

export const CreateEventSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  event_type: z.enum(['car_show', 'track_day', 'meet_up', 'race', 'workshop']).default('meet_up'),
  date_time: z.string(),
  location: z.string().min(1),
  max_attendees: z.number().optional(),
  cover_image_url: z.string().url().optional(),
});

export type CreateEventRequest = z.infer<typeof CreateEventSchema>;

export const UpdateProfileSchema = z.object({
  username: z.string().optional(),
  bio: z.string().optional(),
  profile_image_url: z.string().url().optional(),
  location: z.string().optional(),
  favorite_car_brands: z.array(z.string()).optional(),
});

export type UpdateProfileRequest = z.infer<typeof UpdateProfileSchema>;

export const OnboardingSchema = z.object({
  real_name: z.string().min(1),
  username: z.string().min(3).max(20),
  phone_number: z.string().optional(),
});

export type OnboardingRequest = z.infer<typeof OnboardingSchema>;

// User Car
export const UserCarSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  make: z.string(),
  model: z.string(),
  year: z.number(),
  variant: z.string().nullable(),
  color: z.string().nullable(),
  mods: z.string().nullable(),
  images: z.string().nullable(),
  is_primary: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type UserCar = z.infer<typeof UserCarSchema>;

// Reputation Event
export const ReputationEventSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  event_type: z.string(),
  points: z.number(),
  reference_id: z.number().nullable(),
  reference_type: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type ReputationEvent = z.infer<typeof ReputationEventSchema>;

// API Request Types for Garage
export const CreateCarSchema = z.object({
  make: z.string().min(1),
  model: z.string().min(1),
  year: z.number().min(1900).max(2030),
  variant: z.string().optional(),
  color: z.string().optional(),
  mods: z.array(z.string()).optional(),
  images: z.array(z.string().url()).optional(),
  is_primary: z.boolean().optional(),
});

export type CreateCarRequest = z.infer<typeof CreateCarSchema>;

// Event Attendee
export const EventAttendeeSchema = z.object({
  id: z.number(),
  event_id: z.number(),
  user_id: z.string(),
  status: z.enum(['attending', 'maybe', 'not_going']),
  username: z.string().nullable(),
  profile_image_url: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type EventAttendee = z.infer<typeof EventAttendeeSchema>;

// RSVP Request
export const RsvpEventSchema = z.object({
  status: z.enum(['attending', 'maybe', 'not_going']),
});

export type RsvpEventRequest = z.infer<typeof RsvpEventSchema>;

// Verification types
export const VerificationSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  verification_type: z.enum(['id_document', 'facial_scan']),
  status: z.enum(['pending', 'in_progress', 'verified', 'failed']),
  provider: z.string().nullable(),
  provider_session_id: z.string().nullable(),
  verification_data: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Verification = z.infer<typeof VerificationSchema>;

// Messaging types
export const ConversationSchema = z.object({
  id: z.number(),
  participant_1_id: z.string(),
  participant_2_id: z.string(),
  last_message_id: z.number().nullable(),
  last_message_at: z.string().nullable(),
  participant_1_unread_count: z.number(),
  participant_2_unread_count: z.number(),
  other_user_name: z.string().nullable(),
  other_user_image: z.string().nullable(),
  other_user_id: z.string(),
  unread_count: z.number(),
  last_message_content: z.string().nullable(),
  last_message_time: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Conversation = z.infer<typeof ConversationSchema>;

export const MessageSchema = z.object({
  id: z.number(),
  conversation_id: z.number(),
  sender_id: z.string(),
  content: z.string(),
  message_type: z.string(),
  is_read: z.number(),
  is_deleted: z.number(),
  username: z.string().nullable(),
  profile_image_url: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Message = z.infer<typeof MessageSchema>;

export const SendMessageSchema = z.object({
  content: z.string().min(1).max(1000),
});

export type SendMessageRequest = z.infer<typeof SendMessageSchema>;

export const CreateConversationSchema = z.object({
  other_user_id: z.string(),
});

export type CreateConversationRequest = z.infer<typeof CreateConversationSchema>;
