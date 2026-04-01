import { supabase } from "@/integrations/supabase/client";
import type { Registration, RegistrationSummary, CreateRegistrationDTO } from "@/lib/types/entities";
import { NotFoundError, ConflictError, ValidationError, handleSupabaseError } from "@/lib/errors";
import { createRegistrationSchema } from "@/lib/validations/schemas";
import { ActivityService } from "./ActivityService";

export class RegistrationService {
  static async registerForActivity(
    activityId: string, 
    userId: string, 
    data: CreateRegistrationDTO
  ): Promise<Registration> {
    const validatedData = createRegistrationSchema.parse(data);

    const activity = await ActivityService.getActivityById(activityId);
    
    const activityDate = new Date(activity.activity_date);
    if (activityDate <= new Date()) {
      throw new ValidationError("Cannot register for past activities");
    }

    const existingRegistration = await this.getUserRegistrationForActivity(activityId, userId);
    if (existingRegistration) {
      throw new ConflictError("You have already registered for this activity");
    }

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
        .select('*')
        .single();

      if (error) throw handleSupabaseError(error);
      return registration as unknown as Registration;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async cancelRegistration(activityId: string, userId: string): Promise<void> {
    const registration = await this.getUserRegistrationForActivity(activityId, userId);
    if (!registration) {
      throw new NotFoundError("Registration");
    }

    const activity = await ActivityService.getActivityById(activityId);
    const activityDate = new Date(activity.activity_date);
    const now = new Date();
    const hoursUntilActivity = (activityDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    if (hoursUntilActivity < 2) {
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

  static async getUserRegistrations(userId: string): Promise<Registration[]> {
    try {
      const { data: registrations, error } = await supabase
        .from('registrations')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw handleSupabaseError(error);
      return (registrations || []) as unknown as Registration[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getActivityRegistrations(activityId: string): Promise<RegistrationSummary[]> {
    try {
      const { data: registrations, error } = await (supabase.rpc as any)(
        'get_activity_registrations_for_creator',
        { activity_id_param: activityId }
      );

      if (error) throw handleSupabaseError(error);
      return (registrations || []) as RegistrationSummary[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getUserRegistrationForActivity(
    activityId: string, 
    userId: string
  ): Promise<Registration | null> {
    try {
      const { data: registration, error } = await supabase
        .from('registrations')
        .select('*')
        .eq('activity_id', activityId)
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw handleSupabaseError(error);
      return registration as unknown as Registration | null;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async isUserRegistered(activityId: string, userId: string): Promise<boolean> {
    const registration = await this.getUserRegistrationForActivity(activityId, userId);
    return !!registration;
  }
}
