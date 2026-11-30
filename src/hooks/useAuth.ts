import { useStore } from '../store/useStore';
import type { Role } from '../types';

export function useAuth() {
  const user = useStore((s) => s.user);
  const authLoading = useStore((s) => s.authLoading);
  const isApproved = user?.approvalStatus === 'approved' && user?.emailVerified === true;

  return {
    user,
    authLoading,
    isApproved,
    isAdmin:   isApproved && user?.role === 'admin',
    isStudent: isApproved && user?.role === 'student',
    isParent:  isApproved && user?.role === 'parent',
    hasRole:   (...roles: Role[]) => isApproved && !!user && roles.includes(user.role),
  };
}
