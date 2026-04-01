import { supabase } from "@/integrations/supabase/client";
import type { Order, Refund } from "@/lib/types/entities";
import { handleSupabaseError } from "@/lib/errors";

export class OrderService {
  static async createActivityOrder(activityId: string): Promise<Order> {
    try {
      const { data, error } = await (supabase.rpc as any)('create_activity_order', {
        activity_id_param: activityId,
      });
      if (error) throw handleSupabaseError(error);
      return data as Order;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async markOrderPaid(orderId: string): Promise<Order> {
    try {
      const { data, error } = await (supabase.rpc as any)('mark_order_paid', {
        order_id_param: orderId,
      });
      if (error) throw handleSupabaseError(error);
      return data as Order;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async createRefund(orderId: string, amountCents: number, reason?: string): Promise<Refund> {
    try {
      const { data, error } = await (supabase.rpc as any)('create_refund', {
        order_id_param: orderId,
        amount_cents_param: amountCents,
        reason_param: reason || null,
      });
      if (error) throw handleSupabaseError(error);
      return data as Refund;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getUserOrders(userId: string): Promise<Order[]> {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw handleSupabaseError(error);
      return (data || []) as unknown as Order[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getMerchantOrders(merchantId: string): Promise<Order[]> {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('merchant_id', merchantId)
        .order('created_at', { ascending: false });
      if (error) throw handleSupabaseError(error);
      return (data || []) as unknown as Order[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }
}
