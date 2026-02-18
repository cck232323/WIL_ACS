import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const NotificationTest = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const createTestNotification = async () => {
    if (!user) {
      toast({
        title: "Error",
        description: "Please sign in to test notifications",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('notifications')
        .insert({
          user_id: user.id,
          type: 'activity_comment',
          title: 'Test Notification',
          message: 'This is a test notification to verify the system works',
          related_id: 'test-id',
          related_type: 'comment',
          data: {
            activity_id: 'test-activity',
            comment_id: 'test-comment',
            commenter_name: 'Test User'
          }
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Test notification created! Check your notification bell.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Button 
        onClick={createTestNotification}
        variant="outline"
        size="sm"
        className="bg-white shadow-lg"
      >
        Test Notification
      </Button>
    </div>
  );
};

export default NotificationTest;