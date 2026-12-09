import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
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

  const fetchNotifications = async () => {
    if (!userId) {
      setNotifications([]);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('notifikasi')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (!error && data) {
        const formatted = data.map((n: any) => ({
          id: n.id,
          type: n.type || n.tipe || 'pengingat',
          title: n.title || n.judul || 'Notifikasi Baru',
          message: n.message || n.pesan || '',
          time: n.time || 'Baru saja',
          isRead: n.is_read || n.dibaca || false,
          isUrgent: n.is_urgent || false,
          showDownload: n.show_download || false,
          showZoomBtn: n.show_zoom || false,
          link: n.link || null
        }));
        setNotifications(formatted);
      } else {
        const localKey = `uinova_notifications_${userId}`;
        const stored = localStorage.getItem(localKey);
        if (stored) {
          setNotifications(JSON.parse(stored));
        } else {
          setNotifications([]);
        }
      }
    } catch (err) {
      setNotifications([]);
    }
  };

  useEffect(() => {
    fetchNotifications();

    const handleUpdate = () => {
      fetchNotifications();
    };
    window.addEventListener('uinova_notifications_update', handleUpdate);
    return () => window.removeEventListener('uinova_notifications_update', handleUpdate);
  }, [userId]);

  // Set up Supabase Realtime Subscription
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`realtime_notifications_${userId}`)
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'notifikasi',
        filter: `user_id=eq.${userId}` 
      }, () => {
        fetchNotifications();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const addNotification = async (notif: Omit<UINovaNotification, 'id' | 'time' | 'isRead'>) => {
    if (!userId) return;
    const newNotif = {
      user_id: userId,
      tipe: notif.type,
      judul: notif.title,
      pesan: notif.message,
      dibaca: false,
      is_read: false,
      is_urgent: notif.isUrgent || false,
      show_download: notif.showDownload || false,
      show_zoom: notif.showZoomBtn || false,
      link: notif.link || null
    };

    try {
      await supabase.from('notifikasi').insert(newNotif);
    } catch (err) {}

    // Update local storage cache
    const localKey = `uinova_notifications_${userId}`;
    const currentStored = localStorage.getItem(localKey);
    const currentList = currentStored ? JSON.parse(currentStored) : [];
    const updated = [
      {
        ...notif,
        id: `notif-${Date.now()}`,
        time: 'Baru saja',
        isRead: false
      },
      ...currentList
    ];
    localStorage.setItem(localKey, JSON.stringify(updated));
    setNotifications(updated);
    window.dispatchEvent(new Event('uinova_notifications_update'));
  };

  const markAllAsRead = async () => {
    if (!userId) return;
    try {
      await supabase
        .from('notifikasi')
        .update({ dibaca: true, is_read: true })
        .eq('user_id', userId);
    } catch (err) {}

    const localKey = `uinova_notifications_${userId}`;
    const currentStored = localStorage.getItem(localKey);
    if (currentStored) {
      const updated = JSON.parse(currentStored).map((n: any) => ({ ...n, isRead: true }));
      localStorage.setItem(localKey, JSON.stringify(updated));
      setNotifications(updated);
    }
    window.dispatchEvent(new Event('uinova_notifications_update'));
  };

  const markAsRead = async (id: string) => {
    if (!userId) return;
    try {
      await supabase
        .from('notifikasi')
        .update({ dibaca: true, is_read: true })
        .eq('id', id);
    } catch (err) {}

    const localKey = `uinova_notifications_${userId}`;
    const currentStored = localStorage.getItem(localKey);
    if (currentStored) {
      const updated = JSON.parse(currentStored).map((n: any) => n.id === id ? { ...n, isRead: true } : n);
      localStorage.setItem(localKey, JSON.stringify(updated));
      setNotifications(updated);
    }
    window.dispatchEvent(new Event('uinova_notifications_update'));
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return {
    notifications,
    unreadCount,
    addNotification,
    markAllAsRead,
    markAsRead
  };
}
