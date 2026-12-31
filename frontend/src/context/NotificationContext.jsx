import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import api, { TOKEN_KEY } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const NotificationContext = createContext(null);
export const useNotifications = () => useContext(NotificationContext);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    const { data } = await api.get('/notifications');
    setItems(data.items);
    setUnread(data.unread);
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    load().catch(() => {});

    const socketBase = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '') || '/';
    const connection = io(socketBase, {
      auth: { token: localStorage.getItem(TOKEN_KEY) },
      transports: ['websocket'],
    });
    connection.on('notification', (note) => {
      setItems((prev) => (prev.some((n) => n._id === note._id) ? prev : [note, ...prev].slice(0, 30)));
      setUnread((count) => count + 1);
      const urgent = note.type === 'sos' || note.type === 'crowd_alert';
      toast(note.title, { icon: urgent ? '🚨' : '🔔', duration: urgent ? 7000 : 4000 });
    });
    setSocket(connection);
    return () => {
      connection.disconnect();
      setSocket(null);
    };
  }, [user, load]);

  const markRead = async (id) => {
    setItems((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
    setUnread((count) => Math.max(0, count - 1));
    api.patch(`/notifications/${id}/read`).catch(() => {});
  };

  const markAllRead = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnread(0);
    api.patch('/notifications/read-all').catch(() => {});
  };

  return <NotificationContext.Provider value={{ socket, items, unread, markRead, markAllRead }}>{children}</NotificationContext.Provider>;
}

// Runs `handler` whenever the server pushes one of the given events.
export function useLive(events, handler) {
  const { socket } = useNotifications();
  const latest = useRef(handler);
  latest.current = handler;

  useEffect(() => {
    if (!socket) return undefined;
    const listener = (...args) => latest.current(...args);
    events.forEach((event) => socket.on(event, listener));
    return () => events.forEach((event) => socket.off(event, listener));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket]);
}
