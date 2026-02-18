import { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

/**
 * Generic membership management utilities
 * Provides common logic for groups and activities membership/registration
 */

export interface IMembershipConfig {
  tableName: string;
  entityIdField: string;
  userIdField: string;
  maxCapacityField?: string;
}

export class MembershipManager {
  private client: SupabaseClient;
  private config: IMembershipConfig;

  constructor(config: IMembershipConfig, client: SupabaseClient = supabase) {
    this.client = client;
    this.config = config;
  }

  /**
   * Check if user is a member
   */
  async isMember(entityId: string, userId: string): Promise<boolean> {
    const { data, error } = await this.client
      .from(this.config.tableName)
      .select('id')
      .eq(this.config.entityIdField, entityId)
      .eq(this.config.userIdField, userId)
      .maybeSingle();

    if (error) {
      console.error('Error checking membership:', error);
      return false;
    }

    return data !== null;
  }

  /**
   * Get member count
   */
  async getMemberCount(entityId: string): Promise<number> {
    const { count, error } = await this.client
      .from(this.config.tableName)
      .select('*', { count: 'exact', head: true })
      .eq(this.config.entityIdField, entityId);

    if (error) {
      console.error('Error getting member count:', error);
      return 0;
    }

    return count || 0;
  }

  /**
   * Check if entity has capacity
   */
  async hasCapacity(
    entityId: string,
    maxCapacity: number | null | undefined
  ): Promise<boolean> {
    if (!maxCapacity) {
      return true; // No limit
    }

    const currentCount = await this.getMemberCount(entityId);
    return currentCount < maxCapacity;
  }

  /**
   * Get user's membership record
   */
  async getUserMembership(
    entityId: string,
    userId: string
  ): Promise<any | null> {
    const { data, error } = await this.client
      .from(this.config.tableName)
      .select('*')
      .eq(this.config.entityIdField, entityId)
      .eq(this.config.userIdField, userId)
      .maybeSingle();

    if (error) {
      console.error('Error getting membership:', error);
      return null;
    }

    return data;
  }

  /**
   * Get all members for an entity
   */
  async getMembers(entityId: string): Promise<any[]> {
    const { data, error } = await this.client
      .from(this.config.tableName)
      .select('*, profiles(*)')
      .eq(this.config.entityIdField, entityId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error getting members:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Get all entities that a user is a member of
   */
  async getUserMemberships(userId: string): Promise<any[]> {
    const { data, error } = await this.client
      .from(this.config.tableName)
      .select('*')
      .eq(this.config.userIdField, userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error getting user memberships:', error);
      return [];
    }

    return data || [];
  }
}

/**
 * Pre-configured membership managers for common use cases
 */

export const GroupMembershipManager = new MembershipManager({
  tableName: 'group_members',
  entityIdField: 'group_id',
  userIdField: 'user_id',
});

export const ActivityRegistrationManager = new MembershipManager({
  tableName: 'registrations',
  entityIdField: 'activity_id',
  userIdField: 'user_id',
});
