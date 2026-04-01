import { supabase } from '@/integrations/supabase/client';
import type { Group, CreateGroupDTO, UpdateGroupDTO, GroupMember, GroupPost, CreateGroupPostDTO, UpdateGroupPostDTO } from '../types/entities';
import { AppError } from '../errors';

export class GroupService {
  // 创建群组
  static async createGroup(data: CreateGroupDTO, creatorId: string): Promise<Group> {
    try {
      const { data: group, error } = await supabase
        .from('groups')
        .insert({
          ...data,
          creator_id: creatorId,
        })
        .select(`
          *,
          profiles:creator_id (
            display_name,
            username
          )
        `)
        .single();

      if (error) throw error;

      // 自动将创建者添加为管理员
      await this.joinGroup(group.id, creatorId, 'admin');

      return group as Group;
    } catch (error: any) {
      throw new AppError(error.message || '创建群组失败', error.code);
    }
  }

  // 获取群组列表
  static async getGroups(filters: {
    group_type?: string;
    location?: string;
    is_public?: boolean;
    search?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<Group[]> {
    try {
      let query = (supabase
        .from('groups') as any)
        .select(`
          *,
          profiles:creator_id (
            display_name,
            username
          )
        `)
        .eq('review_status', 'approved');

      if (filters.group_type) {
        query = query.eq('group_type', filters.group_type);
      }

      if (filters.location) {
        query = query.ilike('location', `%${filters.location}%`);
      }

      if (filters.is_public !== undefined) {
        query = query.eq('is_public', filters.is_public);
      }

      if (filters.search) {
        query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
      }

      const { data: groups, error } = await query
        .order('created_at', { ascending: false })
        .limit(filters.limit || 20)
        .range(filters.offset || 0, (filters.offset || 0) + (filters.limit || 20) - 1);

      if (error) throw error;

      // 获取每个群组的成员数量
      const groupsWithMemberCount = await Promise.all(
        (groups || []).map(async (group) => {
          const memberCount = await this.getGroupMemberCount(group.id);
          return { ...group, member_count: memberCount };
        })
      );

      return groupsWithMemberCount as Group[];
    } catch (error: any) {
      throw new AppError(error.message || '获取群组列表失败', error.code);
    }
  }

  // 根据ID获取群组详情
  static async getGroupById(groupId: string, userId?: string): Promise<Group> {
    try {
      const { data: group, error } = await supabase
        .from('groups')
        .select(`
          *,
          profiles:creator_id (
            display_name,
            username
          )
        `)
        .eq('id', groupId)
        .single();

      if (error) throw error;
      if (!group) throw new Error('群组不存在');

      // 获取成员数量
      const memberCount = await this.getGroupMemberCount(groupId);
      
      // 如果提供了用户ID，检查用户是否为成员以及角色
      let is_member = false;
      let user_role: 'admin' | 'moderator' | 'member' | undefined;

      if (userId) {
        const membership = await this.getUserMembership(groupId, userId);
        if (membership) {
          is_member = true;
          user_role = membership.role;
        }
      }

      return {
        ...group,
        member_count: memberCount,
        is_member,
        user_role,
      } as Group;
    } catch (error: any) {
      throw new AppError(error.message || '获取群组详情失败', error.code);
    }
  }

  // 更新群组信息
  static async updateGroup(groupId: string, data: UpdateGroupDTO, userId: string): Promise<Group> {
    try {
      const { data: group, error } = await supabase
        .from('groups')
        .update(data)
        .eq('id', groupId)
        .eq('creator_id', userId)
        .select(`
          *,
          profiles:creator_id (
            display_name,
            username
          )
        `)
        .single();

      if (error) throw error;
      if (!group) throw new Error('群组不存在或无权限修改');

      return group as Group;
    } catch (error: any) {
      throw new AppError(error.message || '更新群组信息失败', error.code);
    }
  }

  // 删除群组
  static async deleteGroup(groupId: string, userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('groups')
        .delete()
        .eq('id', groupId)
        .eq('creator_id', userId);

      if (error) throw error;
    } catch (error: any) {
      throw new AppError(error.message || '删除群组失败', error.code);
    }
  }

  // 加入群组
  static async joinGroup(groupId: string, userId: string, role: 'admin' | 'moderator' | 'member' = 'member'): Promise<void> {
    try {
      // 检查用户是否已经是成员
      const existingMembership = await this.getUserMembership(groupId, userId);
      if (existingMembership) {
        throw new Error('You are already a member of this group');
      }

      // 检查群组是否存在和是否已满
      const group = await this.getGroupById(groupId);
      
      if (group.max_members) {
        const memberCount = await this.getGroupMemberCount(groupId);
        if (memberCount >= group.max_members) {
          throw new Error('群组已满');
        }
      }

      const { error } = await supabase
        .from('group_members')
        .insert({
          group_id: groupId,
          user_id: userId,
          role: role,
        });

      if (error) throw error;
    } catch (error: any) {
      throw new AppError(error.message || '加入群组失败', error.code);
    }
  }

  // 离开群组
  static async leaveGroup(groupId: string, userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', userId);

      if (error) throw error;
    } catch (error: any) {
      throw new AppError(error.message || '离开群组失败', error.code);
    }
  }

  // 获取群组成员
  static async getGroupMembers(groupId: string): Promise<GroupMember[]> {
    try {
      const { data: members, error } = await supabase
        .from('group_members')
        .select(`
          *,
          profiles:user_id (
            display_name,
            username,
            avatar_url
          )
        `)
        .eq('group_id', groupId)
        .order('joined_at', { ascending: true });

      if (error) throw error;
      return (members || []) as GroupMember[];
    } catch (error: any) {
      throw new AppError(error.message || '获取群组成员失败', error.code);
    }
  }

  // 获取群组成员数量
  static async getGroupMemberCount(groupId: string): Promise<number> {
    try {
      const { count, error } = await supabase
        .from('group_members')
        .select('*', { count: 'exact', head: true })
        .eq('group_id', groupId);

      if (error) throw error;
      return count || 0;
    } catch (error: any) {
      throw new AppError(error.message || '获取成员数量失败', error.code);
    }
  }

  // 获取用户在群组中的成员身份
  static async getUserMembership(groupId: string, userId: string): Promise<GroupMember | null> {
    try {
      const { data: membership, error } = await supabase
        .from('group_members')
        .select('*')
        .eq('group_id', groupId)
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw error;
      return membership as GroupMember | null;
    } catch (error: any) {
      throw new AppError(error.message || '获取成员身份失败', error.code);
    }
  }

  // 获取用户加入的群组
  static async getUserGroups(userId: string): Promise<Group[]> {
    try {
      const { data: memberships, error } = await supabase
        .from('group_members')
        .select(`
          role,
          groups:group_id (
            *,
            profiles:creator_id (
              display_name,
              username
            )
          )
        `)
        .eq('user_id', userId);

      if (error) throw error;

      const groups = (memberships || []).map(membership => ({
        ...membership.groups,
        user_role: membership.role,
        is_member: true,
      }));

      return groups as Group[];
    } catch (error: any) {
      throw new AppError(error.message || '获取用户群组失败', error.code);
    }
  }

  // 创建群组帖子
  static async createGroupPost(groupId: string, authorId: string, data: CreateGroupPostDTO): Promise<GroupPost> {
    try {
      // 检查用户是否为群组成员
      const membership = await this.getUserMembership(groupId, authorId);
      if (!membership) {
        throw new Error('只有群组成员才能发帖');
      }

      const { data: post, error } = await supabase
        .from('group_posts')
        .insert({
          group_id: groupId,
          author_id: authorId,
          ...data,
        })
        .select(`
          *,
          profiles:author_id (
            display_name,
            username,
            avatar_url
          )
        `)
        .single();

      if (error) throw error;
      return post as GroupPost;
    } catch (error: any) {
      throw new AppError(error.message || '创建帖子失败', error.code);
    }
  }

  // 获取群组帖子
  static async getGroupPosts(groupId: string, limit: number = 20, offset: number = 0): Promise<GroupPost[]> {
    try {
      const { data: posts, error } = await supabase
        .from('group_posts')
        .select(`
          *,
          profiles:author_id (
            display_name,
            username,
            avatar_url
          )
        `)
        .eq('group_id', groupId)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(limit)
        .range(offset, offset + limit - 1);

      if (error) throw error;
      return (posts || []) as GroupPost[];
    } catch (error: any) {
      throw new AppError(error.message || '获取群组帖子失败', error.code);
    }
  }
}