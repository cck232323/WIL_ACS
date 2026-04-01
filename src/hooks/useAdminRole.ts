import { useAuth } from "@/contexts/AuthContext";

const ADMIN_EMAILS = ['jiangmoan14@gmail.com'];

export const useAdminRole = () => {
  const { user, loading } = useAuth();
  
  const isAdmin = user?.user_metadata?.role === 'admin' || 
    (user?.email && ADMIN_EMAILS.includes(user.email));

  return { isAdmin, loading, user };
};
