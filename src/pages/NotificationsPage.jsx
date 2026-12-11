import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageMeta } from '../components/PageMeta';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../hooks/useToast';
import { NOTIFICATION_TYPE_META } from '../utils/notifications';
import './NotificationsPage.css';

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'connections', label: 'Connections' },
  { key: 'messages', label: 'Messages' },
  { key: 'activity', label: 'Projects & Posts' },
  { key: 'events', label: 'Events & Opportunities' },
];

export function NotificationsPage() {
  const {
    currentUser,
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    toggleNotificationRead,
    markAllNotificationsAsRead,
    deleteNotification,
  } = useAppData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [activeFilter, setActiveFilter] = useState('all');

  const isCommunity = currentUser?.role === 'community';

  const tabs = useMemo(() => {
    if (isCommunity) {
      return [
        { key: 'all', label: 'All' },
        { key: 'unread', label: 'Unread' },
        { key: 'connections', label: 'Join Requests' },
        { key: 'events', label: 'Events' },
        { key: 'activity', label: 'Tasks & Feedback' },
        { key: 'announcements', label: 'Updates' },
      ];
    }
    return FILTER_TABS;
  }, [isCommunity]);

  const visibleNotifications = useMemo(() => {
    if (activeFilter === 'all') return notifications;
    if (activeFilter === 'unread') {
      return notifications.filter((item) => !item.read);
    }
    return notifications.filter((item) => {
      const meta = NOTIFICATION_TYPE_META[item.type];
      if (!meta) return false;
      if (!isCommunity && activeFilter === 'events') {
        return (
          meta.filterGroup === 'events' ||
          meta.filterGroup === 'announcements' ||
          meta.filterGroup === 'opportunities'
        );
      }
      return meta.filterGroup === activeFilter;
    });
  }, [notifications, activeFilter, isCommunity]);

  const handleOpenNotification = (item) => {
    if (!item.read) {
      markNotificationAsRead(item.id);
    }
    navigate(item.targetUrl || '/');
  };

  const handleMarkAll = () => {
    markAllNotificationsAsRead();
    showToast({
      type: 'success',
      title: 'All caught up',
      message: 'All notifications have been marked as read.',
    });
  };

  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate(isCommunity ? '/profile' : '/');
    }
  };

  return (
    <section className="page-section">
      <PageMeta
        title="Notifications"
        description="View your Vistara connection requests, messages, project activity, hackathons, announcements, and opportunities."
      />
      <div className="container notifications-page-container">
        <div className="notifications-page-header">
          <div>
            <h1 className="page-title">Notifications</h1>
            <p className="page-subtitle">
              {currentUser?.role === 'alumni'
                ? 'Connection requests, direct messages, student project mentions, and post engagement.'
                : isCommunity
                ? 'Member join requests, community event registrations, discussions, tasks, and updates.'
                : 'Connection requests, messages, project interactions, hackathons, announcements, and internship opportunities.'}
            </p>
          </div>
          <div className="notifications-header-actions">
            {unreadNotificationsCount > 0 && (
              <span className="tag notifications-unread-pill">
                {unreadNotificationsCount} Unread
              </span>
            )}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleBack}
            >
              Back
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={unreadNotificationsCount === 0}
              onClick={handleMarkAll}
            >
              Mark all as read
            </button>
          </div>
        </div>

        <div className="notifications-filter-bar" role="tablist" aria-label="Filter notifications">
          {tabs.map((tab) => {
            const label =
              tab.key === 'unread'
                ? `Unread (${unreadNotificationsCount})`
                : tab.key === 'all'
                ? `All (${notifications.length})`
                : tab.label;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={activeFilter === tab.key}
                className={`btn btn-sm ${
                  activeFilter === tab.key ? 'btn-primary' : 'btn-outline'
                }`}
                onClick={() => setActiveFilter(tab.key)}
              >
                {label}
              </button>
            );
          })}
        </div>

        {visibleNotifications.length === 0 ? (
          <div className="card notifications-empty-card">
            <span className="notifications-empty-emoji" aria-hidden="true">
              🔔
            </span>
            <h2>
              {notifications.length === 0
                ? 'No notifications yet'
                : 'No notifications in this filter'}
            </h2>
            <p className="card-muted">
              {notifications.length === 0
                ? 'When someone sends a connection request, messages you, interacts with your project, or posts an opportunity, it will appear here.'
                : 'Try switching back to All to inspect your earlier campus activity.'}
            </p>
            {notifications.length > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setActiveFilter('all')}
              >
                Show All Notifications
              </button>
            )}
          </div>
        ) : (
          <div className="notifications-list" role="list">
            {visibleNotifications.map((item) => {
              const meta = NOTIFICATION_TYPE_META[item.type] || {
                label: 'Notification',
                icon: '🔔',
              };
              return (
                <article
                  key={item.id}
                  role="listitem"
                  className={`card notification-row-card ${
                    item.read ? 'is-read' : 'is-unread'
                  }`}
                >
                  <button
                    type="button"
                    className="notification-row-clickable"
                    onClick={() => handleOpenNotification(item)}
                  >
                    <div className="notification-row-avatar-col" aria-hidden="true">
                      {item.actorAvatar ? (
                        <img
                          src={item.actorAvatar}
                          alt=""
                          width="44"
                          height="44"
                          className="notification-row-avatar"
                        />
                      ) : (
                        <span className="notification-row-icon">{meta.icon}</span>
                      )}
                      {!item.read && <span className="notification-row-unread-dot" />}
                    </div>

                    <div className="notification-row-content">
                      <div className="notification-row-top">
                        <span className="tag tag-sm">{meta.label}</span>
                        <time className="notification-row-time">{item.timestamp}</time>
                      </div>
                      <h2 className="notification-row-title">{item.title}</h2>
                      <p className="notification-row-desc">{item.description}</p>
                      <p className="notification-row-actor">
                        <strong>{item.actorName}</strong>
                        {item.actorRole ? ` · ${item.actorRole}` : ''}
                      </p>
                    </div>
                  </button>

                  <div className="notification-row-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => toggleNotificationRead(item.id)}
                    >
                      {item.read ? 'Mark Unread' : 'Mark as Read'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm notification-row-delete-btn"
                      onClick={() => deleteNotification(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
