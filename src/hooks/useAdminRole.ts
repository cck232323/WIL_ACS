import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const ADMIN_EMAILS = ['jiangmoan14@gmail.com'];

export const useAdminRole = () => {
  const { user, loading: authLoading } = useAuth();
  const [dbIsAdmin, setDbIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAdmin = async () => {
      if (!user) {
        setDbIsAdmin(false);
        setLoading(false);
        return;
      }

      try {
        const { data } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .eq('role', 'admin')
          .maybeSingle();

        setDbIsAdmin(!!data);
      } catch {
        setDbIsAdmin(false);
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading) {
      checkAdmin();
    }
  }, [user, authLoading]);

  const isAdmin = dbIsAdmin || 
    user?.user_metadata?.role === 'admin' || 
    (user?.email && ADMIN_EMAILS.includes(user.email));

  return { isAdmin, loading: authLoading || loading, user };
};
