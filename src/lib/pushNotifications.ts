export function requestNotificationPermission() {
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        console.log('Notification permission status:', permission);
      });
    }
  }
}

export function sendNativeNotification(title: string, body: string, iconUrl?: string) {
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'granted') {
      try {
        const options: NotificationOptions = {
          body: body,
          icon: iconUrl || 'https://layanan-fst.uinjakarta.id/vendor/adminlte/dist/img/ic_logo_web_pelayanan_prodi_ti.png',
          badge: 'https://layanan-fst.uinjakarta.id/vendor/adminlte/dist/img/ic_logo_web_pelayanan_prodi_ti.png',
          silent: false
        };
        new Notification(title, options);
      } catch (err) {
        console.warn('Native notification failed to trigger:', err);
      }
    }
  }
}
