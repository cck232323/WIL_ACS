import { supabase } from "@/integrations/supabase/client";
import type { Profile, UpdateProfileDTO } from "@/lib/types/entities";
import { NotFoundError, ConflictError, handleSupabaseError } from "@/lib/errors";
import { updateProfileSchema } from "@/lib/validations/schemas";

export class UserService {
  static async getUserProfile(userId: string): Promise<Profile> {
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw handleSupabaseError(error);
      if (profile) return profile as unknown as Profile;
      throw new NotFoundError('User profile');
    } catch (error: any) {
      if (error instanceof NotFoundError) throw error;
      throw handleSupabaseError(error);
    }
  }

  static async getCurrentUserProfile(): Promise<Profile | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      let { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (error) throw handleSupabaseError(error);

      if (!profile) {
        const basePayload = {
          display_name: user.user_metadata?.display_name || 'New User',
          username: user.user_metadata?.username || user.email?.split('@')[0]?.toLowerCase(),
        };

        const { data: newProfile, error: insertError } = await supabase
          .from('profiles')
          .insert({ id: user.id, ...basePayload })
          .select('*')
          .maybeSingle();

        if (insertError) throw handleSupabaseError(insertError);
        return newProfile as unknown as Profile;
      }

      return profile as unknown as Profile;
    } catch (error: any) {
      if (error instanceof NotFoundError) return null;
      throw handleSupabaseError(error);
    }
  }

  static async updateUserProfile(userId: string, data: UpdateProfileDTO): Promise<Profile> {
    const validatedData = updateProfileSchema.parse(data);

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
      if (!profile) throw new NotFoundError('User profile');
      return profile as unknown as Profile;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getUserByUsername(username: string): Promise<Profile | null> {
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('username', username)
        .maybeSingle();
      if (error) throw handleSupabaseError(error);
      return profile as unknown as Profile | null;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async searchUsers(query: string, limit: number = 10): Promise<Profile[]> {
    try {
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url')
        .or(`username.ilike.%${query}%,display_name.ilike.%${query}%`)
        .limit(limit);
      if (error) throw handleSupabaseError(error);
      return (profiles || []) as unknown as Profile[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getUsersBasicInfo(userIds: string[]): Promise<Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url'>[]> {
    if (userIds.length === 0) return [];
    try {
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url')
        .in('id', userIds);
      if (error) throw handleSupabaseError(error);
      return (profiles || []) as unknown as Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url'>[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async isProfileComplete(userId: string): Promise<boolean> {
    try {
      const profile = await this.getUserProfile(userId);
      return !!(profile.display_name && profile.username);
    } catch (error: any) {
      if (error instanceof NotFoundError) return false;
      throw error;
    }
  }

  static async getUserStats(userId: string): Promise<{
    activitiesCreated: number;
    activitiesJoined: number;
    commentsPosted: number;
  }> {
    try {
      const { count: activitiesCreated, error: activitiesError } = await supabase
        .from('activities')
        .select('*', { count: 'exact', head: true })
        .eq('creator_id', userId);
      if (activitiesError) throw handleSupabaseError(activitiesError);

      const { count: activitiesJoined, error: registrationsError } = await supabase
        .from('registrations')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);
      if (registrationsError) throw handleSupabaseError(registrationsError);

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
