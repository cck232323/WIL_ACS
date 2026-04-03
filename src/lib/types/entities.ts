// 核心实体类型定义
export interface Profile {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: string;
  title: string;
  description: string | null;
  activity_date: string;
  location: string;
  max_participants: number | null;
  creator_id: string;
  merchant_id: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
  review_status: 'live' | 'under_review' | 'rejected' | 'suspended';
  review_notes: string | null;
  reviewed_at: string | null;
  review_flag_count: number;
  price_cents: number;
  currency: string;
  // Australian geo-location fields
  postcode: string | null;
  city: string | null;
  state: string | null;
  activity_type: string;
  latitude: number | null;
  longitude: number | null;
  // Participation requirement fields (legacy column names)
  allowed_pet_sizes: string[] | null;
  required_vaccination_status: string | null;
  pet_type_restrictions: string[] | null;
  social_requirements: {
    friendly_with_dogs?: boolean;
    friendly_with_cats?: boolean;
    friendly_with_children?: boolean;
  } | null;
  profiles?: Pick<Profile, 'display_name' | 'username'>;
}

export interface Registration {
  id: string;
  user_id: string;
  activity_id: string;
  order_id: string | null;
  owner_name: string;
  phone: string | null;
  emergency_contact: string | null;
  special_notes: string | null;
  created_at: string;
  profiles?: Pick<Profile, 'display_name' | 'username'>;
  activities?: Pick<Activity, 'title' | 'activity_date' | 'location'>;
}

// Registration data for activity creators (includes emergency contacts for safety)
export interface RegistrationSummary {
  id: string;
  user_id: string;
  activity_id: string;
  owner_name: string;
  emergency_contact: string | null;
  special_notes: string | null;
  created_at: string;
  display_name: string | null;
  username: string | null;
}

export interface Comment {
  id: string;
  activity_id: string;
  user_id: string;
  content: string;
  parent_comment_id: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, 'display_name' | 'username' | 'avatar_url'>;
  replies?: Comment[];
}

// DTO 类型
export interface CreateActivityDTO {
  title: string;
  description?: string;
  activity_date: string;
  location: string;
  max_participants?: number;
  image_url?: string;
  merchant_id?: string;
  price_cents?: number;
  currency?: string;
  postcode?: string;
  city?: string;
  state?: string;
  activity_type?: string;
  latitude?: number;
  longitude?: number;
  // Participation requirement fields (legacy column names)
  allowed_pet_sizes?: string[];
  required_vaccination_status?: string;
  pet_type_restrictions?: string[];
  social_requirements?: {
    friendly_with_dogs?: boolean;
    friendly_with_cats?: boolean;
    friendly_with_children?: boolean;
  };
}

export interface UpdateActivityDTO {
  title?: string;
  description?: string;
  activity_date?: string;
  location?: string;
  max_participants?: number;
  image_url?: string;
  merchant_id?: string;
  price_cents?: number;
  currency?: string;
  postcode?: string;
  city?: string;
  state?: string;
  activity_type?: string;
  latitude?: number;
  longitude?: number;
  // Participation requirement fields (legacy column names)
  allowed_pet_sizes?: string[];
  required_vaccination_status?: string;
  pet_type_restrictions?: string[];
  social_requirements?: {
    friendly_with_dogs?: boolean;
    friendly_with_cats?: boolean;
    friendly_with_children?: boolean;
  };
}

export interface CreateRegistrationDTO {
  owner_name: string;
  phone?: string;
  emergency_contact?: string;
  special_notes?: string;
  order_id?: string | null;
}

export interface CreateCommentDTO {
  content: string;
  parent_comment_id?: string;
}

export interface UpdateProfileDTO {
  username?: string;
  display_name?: string;
  avatar_url?: string;
  bio?: string;
}

// Cause profile types
export interface CauseProfile {
  id: string;
  owner_id: string;
  name: string;
  breed: string | null;
  age_years: number | null;
  age_months: number | null;
  gender: 'male' | 'female' | 'unknown' | null;
  weight_kg: number | null;
  size_category: 'small' | 'medium' | 'large' | 'extra_large' | null;
  personality_traits: string[] | null;
  medical_notes: string | null;
  vaccination_status: 'up_to_date' | 'partial' | 'unknown' | 'overdue' | null;
  is_friendly_with_dogs: boolean | null;
  is_friendly_with_cats: boolean | null;
  is_friendly_with_children: boolean | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, 'display_name' | 'username'>;
}

export interface CreateCauseProfileDTO {
  name: string;
  breed?: string;
  age_years?: number;
  age_months?: number;
  gender?: 'male' | 'female' | 'unknown';
  weight_kg?: number;
  size_category?: 'small' | 'medium' | 'large' | 'extra_large';
  personality_traits?: string[];
  medical_notes?: string;
  vaccination_status?: 'up_to_date' | 'partial' | 'unknown' | 'overdue';
  is_friendly_with_dogs?: boolean;
  is_friendly_with_cats?: boolean;
  is_friendly_with_children?: boolean;
  avatar_url?: string;
}

export interface UpdateCauseProfileDTO {
  name?: string;
  breed?: string;
  age_years?: number;
  age_months?: number;
  gender?: 'male' | 'female' | 'unknown';
  weight_kg?: number;
  size_category?: 'small' | 'medium' | 'large' | 'extra_large';
  personality_traits?: string[];
  medical_notes?: string;
  vaccination_status?: 'up_to_date' | 'partial' | 'unknown' | 'overdue';
  is_friendly_with_dogs?: boolean;
  is_friendly_with_cats?: boolean;
  is_friendly_with_children?: boolean;
  avatar_url?: string;
}

// 商家相关类型
export interface Merchant {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  verification_status: 'unverified' | 'verified' | 'rejected';
  status: 'active' | 'pending' | 'suspended';
  contact_email: string | null;
  contact_phone: string | null;
  address: string | null;
  website_url: string | null;
  logo_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface MerchantMember {
  id: string;
  merchant_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'staff';
  status: 'active' | 'invited' | 'suspended';
  created_at: string;
}

export interface CreateMerchantDTO {
  name: string;
  description?: string;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  website_url?: string;
  logo_url?: string;
}

export interface UpdateMerchantDTO {
  name?: string;
  description?: string;
  verification_status?: 'unverified' | 'verified' | 'rejected';
  status?: 'active' | 'pending' | 'suspended';
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  website_url?: string;
  logo_url?: string;
}

// 订单与退款
export interface Order {
  id: string;
  user_id: string;
  activity_id: string;
  merchant_id: string | null;
  amount_cents: number;
  currency: string;
  status: 'pending' | 'paid' | 'refunded' | 'cancelled';
  payment_provider: string | null;
  payment_reference: string | null;
  paid_at: string | null;
  refunded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Refund {
  id: string;
  order_id: string;
  amount_cents: number;
  reason: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'processed';
  created_at: string;
  processed_at: string | null;
}

export interface MerchantDashboardMetrics {
  activities_total: number;
  upcoming_activities: number;
  registrations_total: number;
  paid_orders_total: number;
  revenue_cents: number;
}

export interface MerchantActivityMetrics {
  activity_id: string;
  title: string;
  activity_date: string;
  review_status: string;
  price_cents: number;
  registrations_count: number;
  revenue_cents: number;
}

export interface RecommendedActivity {
  id: string;
  title: string;
  description: string;
  activity_date: string;
  location: string;
  image_url: string | null;
  price_cents: number;
  currency: string;
  recommendation_score: number;
  registrations_count: number;
}

// 群组相关类型
export interface Group {
  id: string;
  name: string;
  description: string | null;
  group_type: 'breed' | 'activity' | 'location' | 'general';
  is_public: boolean;
  max_members: number | null;
  location: string | null;
  avatar_url: string | null;
  creator_id: string;
  created_at: string;
  updated_at: string;
  // Australian geo-location fields
  postcode: string | null;
  city: string | null;
  state: string | null;
  // Participation requirement fields (legacy column names)
  allowed_pet_sizes: string[] | null;
  required_vaccination_status: string | null;
  pet_type_restrictions: string[] | null;
  social_requirements: {
    friendly_with_dogs?: boolean;
    friendly_with_cats?: boolean;
    friendly_with_children?: boolean;
  } | null;
  profiles?: Pick<Profile, 'display_name' | 'username'>;
  member_count?: number;
  is_member?: boolean;
  user_role?: 'admin' | 'moderator' | 'member';
}

export interface CreateGroupDTO {
  name: string;
  description?: string;
  group_type?: 'breed' | 'activity' | 'location' | 'general';
  is_public?: boolean;
  max_members?: number;
  location?: string;
  avatar_url?: string;
  postcode?: string;
  city?: string;
  state?: string;
  // Participation requirement fields (legacy column names)
  allowed_pet_sizes?: string[];
  required_vaccination_status?: string;
  pet_type_restrictions?: string[];
  social_requirements?: {
    friendly_with_dogs?: boolean;
    friendly_with_cats?: boolean;
    friendly_with_children?: boolean;
  };
}

export interface UpdateGroupDTO {
  name?: string;
  description?: string;
  group_type?: 'breed' | 'activity' | 'location' | 'general';
  is_public?: boolean;
  max_members?: number;
  location?: string;
  avatar_url?: string;
  postcode?: string;
  city?: string;
  state?: string;
  // Participation requirement fields (legacy column names)
  allowed_pet_sizes?: string[];
  required_vaccination_status?: string;
  pet_type_restrictions?: string[];
  social_requirements?: {
    friendly_with_dogs?: boolean;
    friendly_with_cats?: boolean;
    friendly_with_children?: boolean;
  };
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  role: 'admin' | 'moderator' | 'member';
  joined_at: string;
  profiles?: Pick<Profile, 'display_name' | 'username' | 'avatar_url'>;
}

export interface GroupPost {
  id: string;
  group_id: string;
  author_id: string;
  title: string | null;
  content: string;
  image_urls: string[] | null;
  post_type: 'discussion' | 'announcement' | 'question' | 'event';
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, 'display_name' | 'username' | 'avatar_url'>;
}

export interface CreateGroupPostDTO {
  title?: string;
  content: string;
  image_urls?: string[];
  post_type?: 'discussion' | 'announcement' | 'question' | 'event';
}

export interface UpdateGroupPostDTO {
  title?: string;
  content?: string;
  image_urls?: string[];
  post_type?: 'discussion' | 'announcement' | 'question' | 'event';
  is_pinned?: boolean;
}
