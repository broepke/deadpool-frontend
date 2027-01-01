import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { adminApi } from '../../api/services/admin';

// One lookup per signed-in user, shared by every component that asks
const lookups = new Map<string, Promise<boolean>>();

const lookUpAdmin = (userId: string, idToken: string) => {
  let lookup = lookups.get(userId);
  if (!lookup) {
    lookup = adminApi.isAdmin(idToken).catch(() => {
      lookups.delete(userId); // try again next time
      return false;
    });
    lookups.set(userId, lookup);
  }
  return lookup;
};

/**
 * Whether to show admin features. This only controls what is displayed; the
 * API makes its own check.
 */
export const useAdmin = () => {
  const { user } = useAuth();
  const userId = user?.profile.sub;
  const idToken = user?.id_token;
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    if (!userId || !idToken) return;
    let isCurrent = true;
    lookUpAdmin(userId, idToken).then((result) => {
      if (isCurrent) setIsAdmin(result);
    });
    return () => {
      isCurrent = false;
    };
  }, [userId, idToken]);

  /** isAdmin is null until known */
  return { isAdmin, idToken: idToken ?? '' };
};
