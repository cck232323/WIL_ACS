import { supabase } from "@/integrations/supabase/client";
import type {
  Merchant,
  MerchantMember,
  CreateMerchantDTO,
  UpdateMerchantDTO,
  MerchantDashboardMetrics,
  MerchantActivityMetrics,
} from "@/lib/types/entities";
import { handleSupabaseError, NotFoundError } from "@/lib/errors";

export class MerchantService {
  /**
   * Create a merchant and assign the creator as owner.
   */
  static async createMerchant(data: CreateMerchantDTO, userId: string): Promise<Merchant> {
    try {
      const { data: merchant, error } = await supabase
        .from('merchants')
        .insert({
          name: data.name,
          description: data.description || null,
          owner_id: userId,
          contact_email: data.contact_email || null,
          contact_phone: data.contact_phone || null,
          address: data.address || null,
          website_url: data.website_url || null,
          logo_url: data.logo_url || null,
        })
        .select('*')
        .single();

      if (error) throw handleSupabaseError(error);
      return merchant as Merchant;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * Fetch merchants that the user belongs to.
   */
  static async getUserMerchants(userId: string): Promise<Merchant[]> {
    try {
      const { data, error } = await supabase
        .from('merchant_members')
        .select('merchants:merchant_id (*)')
        .eq('user_id', userId)
        .eq('status', 'active');

      if (error) throw handleSupabaseError(error);
      return (data || []).map((row: any) => row.merchants as Merchant).filter(Boolean);
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * Get a single merchant by id.
   */
  static async getMerchantById(merchantId: string): Promise<Merchant> {
    try {
      const { data, error } = await supabase
        .from('merchants')
        .select('*')
        .eq('id', merchantId)
        .single();

      if (error) throw handleSupabaseError(error);
      if (!data) throw new NotFoundError('Merchant');
      return data as Merchant;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * Update merchant profile.
   */
  static async updateMerchant(merchantId: string, data: UpdateMerchantDTO): Promise<Merchant> {
    try {
      const { data: merchant, error } = await supabase
        .from('merchants')
        .update(data)
        .eq('id', merchantId)
        .select('*')
        .single();

      if (error) throw handleSupabaseError(error);
      if (!merchant) throw new NotFoundError('Merchant');
      return merchant as Merchant;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * Get members of a merchant.
   */
  static async getMerchantMembers(merchantId: string): Promise<MerchantMember[]> {
    try {
      const { data, error } = await supabase
        .from('merchant_members')
        .select('*')
        .eq('merchant_id', merchantId)
        .order('created_at', { ascending: true });

      if (error) throw handleSupabaseError(error);
      return (data || []) as MerchantMember[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * Fetch dashboard summary metrics.
   */
  static async getMerchantDashboardMetrics(merchantId: string): Promise<MerchantDashboardMetrics> {
    try {
      const { data, error } = await supabase.rpc('get_merchant_dashboard_metrics', {
        merchant_id_param: merchantId,
      });

      if (error) throw handleSupabaseError(error);
      const metrics = data?.[0];
      if (!metrics) {
        throw new NotFoundError('Merchant dashboard metrics');
      }
      return metrics as MerchantDashboardMetrics;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * Fetch per-activity metrics for a merchant.
   */
  static async getMerchantActivityMetrics(merchantId: string): Promise<MerchantActivityMetrics[]> {
    try {
      const { data, error } = await supabase.rpc('get_merchant_activity_metrics', {
        merchant_id_param: merchantId,
      });

      if (error) throw handleSupabaseError(error);
      return (data || []) as MerchantActivityMetrics[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }
}
