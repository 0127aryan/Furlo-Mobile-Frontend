import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getUnreadNotificationCount } from '@/api/notifications';
import { subscribeNotifications } from '@/lib/subscribeNotifications';
import { useAuthStore } from '@/store/useAuthStore';

export function useUnreadNotificationCount() {
  const userId = useAuthStore((s) => s.user?.id);
  const [count, setCount] = useState(0);
  const didInitialFetchRef = useRef(false);

  const refresh = useCallback(async () => {
    if (!userId) {
      setCount(0);
      return;
    }
    try {
      const res = await getUnreadNotificationCount();
      setCount(res.unreadCount || 0);
    } catch {
      setCount(0);
    }
  }, [userId]);

  useEffect(() => {
    didInitialFetchRef.current = true;
    void refresh();
    if (!userId) return;

    const unsubscribe = subscribeNotifications(userId, (item) => {
      if (!item.is_read) setCount((prev) => prev + 1);
    });

    const poll = setInterval(refresh, 30000);
    return () => {
      unsubscribe();
      clearInterval(poll);
    };
  }, [userId, refresh]);

  useFocusEffect(
    useCallback(() => {
      if (didInitialFetchRef.current) {
        didInitialFetchRef.current = false;
        return;
      }
      void refresh();
    }, [refresh])
  );

  return { count, refresh };
}
