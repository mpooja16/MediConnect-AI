import { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import useNotificationStore from '../../store/notificationStore';
import notificationApi from '../../api/notificationApi';
import { formatDistanceToNow } from 'date-fns';

const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { notifications, unreadCount, setNotifications, markAsReadLocally } = useNotificationStore();

  useEffect(() => {
    notificationApi.getMyNotifications({ limit: 10 }).then(({ data }) => {
      setNotifications(data.data.notifications, data.meta.unreadCount);
    });
  }, []);

  const handleOpen = () => setIsOpen((prev) => !prev);

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await notificationApi.markAsRead(notification._id);
      markAsReadLocally(notification._id);
    }
  };

  return (
    <div className="relative">
      <button onClick={handleOpen} className="relative p-2 rounded-full hover:bg-neutral-100">
        <Bell className="w-5 h-5 text-neutral-600" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-danger text-white text-[10px] rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-card-hover border border-neutral-100 max-h-96 overflow-y-auto z-50 animate-fade-in">
          <div className="px-4 py-3 border-b border-neutral-100 font-semibold text-sm text-neutral-900">
            Notifications
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-neutral-400 text-center py-8">No notifications yet</p>
          ) : (
            notifications.map((n) => (
              <button
                key={n._id}
                onClick={() => handleNotificationClick(n)}
                className={`w-full text-left px-4 py-3 border-b border-neutral-50 hover:bg-neutral-50 transition-colors ${
                  !n.isRead ? 'bg-primary-50/40' : ''
                }`}
              >
                <p className="text-sm font-medium text-neutral-900">{n.title}</p>
                <p className="text-xs text-neutral-500 mt-0.5">{n.message}</p>
                <p className="text-[11px] text-neutral-400 mt-1">
                  {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                </p>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;