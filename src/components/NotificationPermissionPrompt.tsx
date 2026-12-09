"use client";
import React, { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { requestNotificationPermission, sendNativeNotification } from '@/lib/pushNotifications';

export default function NotificationPermissionPrompt() {
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      // Check if permission is default (not yet granted or denied)
      if (Notification.permission === 'default') {
        // Show our beautiful custom floating prompt
        const timer = setTimeout(() => {
          setShowPrompt(true);
        }, 1500); // Delay slightly for a smoother entry
        return () => clearTimeout(timer);
      }
    }
  }, []);

  const handleAllow = () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      Notification.requestPermission().then((permission) => {
        console.log('Notification permission status:', permission);
        setShowPrompt(false);
        if (permission === 'granted') {
          // Send a welcome native browser notification immediately
          sendNativeNotification(
            "Notifikasi Aktif! 🎉",
            "Terima kasih telah mengaktifkan notifikasi UINova di perangkat Anda."
          );
        }
      });
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-[#062863] text-white p-5 rounded-[24px] shadow-2xl border border-white/10 animate-in slide-in-from-bottom-5 duration-300">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white shrink-0 mt-0.5 animate-pulse">
          <Bell className="w-5 h-5" />
        </div>
        
        <div className="flex-1 space-y-1.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black tracking-wide uppercase text-white/90">Izin Notifikasi</h4>
            <button 
              onClick={handleDismiss}
              className="text-white/60 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-white/80 leading-relaxed">
            Aktifkan notifikasi untuk menerima info pendaftaran seminar, tiket masuk, dan presensi absensi secara langsung di perangkat Anda.
          </p>
          
          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={handleAllow}
              className="px-4 py-2 bg-white hover:bg-gray-100 text-[#062863] font-extrabold text-[10px] rounded-xl transition-all shadow-md cursor-pointer uppercase tracking-wider"
            >
              Izinkan
            </button>
            <button
              onClick={handleDismiss}
              className="px-3 py-2 text-white/70 hover:text-white font-bold text-[10px] transition-colors cursor-pointer uppercase tracking-wider"
            >
              Nanti Saja
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
