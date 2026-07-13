import React, { useState, useEffect } from 'react';
import { Bell, MailOpen, Eye, Check, CheckSquare, X, Info } from 'lucide-react';
import { ReusablePagination } from '../components/ui';
import { getClientPaginatedData } from '../utils/pagination';

interface NotificationsProps {
  role: string;
  token: string;
}

export function Notifications({ role, token }: NotificationsProps) {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modal State
  const [selectedNotif, setSelectedNotif] = useState<any | null>(null);

  const fetchNotifications = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/documents/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      } else {
        const err = await res.json();
        setErrorMsg(err.detail || 'Failed to retrieve notification records.');
      }
    } catch (err) {
      setErrorMsg('Network error occurred.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchNotifications();
    }
  }, [token]);

  const markAsRead = async (id: number) => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/documents/notifications/${id}/read`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        // Update local state to show status change immediately
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
        );
        // If modal is open, update selected notification object
        if (selectedNotif && selectedNotif.id === id) {
          setSelectedNotif((prev: any) => ({ ...prev, is_read: true }));
        }
      }
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const markAllAsRead = async () => {
    const unread = notifications.filter((n) => !n.is_read);
    if (unread.length === 0) return;

    try {
      await Promise.all(
        unread.map((n) =>
          fetch(`http://127.0.0.1:8000/api/documents/notifications/${n.id}/read`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
          })
        )
      );
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  // Sort and paginate
  const { paginatedItems, totalItems, totalPages } = getClientPaginatedData(
    notifications,
    currentPage,
    itemsPerPage
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-5">
        <div>
          <h2 className="text-xl font-bold text-text-dark flex items-center gap-2">
            <Bell className="w-6 h-6 text-primary" />
            My Notifications
          </h2>
          <p className="text-xs text-text-muted mt-1 font-sans">
            Manage your in-app system alerts, approvals updates, and access scopes status.
          </p>
        </div>
        {notifications.some((n) => !n.is_read) && (
          <button
            onClick={markAllAsRead}
            className="flex items-center gap-2 bg-input-solid border border-border hover:bg-card-bg text-text-gray hover:text-text-dark text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-all font-sans"
          >
            <CheckSquare className="w-4 h-4 text-success" />
            Mark All as Read
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="bg-danger-light border border-danger/30 text-danger p-4 rounded-xl text-sm font-sans flex items-center gap-2">
          <Info className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Table Card */}
      <div className="bg-card-bg border border-border rounded-xl overflow-hidden font-sans">
        {loading ? (
          <div className="p-12 text-center text-text-muted text-sm font-sans">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center text-text-muted text-sm font-sans">
            You do not have any notifications.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-input-solid/60 border-b border-border text-text-muted font-medium text-xs">
                    <th className="p-4 w-20">Sr. No.</th>
                    <th className="p-4">Message</th>
                    <th className="p-4">Received At</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 text-text-gray">
                  {paginatedItems.map((notif, index) => (
                    <tr key={notif.id} className={notif.is_read ? 'opacity-80' : 'bg-primary-light/5'}>
                      <td className="p-4 text-xs font-semibold text-text-muted">
                        {(currentPage - 1) * itemsPerPage + index + 1}
                      </td>
                      <td className="p-4 font-medium text-text-dark max-w-xs md:max-w-md truncate">
                        {notif.message}
                      </td>
                      <td className="p-4 text-xs text-text-muted font-mono">
                        {new Date(notif.created_at).toLocaleString()}
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            notif.is_read
                              ? 'bg-input-solid text-text-muted border border-border'
                              : 'bg-primary-light text-primary border border-primary/20'
                          }`}
                        >
                          {notif.is_read ? 'Read' : 'Unread'}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => setSelectedNotif(notif)}
                          className="bg-input-solid border border-border hover:bg-card-bg text-text-gray text-xs font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer transition-all inline-flex items-center gap-1.5 font-sans"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                        {!notif.is_read && (
                          <button
                            onClick={() => markAsRead(notif.id)}
                            className="bg-success-light/60 hover:bg-success-light text-success border border-success/20 text-xs font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer transition-all inline-flex items-center gap-1.5 font-sans"
                            title="Mark as Read"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Read
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="p-4 border-t border-border bg-card-bg">
              <ReusablePagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(page) => setCurrentPage(page)}
                totalItems={totalItems}
                itemsPerPage={itemsPerPage}
              />
            </div>
          </>
        )}
      </div>

      {/* View Details Popup Modal */}
      {selectedNotif && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Modal Backdrop */}
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSelectedNotif(null)} />
          
          {/* Modal Body */}
          <div className="relative bg-card-bg border border-border rounded-xl max-w-lg w-full shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-200 font-sans z-10">
            <div className="flex justify-between items-start border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-text-dark text-base">System Notification</h3>
              </div>
              <button onClick={() => setSelectedNotif(null)} className="text-text-muted hover:text-text-dark transition-all cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-2">
              <p className="text-sm text-text-gray leading-relaxed font-sans select-text">
                {selectedNotif.message}
              </p>
            </div>

            <div className="flex flex-wrap justify-between items-center text-xs text-text-muted font-mono border-t border-border pt-4 gap-2">
              <div>
                Received: {new Date(selectedNotif.created_at).toLocaleString()}
              </div>
              <div className="flex gap-2">
                {!selectedNotif.is_read && (
                  <button
                    onClick={() => markAsRead(selectedNotif.id)}
                    className="flex items-center gap-1 bg-success-light/60 hover:bg-success-light text-success border border-success/20 font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition-all"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Mark as Read
                  </button>
                )}
                <button
                  onClick={() => setSelectedNotif(null)}
                  className="bg-input-solid border border-border hover:bg-card-bg text-text-gray font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
