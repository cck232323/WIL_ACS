/**
 * Base interfaces for entity management system
 * Provides common structure for Groups, Activities, and future entities
 */

// Base entity that all entities extend
export interface IEntity {
  id: string;
  created_at: string;
  updated_at: string;
}

// Entity with creator/owner
export interface IOwnedEntity extends IEntity {
  creator_id: string;
}

// Entity with location information
export interface ILocationEntity extends IEntity {
  location?: string;
  city?: string;
  state?: string;
  postcode?: string;
  latitude?: number;
  longitude?: number;
}

// Entity with membership/registration capabilities
export interface IMembershipEntity extends IEntity {
  max_participants?: number | null;
  current_member_count?: number;
  is_member?: boolean;
}

// Common filter options
export interface IEntityFilters {
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// Location-based filters
export interface ILocationFilters extends IEntityFilters {
  location?: string;
  city?: string;
  state?: string;
  postcode?: string;
  radius?: number; // for future geo-radius search
}

// Membership-based filters
export interface IMembershipFilters extends IEntityFilters {
  userId?: string;
  hasCapacity?: boolean;
  isMember?: boolean;
}

// Generic result with pagination info
export interface IPaginatedResult<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

// Common operations result
export interface IOperationResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}
