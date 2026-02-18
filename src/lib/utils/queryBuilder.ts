import { SupabaseClient } from '@supabase/supabase-js';
import { ILocationFilters } from '@/lib/types/base';

/**
 * Utility functions for building Supabase queries with common filters
 */

/**
 * Apply location filters to a Supabase query
 */
export function applyLocationFilters<T>(
  query: any,
  filters: ILocationFilters
): any {
  if (filters.location) {
    query = query.ilike('location', `%${filters.location}%`);
  }

  if (filters.city) {
    query = query.ilike('city', `%${filters.city}%`);
  }

  if (filters.state) {
    query = query.eq('state', filters.state);
  }

  if (filters.postcode) {
    query = query.eq('postcode', filters.postcode);
  }

  return query;
}

/**
 * Apply pagination to a Supabase query
 */
export function applyPagination(
  query: any,
  limit: number = 50,
  offset: number = 0
): any {
  return query.range(offset, offset + limit - 1);
}

/**
 * Apply sorting to a Supabase query
 */
export function applySorting(
  query: any,
  sortBy: string = 'created_at',
  sortOrder: 'asc' | 'desc' = 'desc'
): any {
  return query.order(sortBy, { ascending: sortOrder === 'asc' });
}

/**
 * Apply text search across multiple fields
 */
export function applyTextSearch(
  query: any,
  searchTerm: string,
  fields: string[]
): any {
  if (!searchTerm || fields.length === 0) {
    return query;
  }

  // Build OR filter for multiple fields
  const orConditions = fields
    .map(field => `${field}.ilike.%${searchTerm}%`)
    .join(',');

  return query.or(orConditions);
}

/**
 * Apply date range filter
 */
export function applyDateRange(
  query: any,
  field: string,
  startDate?: string,
  endDate?: string
): any {
  if (startDate) {
    query = query.gte(field, startDate);
  }

  if (endDate) {
    query = query.lte(field, endDate);
  }

  return query;
}

/**
 * Build a complete query with common filters
 */
export function buildQuery(
  client: SupabaseClient,
  tableName: string,
  options: {
    select?: string;
    filters?: Record<string, any>;
    locationFilters?: ILocationFilters;
    searchTerm?: string;
    searchFields?: string[];
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    limit?: number;
    offset?: number;
  }
) {
  const {
    select = '*',
    filters = {},
    locationFilters,
    searchTerm,
    searchFields = [],
    sortBy = 'created_at',
    sortOrder = 'desc',
    limit = 50,
    offset = 0,
  } = options;

  let query = client.from(tableName).select(select, { count: 'exact' });

  // Apply basic equality filters
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      query = query.eq(key, value);
    }
  });

  // Apply location filters
  if (locationFilters) {
    query = applyLocationFilters(query, locationFilters);
  }

  // Apply text search
  if (searchTerm && searchFields.length > 0) {
    query = applyTextSearch(query, searchTerm, searchFields);
  }

  // Apply sorting
  query = applySorting(query, sortBy, sortOrder);

  // Apply pagination
  query = applyPagination(query, limit, offset);

  return query;
}
