import { supabase } from "@/integrations/supabase/client";
import type { Comment, CreateCommentDTO } from "@/lib/types/entities";
import { NotFoundError, ForbiddenError, handleSupabaseError } from "@/lib/errors";
import { createCommentSchema, updateCommentSchema } from "@/lib/validations/schemas";
import { ActivityService } from "./ActivityService";

export class CommentService {
  /**
   * 创建评论
   */
  static async createComment(
    activityId: string,
    userId: string,
    data: CreateCommentDTO
  ): Promise<Comment> {
    const validatedData = createCommentSchema.parse(data);

    // 检查活动是否存在
    await ActivityService.getActivityById(activityId);

    // 如果是回复评论，检查父评论是否存在
    if (validatedData.parent_comment_id) {
      await this.getCommentById(validatedData.parent_comment_id);
    }

    try {
      const { data: comment, error } = await supabase
        .from('comments')
        .insert({
          activity_id: activityId,
          user_id: userId,
          content: validatedData.content,
          parent_comment_id: validatedData.parent_comment_id || null,
        })
        .select(`
          *,
          profiles!user_id (display_name, username, avatar_url)
        `)
        .single();

      if (error) throw handleSupabaseError(error);
      return comment as Comment;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 获取活动的所有评论（包括嵌套回复）
   */
  static async getActivityComments(activityId: string): Promise<Comment[]> {
    try {
      const { data: comments, error } = await supabase
        .from('comments')
        .select(`
          *,
          profiles!user_id (display_name, username, avatar_url)
        `)
        .eq('activity_id', activityId)
        .order('created_at', { ascending: true });

      if (error) throw handleSupabaseError(error);

      // 组织评论为嵌套结构
      return this.organizeCommentsHierarchy(comments as Comment[]);
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 获取单个评论
   */
  static async getCommentById(id: string): Promise<Comment> {
    try {
      const { data: comment, error } = await supabase
        .from('comments')
        .select(`
          *,
          profiles!user_id (display_name, username, avatar_url)
        `)
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          throw new NotFoundError('Comment');
        }
        throw handleSupabaseError(error);
      }

      return comment as Comment;
    } catch (error: any) {
      if (error instanceof NotFoundError) throw error;
      throw handleSupabaseError(error);
    }
  }

  /**
   * 更新评论
   */
  static async updateComment(id: string, userId: string, content: string): Promise<Comment> {
    const validatedData = updateCommentSchema.parse({ content });

    // 检查评论是否存在且用户有权限更新
    const existingComment = await this.getCommentById(id);
    if (existingComment.user_id !== userId) {
      throw new ForbiddenError("You can only update your own comments");
    }

    try {
      const { data: comment, error } = await supabase
        .from('comments')
        .update({ content: validatedData.content })
        .eq('id', id)
        .select(`
          *,
          profiles!user_id (display_name, username, avatar_url)
        `)
        .single();

      if (error) throw handleSupabaseError(error);
      return comment as Comment;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 删除评论
   */
  static async deleteComment(id: string, userId: string): Promise<void> {
    // 检查评论是否存在且用户有权限删除
    const existingComment = await this.getCommentById(id);
    if (existingComment.user_id !== userId) {
      throw new ForbiddenError("You can only delete your own comments");
    }

    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', id);

      if (error) throw handleSupabaseError(error);
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  /**
   * 组织评论为嵌套层次结构
   */
  private static organizeCommentsHierarchy(comments: Comment[]): Comment[] {
    const commentsMap = new Map<string, Comment>();
    const rootComments: Comment[] = [];

    // 首先将所有评论放入 Map，并初始化 replies 数组
    comments.forEach((comment) => {
      comment.replies = [];
      commentsMap.set(comment.id, comment);
    });

    // 然后组织层次结构
    comments.forEach((comment) => {
      if (comment.parent_comment_id === null) {
        // 这是根评论
        rootComments.push(comment);
      } else {
        // 这是回复，找到父评论并添加到其 replies 中
        const parent = commentsMap.get(comment.parent_comment_id);
        if (parent) {
          parent.replies!.push(comment);
        }
      }
    });

    return rootComments;
  }

  /**
   * 获取用户的所有评论
   */
  static async getUserComments(userId: string): Promise<Comment[]> {
    try {
      const { data: comments, error } = await supabase
        .from('comments')
        .select(`
          *,
          profiles!user_id (display_name, username, avatar_url)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw handleSupabaseError(error);
      return comments as Comment[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }
}