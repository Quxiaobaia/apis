/**
 * WebSocket hook - Manages socket.io connection for real-time collaboration
 */
import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../stores/auth';
import { useCollabStore } from '../stores/collab';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';

export function useSocket(projectId?: string) {
  const socketRef = useRef<Socket | null>(null);
  const { accessToken } = useAuthStore();
  const { addOnlineUser, removeOnlineUser } = useCollabStore();

  useEffect(() => {
     if (!accessToken) return;

    const socket = io(`${SOCKET_URL}/collab`, {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
      if (projectId) {
        socket.emit('collab:join', projectId);
      }
    });

    socket.on('member:joined', (data) => {
      addOnlineUser({
        userId: data.userId,
        username: data.username,
        socketId: '',
      });
    });

    socket.on('member:left', (data) => {
      removeOnlineUser(data.userId);
    });

    socket.on('collab:event', (event) => {
      // Handle collaboration events
      console.log('Collab event:', event);
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    return () => {
      if (projectId) {
        socket.emit('collab:leave', projectId);
      }
      socket.disconnect();
      socketRef.current = null;
    };
  }, [accessToken, projectId]);

  const emitUpdate = useCallback(
    (data: { endpointId: string; changes: Record<string, unknown>; version: number }) => {
      socketRef.current?.emit('collab:update', data);
    },
    [],
  );

  const emitLock = useCallback(
    (data: { endpointId: string; fields: string[] }) => {
      socketRef.current?.emit('collab:lock', data);
    },
    [],
  );

  const emitUnlock = useCallback(
    (data: { endpointId: string; fields: string[] }) => {
      socketRef.current?.emit('collab:unlock', data);
    },
    [],
  );

  return {
    socket: socketRef.current,
    emitUpdate,
    emitLock,
    emitUnlock,
  };
}
