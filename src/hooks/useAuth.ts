import { useStore } from '../store/useStore';
import type { Role } from '../types';

export function useAuth() {
  const user = useStore((s) => s.user);
  const authLoading = useStore((s) => s.authLoading);
  return {
    user,
    authLoading,
    isAdmin:   user?.role === 'admin',
    isStudent: user?.role === 'student',
    isParent:  user?.role === 'parent',
    hasRole:   (...roles: Role[]) => !!user && roles.includes(user.role),
  };
}
