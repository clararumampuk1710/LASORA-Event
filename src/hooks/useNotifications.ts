import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';

export interface UINovaNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  time: string;
  isRead: boolean;
  isUrgent?: boolean;
  showDownload?: boolean;
  showZoomBtn?: boolean;
  link?: string | null;
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<UINovaNotification[]>([]);
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const fetchNotifications = useCallback(async () => {
    if (!userId) {
      setNotifications([]);
      return;
    }
    try {
      const response = await fetch('/api/notifikasi');
      if (!response.ok) {
        setNotifications([]);
        return;
      }
      const payload: unknown = await response.json().catch(() => null);
      const data =
        typeof payload === 'object' && payload !== null && 'data' in payload && Array.isArray(payload.data)
          ? payload.data
          : [];

      const formatted: UINovaNotification[] = data.map((n: Record<string, unknown>) => ({
        id: String(n.id ?? ''),
        type: String(n.type ?? n.tipe ?? 'pengingat'),
        title: String(n.title ?? n.judul ?? 'Notifikasi Baru'),
        message: String(n.message ?? n.pesan ?? ''),
        time: n.created_at
          ? new Date(String(n.created_at)).toLocaleString('id-ID', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'Baru saja',
        isRead: Boolean(n.is_read ?? n.dibaca ?? false),
        isUrgent: Boolean(n.is_urgent ?? false),
        showDownload: Boolean(n.show_download ?? false),
        showZoomBtn: Boolean(n.show_zoom ?? false),
        link: typeof n.link === 'string' ? n.link : null,
      }));
      setNotifications(formatted);
    } catch {
      setNotifications([]);
    }
  }, [userId]);

  useEffect(() => {
    fetchNotifications();

    const handleUpdate = () => {
      fetchNotifications();
    };
    window.addEventListener('uinova_notifications_update', handleUpdate);

    const intervalId = userId ? setInterval(fetchNotifications, 15000) : null;

    return () => {
      window.removeEventListener('uinova_notifications_update', handleUpdate);
      if (intervalId) clearInterval(intervalId);
    };
  }, [userId, fetchNotifications]);

  const addNotification = async (notif: Omit<UINovaNotification, 'id' | 'time' | 'isRead'>) => {
    if (!userId) return;
    try {
      await fetch('/api/notifikasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          tipe: notif.type,
          judul: notif.title,
          pesan: notif.message,
          link: notif.link || null,
        }),
      });
    } catch {}

    await fetchNotifications();
    window.dispatchEvent(new Event('uinova_notifications_update'));
  };

  const markAllAsRead = async () => {
    if (!userId) return;
    try {
      await fetch('/api/notifikasi', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true }),
      });
    } catch {}

    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    window.dispatchEvent(new Event('uinova_notifications_update'));
  };

  const markAsRead = async (id: string) => {
    if (!userId) return;
    try {
      await fetch('/api/notifikasi', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
    } catch {}

    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    window.dispatchEvent(new Event('uinova_notifications_update'));
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return {
    notifications,
    unreadCount,
    addNotification,
    markAllAsRead,
    markAsRead,
  };
}
