// import { supabase } from "@/integrations/supabase/client";
// import type {
//   Merchant, MerchantMember, CreateMerchantDTO, UpdateMerchantDTO,
//   MerchantDashboardMetrics, MerchantActivityMetrics,
// } from "@/lib/types/entities";
// import { handleSupabaseError, NotFoundError } from "@/lib/errors";

// export class MerchantService {
//   static async createMerchant(data: CreateMerchantDTO, userId: string): Promise<Merchant> {
//     try {
//       const { data: merchant, error } = await supabase
//         .from('merchants')
//         .insert({
//           name: data.name,
//           description: data.description || null,
//           owner_id: userId,
//           contact_email: data.contact_email || null,
//           contact_phone: data.contact_phone || null,
//           address: data.address || null,
//           website_url: data.website_url || null,
//           logo_url: data.logo_url || null,
//           status: 'active',
//           verification_status: 'unverified',
//         })
//         .select('*')
//         .single();

//       if (error) throw handleSupabaseError(error);
//       return merchant as unknown as Merchant;
//     } catch (error: any) {
//       throw handleSupabaseError(error);
//     }
//   }

//   static async getUserMerchants(userId: string): Promise<Merchant[]> {
//     try {
//       const { data, error } = await supabase
//         .from('merchants')
//         .select('*')
//         .eq('owner_id', userId);

//       if (error) throw handleSupabaseError(error);
//       return (data || []) as unknown as Merchant[];
//     } catch (error: any) {
//       throw handleSupabaseError(error);
//     }
//   }

//   static async getMerchantById(merchantId: string): Promise<Merchant> {
//     try {
//       const { data, error } = await supabase
//         .from('merchants')
//         .select('*')
//         .eq('id', merchantId)
//         .single();

//       if (error) throw handleSupabaseError(error);
//       if (!data) throw new NotFoundError('Merchant');
//       return data as unknown as Merchant;
//     } catch (error: any) {
//       throw handleSupabaseError(error);
//     }
//   }

//   static async updateMerchant(merchantId: string, data: UpdateMerchantDTO): Promise<Merchant> {
//     try {
//       const { data: merchant, error } = await supabase
//         .from('merchants')
//         .update(data as any)
//         .eq('id', merchantId)
//         .select('*')
//         .single();

//       if (error) throw handleSupabaseError(error);
//       if (!merchant) throw new NotFoundError('Merchant');
//       return merchant as unknown as Merchant;
//     } catch (error: any) {
//       throw handleSupabaseError(error);
//     }
//   }

//   static async getMerchantMembers(merchantId: string): Promise<MerchantMember[]> {
//     try {
//       const { data, error } = await supabase
//         .from('merchant_members')
//         .select('*')
//         .eq('merchant_id', merchantId)
//         .order('created_at', { ascending: true });

//       if (error) throw handleSupabaseError(error);
//       return (data || []) as unknown as MerchantMember[];
//     } catch (error: any) {
//       throw handleSupabaseError(error);
//     }
//   }

//   static async getMerchantDashboardMetrics(merchantId: string): Promise<MerchantDashboardMetrics> {
//     try {
//       const [activitiesRes, registrationsRes, ordersRes] = await Promise.all([
//         supabase.from('activities').select('id, activity_date', { count: 'exact' }).eq('merchant_id', merchantId),
//         supabase.from('registrations').select('id', { count: 'exact' }).in(
//           'activity_id',
//           (await supabase.from('activities').select('id').eq('merchant_id', merchantId)).data?.map(a => a.id) || []
//         ),
//         supabase.from('orders').select('id, amount_cents, status').eq('merchant_id', merchantId),
//       ]);

//       const activities = activitiesRes.data || [];
//       const now = new Date().toISOString();
//       const upcoming = activities.filter(a => a.activity_date > now).length;
//       const paidOrders = (ordersRes.data || []).filter(o => o.status === 'paid');
//       const revenue = paidOrders.reduce((sum, o) => sum + o.amount_cents, 0);

//       return {
//         activities_total: activitiesRes.count || 0,
//         upcoming_activities: upcoming,
//         registrations_total: registrationsRes.count || 0,
//         paid_orders_total: paidOrders.length,
//         revenue_cents: revenue,
//       };
//     } catch (error: any) {
//       throw handleSupabaseError(error);
//     }
//   }

//   static async getMerchantActivityMetrics(merchantId: string): Promise<MerchantActivityMetrics[]> {
//     try {
//       const { data: activities, error } = await supabase
//         .from('activities')
//         .select('id, title, activity_date, price_cents, review_status')
//         .eq('merchant_id', merchantId)
//         .order('activity_date', { ascending: false });

//       if (error) throw handleSupabaseError(error);
//       if (!activities || activities.length === 0) return [];

//       const activityIds = activities.map(a => a.id);
//       const [regsRes, ordersRes] = await Promise.all([
//         supabase.from('registrations').select('activity_id').in('activity_id', activityIds),
//         supabase.from('orders').select('activity_id, amount_cents, status').in('activity_id', activityIds).eq('status', 'paid'),
//       ]);

//       const regCounts: Record<string, number> = {};
//       (regsRes.data || []).forEach(r => { regCounts[r.activity_id] = (regCounts[r.activity_id] || 0) + 1; });

//       const revByCampaign: Record<string, number> = {};
//       (ordersRes.data || []).forEach(o => { revByCampaign[o.activity_id] = (revByCampaign[o.activity_id] || 0) + o.amount_cents; });

//       return activities.map(a => ({
//         activity_id: a.id,
//         title: a.title,
//         activity_date: a.activity_date,
//         price_cents: a.price_cents,
//         review_status: a.review_status,
//         registrations_count: regCounts[a.id] || 0,
//         revenue_cents: revByCampaign[a.id] || 0,
//       }));
//     } catch (error: any) {
//       throw handleSupabaseError(error);
//     }
//   }
// }
import { supabase } from "@/integrations/supabase/client";
import type {
  Merchant, MerchantMember, CreateMerchantDTO, UpdateMerchantDTO,
  MerchantDashboardMetrics, MerchantActivityMetrics,
} from "@/lib/types/entities";
import { handleSupabaseError, NotFoundError } from "@/lib/errors";

export class MerchantService {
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
          status: 'active',
          verification_status: 'unverified',
        })
        .select('*')
        .single();

      if (error) throw handleSupabaseError(error);
      return merchant as unknown as Merchant;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getUserMerchants(userId: string): Promise<Merchant[]> {
    try {
      const { data, error } = await supabase
        .from('merchants')
        .select('*')
        .eq('owner_id', userId);

      if (error) throw handleSupabaseError(error);
      return (data || []) as unknown as Merchant[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getMerchantById(merchantId: string): Promise<Merchant> {
    try {
      const { data, error } = await supabase
        .from('merchants')
        .select('*')
        .eq('id', merchantId)
        .single();

      if (error) throw handleSupabaseError(error);
      if (!data) throw new NotFoundError('Merchant');
      return data as unknown as Merchant;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async updateMerchant(merchantId: string, data: UpdateMerchantDTO): Promise<Merchant> {
    try {
      const { data: merchant, error } = await supabase
        .from('merchants')
        .update(data as any)
        .eq('id', merchantId)
        .select('*')
        .single();

      if (error) throw handleSupabaseError(error);
      if (!merchant) throw new NotFoundError('Merchant');
      return merchant as unknown as Merchant;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getMerchantMembers(merchantId: string): Promise<MerchantMember[]> {
    try {
      const { data, error } = await supabase
        .from('merchant_members')
        .select('*')
        .eq('merchant_id', merchantId)
        .order('created_at', { ascending: true });

      if (error) throw handleSupabaseError(error);
      return (data || []) as unknown as MerchantMember[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getMerchantDashboardMetrics(merchantId: string): Promise<MerchantDashboardMetrics> {
    try {
      const [activitiesRes, registrationsRes, ordersRes] = await Promise.all([
        supabase.from('activities').select('id, activity_date', { count: 'exact' }).eq('merchant_id', merchantId),
        supabase.from('registrations').select('id', { count: 'exact' }).in(
          'activity_id',
          (await supabase.from('activities').select('id').eq('merchant_id', merchantId)).data?.map(a => a.id) || []
        ),
        supabase.from('orders').select('id, amount_cents, status').eq('merchant_id', merchantId),
      ]);

      const activities = activitiesRes.data || [];
      const now = new Date().toISOString();
      const upcoming = activities.filter(a => a.activity_date > now).length;
      const paidOrders = (ordersRes.data || []).filter(o => o.status === 'paid');
      const revenue = paidOrders.reduce((sum, o) => sum + o.amount_cents, 0);

      return {
        activities_total: activitiesRes.count || 0,
        upcoming_activities: upcoming,
        registrations_total: registrationsRes.count || 0,
        paid_orders_total: paidOrders.length,
        revenue_cents: revenue,
      };
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getMerchantActivityMetrics(merchantId: string): Promise<MerchantActivityMetrics[]> {
    try {
      const { data: activities, error } = await supabase
        .from('activities')
        .select('id, title, activity_date, price_cents, review_status')
        .eq('merchant_id', merchantId)
        .order('activity_date', { ascending: false });

      if (error) throw handleSupabaseError(error);
      if (!activities || activities.length === 0) return [];

      const activityIds = activities.map(a => a.id);
      const [regsRes, ordersRes] = await Promise.all([
        supabase.from('registrations').select('activity_id').in('activity_id', activityIds),
        supabase.from('orders').select('activity_id, amount_cents, status').in('activity_id', activityIds).eq('status', 'paid'),
      ]);

      const regCounts: Record<string, number> = {};
      (regsRes.data || []).forEach(r => { regCounts[r.activity_id] = (regCounts[r.activity_id] || 0) + 1; });

      const revByCampaign: Record<string, number> = {};
      (ordersRes.data || []).forEach(o => { revByCampaign[o.activity_id] = (revByCampaign[o.activity_id] || 0) + o.amount_cents; });

      return activities.map(a => ({
        activity_id: a.id,
        title: a.title,
        activity_date: a.activity_date,
        price_cents: a.price_cents,
        review_status: a.review_status,
        registrations_count: regCounts[a.id] || 0,
        revenue_cents: revByCampaign[a.id] || 0,
      }));
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }
}
