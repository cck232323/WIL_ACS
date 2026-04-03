import { supabase } from '@/integrations/supabase/client';
import type {
  CauseProfile,
  CreateCauseProfileDTO,
  UpdateCauseProfileDTO,
} from '../types/entities';
import { AppError } from '../errors';

export class CauseProfileService {
  // Create cause profile (stored in legacy `pets` table)
  static async createCauseProfile(data: CreateCauseProfileDTO, ownerId: string): Promise<CauseProfile> {
    try {
      const { data: causeProfile, error } = await supabase
        .from('pets')
        .insert({
          ...data,
          owner_id: ownerId,
        })
        .select(`
          *,
          profiles:owner_id (
            display_name,
            username
          )
        `)
        .single();

      if (error) throw error;
      return causeProfile as CauseProfile;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to create cause profile', error.code);
    }
  }

  // Get all cause profiles for a user
  static async getUserCauseProfiles(userId: string): Promise<CauseProfile[]> {
    try {
      const { data: causeProfiles, error } = await supabase
        .from('pets')
        .select(`
          *,
          profiles:owner_id (
            display_name,
            username
          )
        `)
        .eq('owner_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (causeProfiles || []) as CauseProfile[];
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to load cause profiles', error.code);
    }
  }

  // Get cause profile by ID
  static async getCauseProfileById(causeProfileId: string): Promise<CauseProfile> {
    try {
      const { data: causeProfile, error } = await supabase
        .from('pets')
        .select(`
          *,
          profiles:owner_id (
            display_name,
            username
          )
        `)
        .eq('id', causeProfileId)
        .single();

      if (error) throw error;
      if (!causeProfile) throw new Error('Cause profile not found');
      
      return causeProfile as CauseProfile;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to load cause profile', error.code);
    }
  }

  // Update cause profile
  static async updateCauseProfile(
    causeProfileId: string,
    data: UpdateCauseProfileDTO,
    userId: string
  ): Promise<CauseProfile> {
    try {
      const { data: causeProfile, error } = await supabase
        .from('pets')
        .update(data)
        .eq('id', causeProfileId)
        .eq('owner_id', userId)
        .select(`
          *,
          profiles:owner_id (
            display_name,
            username
          )
        `)
        .single();

      if (error) throw error;
      if (!causeProfile) throw new Error('Cause profile not found or access denied');
      
      return causeProfile as CauseProfile;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to update cause profile', error.code);
    }
  }

  // Delete cause profile
  static async deleteCauseProfile(causeProfileId: string, userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('pets')
        .delete()
        .eq('id', causeProfileId)
        .eq('owner_id', userId);

      if (error) throw error;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to delete cause profile', error.code);
    }
  }

  // Search cause profiles via public view (privacy-safe)
  static async searchCauseProfiles(filters: {
    breed?: string;
    size_category?: string;
    location?: string;
    vaccination_status?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<Partial<CauseProfile>[]> {
    try {
      let query = supabase
        .from('pets_public')
        .select('*');

      if (filters.breed) {
        query = query.ilike('breed', `%${filters.breed}%`);
      }

      if (filters.size_category) {
        query = query.eq('size_category', filters.size_category);
      }

      if (filters.vaccination_status) {
        query = query.eq('vaccination_status', filters.vaccination_status);
      }

      const { data: causeProfiles, error } = await query
        .order('created_at', { ascending: false })
        .limit(filters.limit || 20)
        .range(filters.offset || 0, (filters.offset || 0) + (filters.limit || 20) - 1);

      if (error) throw error;
      return (causeProfiles || []) as Partial<CauseProfile>[];
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to search cause profiles', error.code);
    }
  }

  // Get compatible cause profiles for matching
  static async getCompatibleCauseProfiles(
    targetCauseProfile: CauseProfile
  ): Promise<Partial<CauseProfile>[]> {
    try {
      let query = supabase
        .from('pets_public')
        .select('*')
        .neq('id', targetCauseProfile.id);

      if (targetCauseProfile.is_friendly_with_dogs === false) {
        query = query.eq('is_friendly_with_dogs', true);
      }

      const { data: causeProfiles, error } = await query
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      return (causeProfiles || []) as Partial<CauseProfile>[];
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to load compatibility profiles', error.code);
    }
  }
}
