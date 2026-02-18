import { supabase } from "@/integrations/supabase/client";
import type { Registration, RegistrationSummary, CreateRegistrationDTO } from "@/lib/types/entities";
import { NotFoundError, ConflictError, ValidationError, handleSupabaseError } from "@/lib/errors";
import { createRegistrationSchema } from "@/lib/validations/schemas";
import { ActivityService } from "./ActivityService";

export class RegistrationService {
  /**
   * 用户报名活动
   */
  static async registerForActivity(
    activityId: string, 
    userId: string, 
    data: CreateRegistrationDTO
  ): Promise<Registration> {
    const validatedData = createRegistrationSchema.parse(data);

    // 检查活动是否存在
    const activity = await ActivityService.getActivityById(activityId);
    
    // 检查活动是否已过期
    const activityDate = new Date(activity.activity_date);
    if (activityDate <= new Date()) {
      throw new ValidationError("Cannot register for past activities");
    }

    // 检查用户是否已报名
    const existingRegistration = await this.getUserRegistrationForActivity(activityId, userId);
    if (existingRegistration) {
      throw new ConflictError("You have already registered for this activity");
    }

    // Check paid activity order status
    if (activity.price_cents && activity.price_cents > 0) {
      if (!validatedData.order_id) {
        throw new ValidationError("Paid activity requires a paid order");
      }

      const { data: order, error: orderError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', validatedData.order_id)
        .eq('user_id', userId)
        .maybeSingle();

      if (orderError) throw handleSupabaseError(orderError);
      if (!order || order.status !== 'paid') {
        throw new ValidationError("Order is not paid yet");
      }
    }

    // 检查活动是否已满员
    const isFull = await ActivityService.isActivityFull(activityId);
    if (isFull) {
      throw new ValidationError("This activity is already full");
    }

    try {
      const { data: registration, error } = await supabase
        .from('registrations')
        .insert({
          activity_id: activityId,
          user_id: userId,
          owner_name: validatedData.owner_name,
          phone: validatedData.phone,
          emergency_contact: validatedData.emergency_contact,
          special_notes: validatedData.special_notes,
          order_id: validatedData.order_id || null,
        })
        .select(`
          *,
          profiles!user_id (display_name, username),
          activities!activity_id (title, activity_date, location)
        `)
        .single();

      if (error) throw handleSupabaseError(error);
      return registration as Registration;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 用户取消报名
   */
  static async cancelRegistration(activityId: string, userId: string): Promise<void> {
    // 检查报名是否存在
    const registration = await this.getUserRegistrationForActivity(activityId, userId);
    if (!registration) {
      throw new NotFoundError("Registration");
    }

    // 检查活动是否已开始（可选：允许在活动开始前一定时间内取消）
    const activity = await ActivityService.getActivityById(activityId);
    const activityDate = new Date(activity.activity_date);
    const now = new Date();
    const hoursUntilActivity = (activityDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    if (hoursUntilActivity < 2) { // 活动开始前2小时内不允许取消
      throw new ValidationError("Cannot cancel registration less than 2 hours before the activity");
    }

    try {
      const { error } = await supabase
        .from('registrations')
        .delete()
        .eq('activity_id', activityId)
        .eq('user_id', userId);

      if (error) throw handleSupabaseError(error);
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 获取用户的活动报名记录
   */
  static async getUserRegistrations(userId: string): Promise<Registration[]> {
    try {
      const { data: registrations, error } = await supabase
        .from('registrations')
        .select(`
          *,
          activities!activity_id (
            id,
            title,
            description,
            activity_date,
            location,
            max_participants,
            image_url
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw handleSupabaseError(error);
      return registrations as Registration[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 获取活动的所有报名记录 (活动创建者版本 - 包含应急联系人但不包含手机号码)
   * Get all registrations for an activity (for creators - includes emergency contacts but not phone numbers)
   */
  static async getActivityRegistrations(activityId: string): Promise<RegistrationSummary[]> {
    try {
      const { data: registrations, error } = await supabase.rpc(
        'get_activity_registrations_for_creator',
        { activity_id_param: activityId }
      );

      if (error) throw handleSupabaseError(error);
      return registrations as RegistrationSummary[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 检查用户是否已报名某活动
   */
  static async getUserRegistrationForActivity(
    activityId: string, 
    userId: string
  ): Promise<Registration | null> {
    try {
      const { data: registration, error } = await supabase
        .from('registrations')
        .select(`
          *,
          profiles!user_id (display_name, username),
          activities!activity_id (title, activity_date, location)
        `)
        .eq('activity_id', activityId)
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw handleSupabaseError(error);
      return registration as Registration | null;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 检查用户是否已报名某活动（简单版本）
   */
  static async isUserRegistered(activityId: string, userId: string): Promise<boolean> {
    const registration = await this.getUserRegistrationForActivity(activityId, userId);
    return !!registration;
  }
}