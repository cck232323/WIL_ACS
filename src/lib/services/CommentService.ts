import { supabase } from "@/integrations/supabase/client";
import type { Comment, CreateCommentDTO } from "@/lib/types/entities";
import { NotFoundError, ForbiddenError, handleSupabaseError } from "@/lib/errors";
import { createCommentSchema, updateCommentSchema } from "@/lib/validations/schemas";
import { ActivityService } from "./ActivityService";

export class CommentService {
  static async createComment(activityId: string, userId: string, data: CreateCommentDTO): Promise<Comment> {
    const validatedData = createCommentSchema.parse(data);
    await ActivityService.getActivityById(activityId);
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
        .select('*')
        .single();

      if (error) throw handleSupabaseError(error);
      return comment as unknown as Comment;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getActivityComments(activityId: string): Promise<Comment[]> {
    try {
      const { data: comments, error } = await supabase
        .from('comments')
        .select('*')
        .eq('activity_id', activityId)
        .order('created_at', { ascending: true });

      if (error) throw handleSupabaseError(error);
      return this.organizeCommentsHierarchy((comments || []) as unknown as Comment[]);
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async getCommentById(id: string): Promise<Comment> {
    try {
      const { data: comment, error } = await supabase
        .from('comments')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') throw new NotFoundError('Comment');
        throw handleSupabaseError(error);
      }
      return comment as unknown as Comment;
    } catch (error: any) {
      if (error instanceof NotFoundError) throw error;
      throw handleSupabaseError(error);
    }
  }

  static async updateComment(id: string, userId: string, content: string): Promise<Comment> {
    const validatedData = updateCommentSchema.parse({ content });
    const existingComment = await this.getCommentById(id);
    if (existingComment.user_id !== userId) {
      throw new ForbiddenError("You can only update your own comments");
    }

    try {
      const { data: comment, error } = await supabase
        .from('comments')
        .update({ content: validatedData.content })
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw handleSupabaseError(error);
      return comment as unknown as Comment;
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }

  static async deleteComment(id: string, userId: string): Promise<void> {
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

  private static organizeCommentsHierarchy(comments: Comment[]): Comment[] {
    const commentsMap = new Map<string, Comment>();
    const rootComments: Comment[] = [];

    comments.forEach((comment) => {
      comment.replies = [];
      commentsMap.set(comment.id, comment);
    });

    comments.forEach((comment) => {
      if (comment.parent_comment_id === null) {
        rootComments.push(comment);
      } else {
        const parent = commentsMap.get(comment.parent_comment_id);
        if (parent) {
          parent.replies!.push(comment);
        }
      }
    });

    return rootComments;
  }

  static async getUserComments(userId: string): Promise<Comment[]> {
    try {
      const { data: comments, error } = await supabase
        .from('comments')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw handleSupabaseError(error);
      return (comments || []) as unknown as Comment[];
    } catch (error: any) {
      throw handleSupabaseError(error);
    }
  }
}
