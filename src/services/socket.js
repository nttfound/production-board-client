import { io } from 'socket.io-client';

const listeners = new Map();
let connection = null;
let activeToken = null;
const socket = {
  connected: false,
  on(event, handler) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(handler);
    connection?.on(event, handler);
  },
  off(event, handler) {
    if (handler) listeners.get(event)?.delete(handler);
    else listeners.delete(event);
    connection?.off(event, handler);
  },
  emit(event, payload) { connection?.emit(event, payload); },
  async connect(token) {
    if (!token) return;
    activeToken = token;
    if (connection) {
      connection.auth = { token };
      if (!connection.connected) connection.connect();
      return;
    }
    connection = io(process.env.REACT_APP_API_URL || window.location.origin, {
      auth: { token },
      reconnection: true,
      reconnectionDelayMax: 10000,
    });
    for (const [event, handlers] of listeners) for (const handler of handlers) connection.on(event, handler);
    connection.on('connect', () => { socket.connected = true; });
    connection.on('disconnect', () => { socket.connected = false; });
    connection.on('connect_error', () => { socket.connected = false; });
  },
  async refreshAuth(token) { if (token) await socket.connect(token); },
  async disconnect() {
    activeToken = null;
    if (connection) { connection.disconnect(); connection = null; }
    socket.connected = false;
  },
};

export default socket;
