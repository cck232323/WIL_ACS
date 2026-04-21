import { supabase } from "@/integrations/supabase/client";
import type { Activity, CreateActivityDTO, UpdateActivityDTO } from "@/lib/types/entities";
import { NotFoundError, ForbiddenError, ValidationError, handleSupabaseError } from "@/lib/errors";
import { createActivitySchema, updateActivitySchema, activityFilterSchema } from "@/lib/validations/schemas";

export class ActivityService {
  private static async geocodeLocation(location: string): Promise<{ lat: number; lon: number } | null> {
    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(location)}&format=json&limit=1`;
      const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
      if (!res.ok) return null;
      const json = await res.json();
      if (Array.isArray(json) && json.length > 0) {
        const lat = parseFloat(json[0].lat);
        const lon = parseFloat(json[0].lon);
        if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
      }
      return null;
    } catch (e) {
      console.warn('Geocoding failed:', e);
      return null;
    }
  }

  static async createActivity(data: CreateActivityDTO, userId: string): Promise<Activity> {
    const validatedData = createActivitySchema.parse(data);
    
    if (validatedData.price_cents && validatedData.price_cents > 0 && !validatedData.merchant_id) {
      throw new ValidationError("Paid activities must belong to a merchant");
    }

    const activityDate = new Date(validatedData.activity_date);
    if (activityDate <= new Date()) {
      throw new ValidationError("Activity date must be in the future");
    }

    let latitude = validatedData.latitude ?? null;
    let longitude = validatedData.longitude ?? null;
    if ((latitude === null || longitude === null) && validatedData.location) {
      const geo = await this.geocodeLocation(validatedData.location);
      if (geo) {
        latitude = geo.lat;
        longitude = geo.lon;
      }
    }

    try {
      const { data: activity, error } = await supabase
        .from('activities')
        .insert({
          title: validatedData.title,
          description: validatedData.description,
          activity_date: validatedData.activity_date,
          location: validatedData.location,
          max_participants: validatedData.max_participants,
          image_url: validatedData.image_url,
          creator_id: userId,
          merchant_id: validatedData.merchant_id || null,
          price_cents: validatedData.price_cents ?? 0,
          currency: validatedData.currency || 'AUD',
          latitude,
          longitude,
          review_status: 'pending',
        })
        .select('*')
        .single();

      if (error) throw handleSupabaseError(error);
      return activity as unknown as Activity;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getActivities(filters: any = {}): Promise<Activity[]> {
    const validatedFilters = activityFilterSchema.parse(filters);
    
    try {
      let query = supabase
        .from('activities')
        .select('*')
        .gte('activity_date', new Date().toISOString())
        .eq('review_status', 'live')
        .order('activity_date', { ascending: true });

      if (validatedFilters.location) {
        query = query.ilike('location', `%${validatedFilters.location}%`);
      }
      if (validatedFilters.date_from) {
        query = query.gte('activity_date', validatedFilters.date_from);
      }
      if (validatedFilters.date_to) {
        query = query.lte('activity_date', validatedFilters.date_to);
      }
      if (validatedFilters.creator_id) {
        query = query.eq('creator_id', validatedFilters.creator_id);
      }
      if (validatedFilters.merchant_id) {
        query = query.eq('merchant_id', validatedFilters.merchant_id);
      }
      if (validatedFilters.review_status) {
        query = query.eq('review_status', validatedFilters.review_status);
      }

      query = query.range(validatedFilters.offset, validatedFilters.offset + validatedFilters.limit - 1);

      const { data, error } = await query;
      if (error) throw handleSupabaseError(error);
      return (data || []) as unknown as Activity[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getActivityById(id: string): Promise<Activity> {
    try {
      const { data: activity, error } = await supabase
        .from('activities')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          throw new NotFoundError('Activity');
        }
        throw handleSupabaseError(error);
      }

      return activity as unknown as Activity;
    } catch (error: any) {
      if (error instanceof NotFoundError) throw error;
      throw handleSupabaseError(error);
    }
  }

  static async updateActivity(id: string, data: UpdateActivityDTO, userId: string): Promise<Activity> {
    const validatedData = updateActivitySchema.parse(data);

    const existingActivity = await this.getActivityById(id);
    if (existingActivity.creator_id !== userId) {
      throw new ForbiddenError("You can only update your own activities");
    }

    if (validatedData.price_cents && validatedData.price_cents > 0) {
      const merchantId = validatedData.merchant_id ?? existingActivity.merchant_id;
      if (!merchantId) {
        throw new ValidationError("Paid activities must belong to a merchant");
      }
    }

    if (validatedData.activity_date) {
      const activityDate = new Date(validatedData.activity_date);
      if (activityDate <= new Date()) {
        throw new ValidationError("Activity date must be in the future");
      }
    }

    try {
      const { data: activity, error } = await supabase
        .from('activities')
        .update(validatedData as any)
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw handleSupabaseError(error);
      return activity as unknown as Activity;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async deleteActivity(id: string, userId: string): Promise<void> {
    const existingActivity = await this.getActivityById(id);
    if (existingActivity.creator_id !== userId) {
      throw new ForbiddenError("You can only delete your own activities");
    }

    try {
      const { error } = await supabase
        .from('activities')
        .delete()
        .eq('id', id);

      if (error) throw handleSupabaseError(error);
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getActivityRegistrationCount(activityId: string): Promise<number> {
    try {
      const { count, error } = await supabase
        .from('registrations')
        .select('*', { count: 'exact', head: true })
        .eq('activity_id', activityId);

      if (error) throw handleSupabaseError(error);
      return count || 0;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async isActivityFull(activityId: string): Promise<boolean> {
    const activity = await this.getActivityById(activityId);
    if (!activity.max_participants) return false;

    const registrationCount = await this.getActivityRegistrationCount(activityId);
    return registrationCount >= activity.max_participants;
  }

  static async getRuleRecommendedActivities(limit: number = 6) {
    try {
      const { data, error } = await (supabase.rpc as any)('get_recommended_activities', {
        limit_param: limit,
      });

      if (error) throw handleSupabaseError(error);
      return data || [];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }
}
