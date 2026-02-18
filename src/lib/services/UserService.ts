import { supabase } from "@/integrations/supabase/client";
import type { Profile, UpdateProfileDTO } from "@/lib/types/entities";
import { NotFoundError, ConflictError, handleSupabaseError } from "@/lib/errors";
import { updateProfileSchema } from "@/lib/validations/schemas";

export class UserService {
  /**
   * 获取用户资料
   */
  static async getUserProfile(userId: string): Promise<Profile> {
    try {
      let { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw handleSupabaseError(error);
      if (profile) return profile as Profile;

      try {
        const fallback = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle();
        if (fallback.error) throw handleSupabaseError(fallback.error);
        if (fallback.data) return fallback.data as Profile;
      } catch (fallbackError: any) {
        const message = fallbackError?.message || '';
        if (!message.includes('column') || !message.includes('user_id')) {
          throw fallbackError;
        }
      }

      throw new NotFoundError('User profile');
    } catch (error: any) {
      if (error instanceof NotFoundError) throw error;
      throw handleSupabaseError(error);
    }
  }

  /**
   * 获取当前登录用户的资料
   */
  static async getCurrentUserProfile(): Promise<Profile | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      // 尝试获取用户资料，如果不存在则创建
      let { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (error) {
        throw handleSupabaseError(error);
      }

      if (!profile) {
        try {
          const fallback = await supabase
            .from('profiles')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle();
          if (fallback.error) throw handleSupabaseError(fallback.error);
          if (fallback.data) {
            return fallback.data as Profile;
          }
        } catch (fallbackError: any) {
          const message = fallbackError?.message || '';
          if (!message.includes('column') || !message.includes('user_id')) {
            throw fallbackError;
          }
        }
      }

      // 如果用户资料不存在，创建一个
      if (!profile) {
        let newProfile = null as Profile | null;
        let insertError = null as any;
        const basePayload = {
          display_name: user.user_metadata?.display_name || 'New User',
          username: user.user_metadata?.username || user.email?.split('@')[0]?.toLowerCase(),
        };

        ({ data: newProfile, error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: user.id,
            ...basePayload,
          })
          .select('*')
          .maybeSingle());

        if (insertError) {
          const message = insertError?.message || '';
          if (message.includes('user_id') || message.includes('null value')) {
            ({ data: newProfile, error: insertError } = await supabase
              .from('profiles')
              .insert({
                user_id: user.id,
                ...basePayload,
              })
              .select('*')
              .maybeSingle());
          }
        }

        if (insertError) {
          throw handleSupabaseError(insertError);
        }

        return newProfile as Profile;
      }

      return profile as Profile;
    } catch (error: any) {
      if (error instanceof NotFoundError) return null;
      throw handleSupabaseError(error);
    }
  }

  /**
   * 更新用户资料
   */
  static async updateUserProfile(userId: string, data: UpdateProfileDTO): Promise<Profile> {
    const validatedData = updateProfileSchema.parse(data);

    // 检查用户名是否已被占用（如果提供了新用户名）
    if (validatedData.username) {
      const existingUser = await this.getUserByUsername(validatedData.username);
      if (existingUser && existingUser.id !== userId) {
        throw new ConflictError("Username is already taken");
      }
    }

    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .update(validatedData)
        .eq('id', userId)
        .select('*')
        .maybeSingle();

      if (error) throw handleSupabaseError(error);
      if (!profile) {
        throw new NotFoundError('User profile');
      }
      return profile as Profile;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 通过用户名查找用户
   */
  static async getUserByUsername(username: string): Promise<Profile | null> {
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('username', username)
        .maybeSingle();

      if (error) throw handleSupabaseError(error);
      return profile as Profile | null;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 搜索用户（按显示名称或用户名）
   */
  static async searchUsers(query: string, limit: number = 10): Promise<Profile[]> {
    try {
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url')
        .or(`username.ilike.%${query}%,display_name.ilike.%${query}%`)
        .limit(limit);

      if (error) throw handleSupabaseError(error);
      return profiles as Profile[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 获取多个用户的基本信息
   */
  static async getUsersBasicInfo(userIds: string[]): Promise<Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url'>[]> {
    if (userIds.length === 0) return [];

    try {
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url')
        .in('id', userIds);

      if (error) throw handleSupabaseError(error);
      return profiles as Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url'>[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 检查用户是否已完成资料设置
   */
  static async isProfileComplete(userId: string): Promise<boolean> {
    try {
      const profile = await this.getUserProfile(userId);
      return !!(profile.display_name && profile.username);
    } catch (error: any) {
      if (error instanceof NotFoundError) return false;
      throw error;
    }
  }

  /**
   * 获取用户统计信息
   */
  static async getUserStats(userId: string): Promise<{
    activitiesCreated: number;
    activitiesJoined: number;
    commentsPosted: number;
  }> {
    try {
      // 获取创建的活动数量
      const { count: activitiesCreated, error: activitiesError } = await supabase
        .from('activities')
        .select('*', { count: 'exact', head: true })
        .eq('creator_id', userId);

      if (activitiesError) throw handleSupabaseError(activitiesError);

      // 获取参加的活动数量
      const { count: activitiesJoined, error: registrationsError } = await supabase
        .from('registrations')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      if (registrationsError) throw handleSupabaseError(registrationsError);

      // 获取发表的评论数量
      const { count: commentsPosted, error: commentsError } = await supabase
        .from('comments')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      if (commentsError) throw handleSupabaseError(commentsError);

      return {
        activitiesCreated: activitiesCreated || 0,
        activitiesJoined: activitiesJoined || 0,
        commentsPosted: commentsPosted || 0,
      };
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }
}
