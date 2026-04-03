import { z } from "zod";

// Profile validation schemas
export const updateProfileSchema = z.object({
  username: z.string().min(3).max(30).optional(),
  display_name: z.string().min(1).max(100).optional(),
  avatar_url: z.string().url().optional(),
  bio: z.string().max(500).optional(),
});

// Activity validation schemas
export const createActivitySchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(1000).optional(),
  activity_date: z.string().datetime("Invalid date format"),
  location: z.string().min(1, "Location is required").max(200),
  max_participants: z.number().int().min(1).max(1000).optional(),
  image_url: z.string().url().optional(),
  merchant_id: z.string().uuid().optional(),
  price_cents: z.number().int().min(0).max(1000000).optional(),
  currency: z.string().length(3).optional(),
  postcode: z.string().max(10).optional(),
  city: z.string().max(100).optional(),
  state: z.enum(['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT']).optional(),
  activity_type: z.enum(['park', 'beach', 'indoor', 'cafe', 'trail', 'dog_park', 'event', 'other']).default('park'),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  // Participation requirement fields (legacy column names)
  allowed_pet_sizes: z.array(z.enum(['small', 'medium', 'large', 'extra_large'])).optional(),
  required_vaccination_status: z.enum(['up_to_date', 'partial', 'none', 'not_required']).optional(),
  pet_type_restrictions: z.array(z.string()).optional(),
  social_requirements: z.object({
    friendly_with_dogs: z.boolean().optional(),
    friendly_with_cats: z.boolean().optional(),
    friendly_with_children: z.boolean().optional(),
  }).optional(),
});

export const updateActivitySchema = createActivitySchema.partial();

// Registration validation schemas
export const createRegistrationSchema = z.object({
  owner_name: z.string().min(1, "Registrant name is required").max(100),
  phone: z.string().max(20).optional(),
  emergency_contact: z.string().max(200).optional(),
  special_notes: z.string().max(500).optional(),
  order_id: z.string().uuid().optional(),
});

// Comment validation schemas
export const createCommentSchema = z.object({
  content: z.string().min(1, "Content is required").max(1000),
  parent_comment_id: z.string().uuid().optional(),
});

export const updateCommentSchema = z.object({
  content: z.string().min(1, "Content is required").max(1000),
});

// Auth validation schemas
export const signUpSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  display_name: z.string().min(1, "Display name is required").max(100),
});

export const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// Group validation schemas
export const createGroupSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(1000).optional(),
  group_type: z.enum(['general', 'breed_specific', 'activity_based', 'location_based', 'training', 'rescue', 'other']).default('general'),
  is_public: z.boolean().default(true),
  max_members: z.number().int().min(1).max(10000).optional(),
  location: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  state: z.enum(['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT']).optional(),
  postcode: z.string().max(10).optional(),
  // Participation requirement fields (legacy column names)
  allowed_pet_sizes: z.array(z.enum(['small', 'medium', 'large', 'extra_large'])).optional(),
  required_vaccination_status: z.enum(['up_to_date', 'partial', 'none', 'not_required']).optional(),
  pet_type_restrictions: z.array(z.string()).optional(),
  social_requirements: z.object({
    friendly_with_dogs: z.boolean().optional(),
    friendly_with_cats: z.boolean().optional(),
    friendly_with_children: z.boolean().optional(),
  }).optional(),
});

export const updateGroupSchema = createGroupSchema.partial();

// Activity filter schemas
export const activityFilterSchema = z.object({
  location: z.string().optional(),
  date_from: z.string().datetime().optional(),
  date_to: z.string().datetime().optional(),
  creator_id: z.string().uuid().optional(),
  merchant_id: z.string().uuid().optional(),
  review_status: z.enum(['live', 'under_review', 'rejected', 'suspended']).optional(),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});
