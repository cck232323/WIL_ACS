import { useAuth } from "@/contexts/AuthContext";

export const useAdminRole = () => {
  const { user, loading } = useAuth();
  
  const isAdmin = user?.user_metadata?.role === 'admin';

  return { isAdmin, loading, user };
};
