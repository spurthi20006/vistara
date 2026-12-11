import { useState, useRef, useEffect, useId, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../hooks/useToast';
import { NOTIFICATION_TYPE_META } from '../utils/notifications';
import './NotificationBell.css';

export function NotificationBell({ variant = 'navbar' }) {
  const {
    currentUser,
    alumni,
    students,
    peers,
    acceptConnectionRequest,
    rejectConnectionRequest,
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
  } = useAppData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const panelId = useId();
  const wrapperRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);

  const isRequestsDropdown = variant === 'navbar';

  const incomingRequests = useMemo(() => {
    if (!peers || typeof peers !== 'object') return [];
    const allMembers = [
      ...(alumni || []).map((a) => ({ ...a, memberKind: 'alumni' })),
      ...(students || []).map((s) => ({ ...s, memberKind: 'student' })),
    ];
    return Object.entries(peers)
      .filter(([, status]) => status === 'incoming')
      .map(([memberId]) => {
        const member = allMembers.find((m) => m.id === memberId);
        if (!member) return null;
        const isAlm = member.memberKind === 'alumni';
        return {
          id: member.id,
          name: member.name,
          avatar: member.avatar || '',
          subtitle: isAlm
            ? `${member.role}${member.company ? ` at ${member.company}` : ''}`
            : `${member.year || 'Student'}${member.department ? ` · ${member.department}` : ''}`,
          targetUrl: isAlm ? `/alumni/${member.id}` : `/students/${member.id}`,
        };
      })
      .filter(Boolean);
  }, [peers, alumni, students]);

  const filteredNotifications = useMemo(
    () => notifications.filter((item) => item.type !== 'connection_request'),
    [notifications]
  );

  const unreadNotifsOnlyCount = useMemo(
    () => filteredNotifications.filter((item) => !item.read).length,
    [filteredNotifications]
  );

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

  const badgeCount = isRequestsDropdown ? incomingRequests.length : unreadNotifsOnlyCount;
  const badgeText = badgeCount > 99 ? '99+' : String(badgeCount);
  const recentNotifications = filteredNotifications.slice(0, 7);

  const handleOpenRequester = (req) => {
    setIsOpen(false);
    navigate(req.targetUrl);
  };

  const handleAcceptRequest = (req) => {
    acceptConnectionRequest(req.id);
    showToast({
      type: 'success',
      title: 'Connection accepted',
      message: `You are now connected with ${req.name}.`,
    });
  };

  const handleDeclineRequest = (req) => {
    rejectConnectionRequest(req.id);
    showToast({
      type: 'info',
      title: 'Request declined',
      message: `Removed connection request from ${req.name}.`,
    });
  };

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
        aria-label={
          isRequestsDropdown
            ? `Connection requests (${badgeCount} pending)`
            : `Notifications (${badgeCount} unread)`
        }
        title={isRequestsDropdown ? 'Connection Requests' : 'Notifications'}
      >
        {isRequestsDropdown ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle
              cx="12"
              cy="7"
              r="4"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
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
        )}
        {badgeCount > 0 && (
          <span className="notif-unread-badge" aria-hidden="true">
            {badgeText}
          </span>
        )}
      </button>

      {isOpen && isRequestsDropdown && (
        <section
          id={panelId}
          className="notif-popover notif-popover-navbar"
          aria-label="Connection requests"
        >
          <div className="notif-popover-header">
            <div className="notif-popover-title-row">
              <h2>Connection Requests</h2>
              {badgeCount > 0 && (
                <span className="notif-popover-count">{badgeCount} pending</span>
              )}
            </div>
          </div>

          {incomingRequests.length === 0 ? (
            <div className="notif-empty-state">
              <span className="notif-empty-icon" aria-hidden="true">
                🤝
              </span>
              <strong>No pending connection requests</strong>
              <p>Incoming peer and mentor connection requests will appear here.</p>
            </div>
          ) : (
            <div className="notif-requests-section">
              <div className="notif-requests-list" role="list">
                {incomingRequests.map((req) => (
                  <div key={req.id} role="listitem" className="notif-request-item">
                    <button
                      type="button"
                      className="notif-request-person"
                      onClick={() => handleOpenRequester(req)}
                    >
                      {req.avatar ? (
                        <img
                          src={req.avatar}
                          alt=""
                          width="34"
                          height="34"
                          className="notif-item-avatar"
                        />
                      ) : (
                        <span className="notif-item-icon-badge" aria-hidden="true">
                          🤝
                        </span>
                      )}
                      <div className="notif-request-meta">
                        <span className="notif-item-title">{req.name}</span>
                        <span className="notif-request-sub">{req.subtitle}</span>
                      </div>
                    </button>
                    <div className="notif-request-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-xs"
                        onClick={() => handleAcceptRequest(req)}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => handleDeclineRequest(req)}
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {isOpen && !isRequestsDropdown && (
        <section
          id={panelId}
          className="notif-popover notif-popover-floating"
          aria-label="Recent notifications"
        >
          <div className="notif-popover-header">
            <div className="notif-popover-title-row">
              <h2>Notifications</h2>
              {unreadNotifsOnlyCount > 0 && (
                <span className="notif-popover-count">{unreadNotifsOnlyCount} new</span>
              )}
            </div>
            {filteredNotifications.length > 0 && unreadNotifsOnlyCount > 0 && (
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
                {currentUser?.role === 'alumni'
                  ? 'Messages, student project activity, and alumni updates will appear here.'
                  : currentUser?.role === 'community'
                  ? 'Join requests, event registrations, feedback, tasks, and community updates will appear here.'
                  : 'Messages, project activity, hackathons, communities, and announcements will appear here.'}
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
