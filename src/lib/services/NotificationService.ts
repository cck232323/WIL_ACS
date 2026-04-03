import { supabase } from '@/integrations/supabase/client';

let notificationChannelSequence = 0;

const createNotificationChannelName = (userId: string) => {
  const uniqueSuffix = globalThis.crypto?.randomUUID?.()
    ?? `${Date.now()}-${++notificationChannelSequence}-${Math.random().toString(36).slice(2)}`;

  return `notifications-${userId}-${uniqueSuffix}`;
};

export interface Notification {
  id: string;
  user_id: string;
  type: 'activity_comment' | 'comment_reply' | 'activity_registration';
  title: string;
  message: string;
  related_id?: string;
  related_type?: string;
  read_at?: string;
  created_at: string;
  data?: Record<string, any>;
}

export class NotificationService {
  static async getUserNotifications(userId: string): Promise<Notification[]> {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []) as unknown as Notification[];
  }

  static async getUnreadCount(userId: string): Promise<number> {
    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .is('read_at', null);

    if (error) throw error;
    return count || 0;
  }

  static async markAsRead(notificationId: string): Promise<void> {
    const { error } = await supabase
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', notificationId);
    if (error) throw error;
  }

  static async markAllAsRead(userId: string): Promise<void> {
    const { error } = await supabase
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', userId)
      .is('read_at', null);
    if (error) throw error;
  }

  static async deleteNotification(notificationId: string): Promise<void> {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId);
    if (error) throw error;
  }

  static subscribeToNotifications(
    userId: string,
    onNotification: (notification: Notification) => void
  ) {
    const channelName = createNotificationChannelName(userId);

    return supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          onNotification(payload.new as Notification);
        }
      )
      .subscribe();
  }
}
