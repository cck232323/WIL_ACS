import { supabase } from "@/integrations/supabase/client";
import type { Activity, CreateActivityDTO, UpdateActivityDTO } from "@/lib/types/entities";
import { NotFoundError, ForbiddenError, ValidationError, handleSupabaseError } from "@/lib/errors";
import { createActivitySchema, updateActivitySchema, activityFilterSchema } from "@/lib/validations/schemas";

export class ActivityService {
  /**
   * 创建活动
   */
  static async createActivity(data: CreateActivityDTO, userId: string): Promise<Activity> {
    // 验证数据
    const validatedData = createActivitySchema.parse(data);
    
    // Ensure paid activities belong to a merchant
    if (validatedData.price_cents && validatedData.price_cents > 0 && !validatedData.merchant_id) {
      throw new ValidationError("Paid activities must belong to a merchant");
    }

    // 检查活动时间是否为未来时间
    const activityDate = new Date(validatedData.activity_date);
    if (activityDate <= new Date()) {
      throw new ValidationError("Activity date must be in the future");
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
          review_status: 'pending',
        })
        .select(`
          *,
          profiles!creator_id (display_name, username)
        `)
        .single();

      if (error) throw handleSupabaseError(error);
      return activity as Activity;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 获取活动列表
   */
  static async getActivities(filters: any = {}): Promise<Activity[]> {
    const validatedFilters = activityFilterSchema.parse(filters);
    
    try {
      let query = supabase
        .from('activities')
        .select(`
          *,
          profiles!creator_id (display_name, username)
        `)
        .gte('activity_date', new Date().toISOString())
        .in('review_status', ['live', 'under_review'])
        .order('activity_date', { ascending: true });

      // 应用过滤器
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

      let activities: Activity[] | null = null;
      const { data, error } = await query;
      if (error) {
        const fallback = await supabase
          .from('activities')
          .select('*')
          .gte('activity_date', new Date().toISOString())
          .order('activity_date', { ascending: true });
        if (fallback.error) throw handleSupabaseError(error);
        activities = fallback.data as Activity[] | null;
      } else {
        activities = data as Activity[] | null;
      }
      return activities || [];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 获取单个活动详情
   */
  static async getActivityById(id: string): Promise<Activity> {
    try {
      let { data: activity, error } = await supabase
        .from('activities')
        .select(`
          *,
          profiles!creator_id (display_name, username)
        `)
        .eq('id', id)
        .single();

      if (error) {
        const fallback = await supabase
          .from('activities')
          .select('*')
          .eq('id', id)
          .single();
        if (fallback.data) {
          return fallback.data as Activity;
        }
        if (error.code === 'PGRST116') {
          throw new NotFoundError('Activity');
        }
        throw handleSupabaseError(error);
      }

      return activity as Activity;
    } catch (error: any) {
      if (error instanceof NotFoundError) throw error;
      throw handleSupabaseError(error);
    }
  }

  /**
   * 更新活动
   */
  static async updateActivity(id: string, data: UpdateActivityDTO, userId: string): Promise<Activity> {
    const validatedData = updateActivitySchema.parse(data);

    // 检查活动是否存在且用户有权限更新
    const existingActivity = await this.getActivityById(id);
    if (existingActivity.creator_id !== userId) {
      throw new ForbiddenError("You can only update your own activities");
    }

    // Ensure paid activities belong to a merchant
    if (validatedData.price_cents && validatedData.price_cents > 0) {
      const merchantId = validatedData.merchant_id ?? existingActivity.merchant_id;
      if (!merchantId) {
        throw new ValidationError("Paid activities must belong to a merchant");
      }
    }

    // 检查活动时间是否为未来时间（如果更新了时间）
    if (validatedData.activity_date) {
      const activityDate = new Date(validatedData.activity_date);
      if (activityDate <= new Date()) {
        throw new ValidationError("Activity date must be in the future");
      }
    }

    try {
      const { data: activity, error } = await supabase
        .from('activities')
        .update(validatedData)
        .eq('id', id)
        .select(`
          *,
          profiles!creator_id (display_name, username)
        `)
        .single();

      if (error) throw handleSupabaseError(error);
      return activity as Activity;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 删除活动
   */
  static async deleteActivity(id: string, userId: string): Promise<void> {
    // 检查活动是否存在且用户有权限删除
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

  /**
   * 获取活动的报名数量
   */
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

  /**
   * 检查活动是否已满员
   */
  static async isActivityFull(activityId: string): Promise<boolean> {
    const activity = await this.getActivityById(activityId);
    if (!activity.max_participants) return false;

    const registrationCount = await this.getActivityRegistrationCount(activityId);
    return registrationCount >= activity.max_participants;
  }

  /**
   * 获取规则推荐活动（全量推荐位）
   */
  static async getRuleRecommendedActivities(limit: number = 6) {
    try {
      const { data, error } = await supabase.rpc('get_recommended_activities', {
        limit_param: limit,
      });

      if (error) throw handleSupabaseError(error);
      return data || [];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

}
