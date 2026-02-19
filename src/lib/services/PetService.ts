import { supabase } from '@/integrations/supabase/client';
import type { Pet, CreatePetDTO, UpdatePetDTO } from '../types/entities';
import { AppError } from '../errors';

export class PetService {
  // 创建宠物档案
  static async createPet(data: CreatePetDTO, ownerId: string): Promise<Pet> {
    try {
      const { data: pet, error } = await supabase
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
      return pet as Pet;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to create cause profile', error.code);
    }
  }

  // 获取用户的所有宠物
  static async getUserPets(userId: string): Promise<Pet[]> {
    try {
      const { data: pets, error } = await supabase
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
      return (pets || []) as Pet[];
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to load cause profiles', error.code);
    }
  }

  // 根据ID获取宠物详情
  static async getPetById(petId: string): Promise<Pet> {
    try {
      const { data: pet, error } = await supabase
        .from('pets')
        .select(`
          *,
          profiles:owner_id (
            display_name,
            username
          )
        `)
        .eq('id', petId)
        .single();

      if (error) throw error;
      if (!pet) throw new Error('Cause profile not found');
      
      return pet as Pet;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to load cause profile', error.code);
    }
  }

  // 更新宠物信息
  static async updatePet(petId: string, data: UpdatePetDTO, userId: string): Promise<Pet> {
    try {
      const { data: pet, error } = await supabase
        .from('pets')
        .update(data)
        .eq('id', petId)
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
      if (!pet) throw new Error('Cause profile not found or access denied');
      
      return pet as Pet;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to update cause profile', error.code);
    }
  }

  // 删除宠物档案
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

  // 搜索宠物（可根据品种、大小等筛选）- 使用公开视图保护隐私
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

      const { data: pets, error } = await query
        .order('created_at', { ascending: false })
        .limit(filters.limit || 20)
        .range(filters.offset || 0, (filters.offset || 0) + (filters.limit || 20) - 1);

      if (error) throw error;
      return (pets || []) as Partial<Pet>[];
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to search cause profiles', error.code);
    }
  }

  // 获取兼容的宠物（可用于活动匹配）- 使用公开视图保护隐私
  static async getCompatiblePets(targetPet: Pet): Promise<Partial<Pet>[]> {
    try {
      let query = supabase
        .from('pets_public')
        .select('*')
        .neq('id', targetPet.id);

      // 根据宠物友好性进行筛选
      if (targetPet.is_friendly_with_dogs === false) {
        query = query.eq('is_friendly_with_dogs', true);
      }

      // 可以添加更多兼容性逻辑
      const { data: pets, error } = await query
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      return (pets || []) as Partial<Pet>[];
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to load compatibility profiles', error.code);
    }
  }
}
