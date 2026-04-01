import { supabase } from '@/integrations/supabase/client';
import type { Pet, CreatePetDTO, UpdatePetDTO } from '../types/entities';
import { AppError } from '../errors';

export class PetService {
  static async createPet(data: CreatePetDTO, ownerId: string): Promise<Pet> {
    try {
      const { data: pet, error } = await supabase
        .from('pets')
        .insert({ ...data as any, owner_id: ownerId })
        .select('*')
        .single();
      if (error) throw error;
      return pet as unknown as Pet;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to create cause profile', error.code);
    }
  }

  static async getUserPets(userId: string): Promise<Pet[]> {
    try {
      const { data: pets, error } = await supabase
        .from('pets')
        .select('*')
        .eq('owner_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (pets || []) as unknown as Pet[];
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to load cause profiles', error.code);
    }
  }

  static async getPetById(petId: string): Promise<Pet> {
    try {
      const { data: pet, error } = await supabase
        .from('pets')
        .select('*')
        .eq('id', petId)
        .single();
      if (error) throw error;
      if (!pet) throw new Error('Cause profile not found');
      return pet as unknown as Pet;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to load cause profile', error.code);
    }
  }

  static async updatePet(petId: string, data: UpdatePetDTO, userId: string): Promise<Pet> {
    try {
      const { data: pet, error } = await supabase
        .from('pets')
        .update(data as any)
        .eq('id', petId)
        .eq('owner_id', userId)
        .select('*')
        .single();
      if (error) throw error;
      if (!pet) throw new Error('Cause profile not found or access denied');
      return pet as unknown as Pet;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to update cause profile', error.code);
    }
  }

  static async deletePet(petId: string, userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('pets')
        .delete()
        .eq('id', petId)
        .eq('owner_id', userId);
      if (error) throw error;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to delete cause profile', error.code);
    }
  }

  static async searchPets(filters: {
    breed?: string;
    size_category?: string;
    location?: string;
    vaccination_status?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<Partial<Pet>[]> {
    try {
      let query = supabase
        .from('pets')
        .select('id, name, breed, age_years, age_months, gender, size_category, personality_traits, vaccination_status, is_friendly_with_dogs, is_friendly_with_cats, is_friendly_with_children, avatar_url, created_at');

      if (filters.breed) query = query.ilike('breed', `%${filters.breed}%`);
      if (filters.size_category) query = query.eq('size_category', filters.size_category);
      if (filters.vaccination_status) query = query.eq('vaccination_status', filters.vaccination_status);

      const { data: pets, error } = await query
        .order('created_at', { ascending: false })
        .limit(filters.limit || 20)
        .range(filters.offset || 0, (filters.offset || 0) + (filters.limit || 20) - 1);

      if (error) throw error;
      return (pets || []) as unknown as Partial<Pet>[];
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to search cause profiles', error.code);
    }
  }

  static async getCompatiblePets(targetPet: Pet): Promise<Partial<Pet>[]> {
    try {
      let query = supabase
        .from('pets')
        .select('id, name, breed, age_years, age_months, gender, size_category, personality_traits, vaccination_status, is_friendly_with_dogs, is_friendly_with_cats, is_friendly_with_children, avatar_url, created_at')
        .neq('id', targetPet.id);

      if (targetPet.is_friendly_with_dogs === false) {
        query = query.eq('is_friendly_with_dogs', true);
      }

      const { data: pets, error } = await query
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      return (pets || []) as unknown as Partial<Pet>[];
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to load compatibility profiles', error.code);
    }
  }
}
