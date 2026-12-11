import { useState, useRef, useEffect, useId } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAppData } from '../context/AppDataContext';
import { NOTIFICATION_TYPE_META } from '../utils/notifications';
import './NotificationBell.css';

export function NotificationBell({ variant = 'navbar' }) {
  const {
    currentUser,
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
  } = useAppData();
  const navigate = useNavigate();
  const location = useLocation();
  const panelId = useId();
  const wrapperRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen]);

  if (!currentUser) return null;

  const recentNotifications = notifications.slice(0, 7);
  const badgeText = unreadNotificationsCount > 99 ? '99+' : String(unreadNotificationsCount);

  const handleNotificationClick = (item) => {
    if (!item.read) {
      markNotificationAsRead(item.id);
    }
    setIsOpen(false);
    navigate(item.targetUrl || '/');
  };

  return (
    <div
      ref={wrapperRef}
      className={
        variant === 'floating' ? 'floating-notification-wrap' : 'navbar-notification-wrap'
      }
    >
      <button
        type="button"
        className={
          variant === 'floating' ? 'floating-notif-trigger' : 'navbar-notif-trigger'
        }
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={`Notifications (${unreadNotificationsCount} unread)`}
        title="Notifications"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13.73 21a2 2 0 0 1-3.46 0"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {unreadNotificationsCount > 0 && (
          <span className="notif-unread-badge" aria-hidden="true">
            {badgeText}
          </span>
        )}
      </button>

      {isOpen && (
        <section
          id={panelId}
          className={`notif-popover ${
            variant === 'floating' ? 'notif-popover-floating' : 'notif-popover-navbar'
          }`}
          aria-label="Recent notifications"
        >
          <div className="notif-popover-header">
            <div className="notif-popover-title-row">
              <h2>Notifications</h2>
              {unreadNotificationsCount > 0 && (
                <span className="notif-popover-count">{unreadNotificationsCount} new</span>
              )}
            </div>
            {notifications.length > 0 && unreadNotificationsCount > 0 && (
              <button
                type="button"
                className="notif-mark-all-btn"
                onClick={markAllNotificationsAsRead}
              >
                Mark all as read
              </button>
            )}
          </div>

          {recentNotifications.length === 0 ? (
            <div className="notif-empty-state">
              <span className="notif-empty-icon" aria-hidden="true">
                🔔
              </span>
              <strong>You&apos;re all caught up</strong>
              <p>
                New connection requests, messages, project activity, and announcements will appear
                here.
              </p>
            </div>
          ) : (
            <div className="notif-popover-list" role="list">
              {recentNotifications.map((item) => {
                const meta = NOTIFICATION_TYPE_META[item.type] || {
                  label: 'Update',
                  icon: '🔔',
                };
                return (
                  <div
                    key={item.id}
                    role="listitem"
                    className={`notif-item ${item.read ? 'is-read' : 'is-unread'}`}
                  >
                    <button
                      type="button"
                      className="notif-item-main"
                      onClick={() => handleNotificationClick(item)}
                    >
                      <div className="notif-item-avatar-wrap" aria-hidden="true">
                        {item.actorAvatar ? (
                          <img
                            src={item.actorAvatar}
                            alt=""
                            width="36"
                            height="36"
                            className="notif-item-avatar"
                          />
                        ) : (
                          <span className="notif-item-icon-badge">{meta.icon}</span>
                        )}
                        {!item.read && <span className="notif-unread-dot" />}
                      </div>
                      <div className="notif-item-body">
                        <div className="notif-item-top">
                          <span className="notif-item-title">{item.title}</span>
                        </div>
                        <p className="notif-item-desc">{item.description}</p>
                        <div className="notif-item-meta">
                          <span>{item.actorName}</span>
                          <span aria-hidden="true">·</span>
                          <time>{item.timestamp}</time>
                        </div>
                      </div>
                    </button>
                    <div className="notif-item-actions">
                      {!item.read && (
                        <button
                          type="button"
                          className="notif-action-icon"
                          onClick={() => markNotificationAsRead(item.id)}
                          aria-label={`Mark "${item.title}" as read`}
                          title="Mark as read"
                        >
                          ✓
                        </button>
                      )}
                      <button
                        type="button"
                        className="notif-action-icon notif-action-delete"
                        onClick={() => deleteNotification(item.id)}
                        aria-label={`Delete notification "${item.title}"`}
                        title="Delete notification"
                      >
                        &times;
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="notif-popover-footer">
            <Link
              to="/notifications"
              className="btn btn-primary btn-sm notif-view-all-btn"
              onClick={() => setIsOpen(false)}
            >
              View All
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
