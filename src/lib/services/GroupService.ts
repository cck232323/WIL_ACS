import { supabase } from '@/integrations/supabase/client';
import type { Group, CreateGroupDTO, UpdateGroupDTO, GroupMember, GroupPost, CreateGroupPostDTO } from '../types/entities';
import { AppError } from '../errors';

export class GroupService {
  static async createGroup(data: CreateGroupDTO, creatorId: string): Promise<Group> {
    try {
      const { data: group, error } = await supabase
        .from('groups')
        .insert({
          ...data as any,
          creator_id: creatorId,
        })
        .select('*')
        .single();

      if (error) throw error;

      await this.joinGroup(group!.id, creatorId, 'admin');

      return group as unknown as Group;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to create community', error.code);
    }
  }

  static async getGroups(filters: {
    group_type?: string;
    location?: string;
    is_public?: boolean;
    search?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<Group[]> {
    try {
      let query = supabase
        .from('groups')
        .select('*')
        .eq('review_status', 'approved');

      if (filters.group_type) query = query.eq('group_type', filters.group_type);
      if (filters.location) query = query.ilike('location', `%${filters.location}%`);
      if (filters.is_public !== undefined) query = query.eq('is_public', filters.is_public);
      if (filters.search) query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);

      const { data: groups, error } = await query
        .order('created_at', { ascending: false })
        .limit(filters.limit || 20)
        .range(filters.offset || 0, (filters.offset || 0) + (filters.limit || 20) - 1);

      if (error) throw error;

      const groupsWithMemberCount = await Promise.all(
        (groups || []).map(async (group) => {
          const memberCount = await this.getGroupMemberCount(group.id);
          return { ...group, member_count: memberCount };
        })
      );

      return groupsWithMemberCount as unknown as Group[];
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to load communities', error.code);
    }
  }

  static async getGroupById(groupId: string, userId?: string): Promise<Group> {
    try {
      const { data: group, error } = await supabase
        .from('groups')
        .select('*')
        .eq('id', groupId)
        .single();

      if (error) throw error;
      if (!group) throw new Error('Community not found');

      const memberCount = await this.getGroupMemberCount(groupId);
      
      let is_member = false;
      let user_role: 'admin' | 'moderator' | 'member' | undefined;

      if (userId) {
        const membership = await this.getUserMembership(groupId, userId);
        if (membership) {
          is_member = true;
          user_role = membership.role as 'admin' | 'moderator' | 'member';
        }
      }

      return {
        ...group,
        member_count: memberCount,
        is_member,
        user_role,
      } as unknown as Group;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to load community', error.code);
    }
  }

  static async updateGroup(groupId: string, data: UpdateGroupDTO, userId: string): Promise<Group> {
    try {
      const { data: group, error } = await supabase
        .from('groups')
        .update(data as any)
        .eq('id', groupId)
        .eq('creator_id', userId)
        .select('*')
        .single();

      if (error) throw error;
      if (!group) throw new Error('Community not found or access denied');

      return group as unknown as Group;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to update community', error.code);
    }
  }

  static async deleteGroup(groupId: string, userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('groups')
        .delete()
        .eq('id', groupId)
        .eq('creator_id', userId);
      if (error) throw error;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to delete community', error.code);
    }
  }

  static async joinGroup(groupId: string, userId: string, role: 'admin' | 'moderator' | 'member' = 'member'): Promise<void> {
    try {
      const existingMembership = await this.getUserMembership(groupId, userId);
      if (existingMembership) throw new Error('You are already a member of this group');

      const group = await this.getGroupById(groupId);
      if (group.max_members) {
        const memberCount = await this.getGroupMemberCount(groupId);
        if (memberCount >= group.max_members) throw new Error('Community is full');
      }

      const { error } = await supabase
        .from('group_members')
        .insert({ group_id: groupId, user_id: userId, role });
      if (error) throw error;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to join community', error.code);
    }
  }

  static async leaveGroup(groupId: string, userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', userId);
      if (error) throw error;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to leave community', error.code);
    }
  }

  static async getGroupMembers(groupId: string): Promise<GroupMember[]> {
    try {
      const { data: members, error } = await supabase
        .from('group_members')
        .select('*')
        .eq('group_id', groupId)
        .order('joined_at', { ascending: true });
      if (error) throw error;
      return (members || []) as unknown as GroupMember[];
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to load members', error.code);
    }
  }

  static async getGroupMemberCount(groupId: string): Promise<number> {
    try {
      const { count, error } = await supabase
        .from('group_members')
        .select('*', { count: 'exact', head: true })
        .eq('group_id', groupId);
      if (error) throw error;
      return count || 0;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to count members', error.code);
    }
  }

  static async getUserMembership(groupId: string, userId: string): Promise<GroupMember | null> {
    try {
      const { data: membership, error } = await supabase
        .from('group_members')
        .select('*')
        .eq('group_id', groupId)
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw error;
      return membership as unknown as GroupMember | null;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to check membership', error.code);
    }
  }

  static async getUserGroups(userId: string): Promise<Group[]> {
    try {
      const { data: memberships, error } = await supabase
        .from('group_members')
        .select('role, group_id')
        .eq('user_id', userId);

      if (error) throw error;

      if (!memberships || memberships.length === 0) return [];

      const groupIds = memberships.map(m => m.group_id);
      const { data: groups, error: groupsError } = await supabase
        .from('groups')
        .select('*')
        .in('id', groupIds);

      if (groupsError) throw groupsError;

      return (groups || []).map(group => {
        const membership = memberships.find(m => m.group_id === group.id);
        return { ...group, user_role: membership?.role, is_member: true };
      }) as unknown as Group[];
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to load user communities', error.code);
    }
  }

  static async createGroupPost(groupId: string, authorId: string, data: CreateGroupPostDTO): Promise<GroupPost> {
    try {
      const membership = await this.getUserMembership(groupId, authorId);
      if (!membership) throw new Error('Only members can post');

      const { data: post, error } = await supabase
        .from('group_posts')
        .insert({ group_id: groupId, author_id: authorId, ...data as any })
        .select('*')
        .single();

      if (error) throw error;
      return post as unknown as GroupPost;
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to create post', error.code);
    }
  }

  static async getGroupPosts(groupId: string, limit: number = 20, offset: number = 0): Promise<GroupPost[]> {
    try {
      const { data: posts, error } = await supabase
        .from('group_posts')
        .select('*')
        .eq('group_id', groupId)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(limit)
        .range(offset, offset + limit - 1);

      if (error) throw error;
      return (posts || []) as unknown as GroupPost[];
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to load posts', error.code);
    }
  }
}
