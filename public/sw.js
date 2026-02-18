// Service Worker for Web Push Notifications
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || 'Petamant Notification';
  const options = {
    body: data.message || data.body || 'You have a new notification',
    icon: '/petamant-logo.png',
    badge: '/petamant-logo.png',
    data: data.data || {},
    tag: data.tag || 'default',
    requireInteraction: data.priority === 'high',
    vibrate: [200, 100, 200],
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  const data = event.notification.data;
  let url = '/';
  
  if (data.related_type === 'comment' && data.activity_id) {
    url = `/activities/${data.activity_id}`;
  } else if (data.related_type === 'activity') {
    url = `/activities/${data.related_id}`;
  }

  event.waitUntil(
    clients.openWindow(url)
  );
});
