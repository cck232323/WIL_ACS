import { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { IEntity, IEntityFilters, IPaginatedResult } from '@/lib/types/base';

/**
 * Base service class providing common CRUD operations
 * Generic T extends IEntity to ensure all entities have required fields
 */
export abstract class BaseEntityService<T extends IEntity> {
  protected client: SupabaseClient;
  protected abstract tableName: string;

  constructor(client: SupabaseClient = supabase) {
    this.client = client;
  }

  /**
   * Get entity by ID
   */
  protected async getById(id: string, selectFields: string = '*'): Promise<T | null> {
    const { data, error } = await this.client
      .from(this.tableName)
      .select(selectFields)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error(`Error fetching ${this.tableName}:`, error);
      throw error;
    }

    return data ? (data as unknown as T) : null;
  }

  /**
   * List entities with filters and pagination
   */
  protected async list(
    filters: IEntityFilters = {},
    selectFields: string = '*'
  ): Promise<IPaginatedResult<T>> {
    const { limit = 50, offset = 0, sortBy = 'created_at', sortOrder = 'desc' } = filters;

    let query = this.client
      .from(this.tableName)
      .select(selectFields, { count: 'exact' });

    // Apply sorting
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    // Apply pagination
    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) {
      console.error(`Error listing ${this.tableName}:`, error);
      throw error;
    }

    return {
      data: (data as unknown as T[]) || [],
      total: count || 0,
      limit,
      offset,
      hasMore: (count || 0) > offset + limit,
    };
  }

  /**
   * Create new entity
   */
  protected async create(data: Partial<T>): Promise<T> {
    const { data: created, error } = await this.client
      .from(this.tableName)
      .insert(data as any)
      .select()
      .single();

    if (error) {
      console.error(`Error creating ${this.tableName}:`, error);
      throw error;
    }

    return created as T;
  }

  /**
   * Update entity
   */
  protected async update(id: string, data: Partial<T>): Promise<T> {
    const { data: updated, error } = await this.client
      .from(this.tableName)
      .update(data as any)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error(`Error updating ${this.tableName}:`, error);
      throw error;
    }

    return updated as T;
  }

  /**
   * Delete entity
   */
  protected async delete(id: string): Promise<void> {
    const { error } = await this.client
      .from(this.tableName)
      .delete()
      .eq('id', id);

    if (error) {
      console.error(`Error deleting ${this.tableName}:`, error);
      throw error;
    }
  }

  /**
   * Check if entity exists
   */
  protected async exists(id: string): Promise<boolean> {
    const { data, error } = await this.client
      .from(this.tableName)
      .select('id')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error(`Error checking ${this.tableName} existence:`, error);
      return false;
    }

    return data !== null;
  }

  /**
   * Count entities with optional filters
   */
  protected async count(filters: Record<string, any> = {}): Promise<number> {
    let query = this.client
      .from(this.tableName)
      .select('*', { count: 'exact', head: true });

    // Apply filters
    Object.entries(filters).forEach(([key, value]) => {
      query = query.eq(key, value);
    });

    const { count, error } = await query;

    if (error) {
      console.error(`Error counting ${this.tableName}:`, error);
      throw error;
    }

    return count || 0;
  }
}
