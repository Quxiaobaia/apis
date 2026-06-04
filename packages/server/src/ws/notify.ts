/**
 * Notify WebSocket namespace handler
 * Handles notification events
 */
import type { Server } from 'socket.io';
import type { ServerToClientEvents, ClientToServerEvents } from '@apis/shared';

type TypedServer = Server<ClientToServerEvents, ServerToClientEvents>;

export function setupNotifyNamespace(io: TypedServer) {
  const notifyNsp = io.of('/notify');

  notifyNsp.on('connection', (socket) => {
    const userId = socket.data.userId;

    // Join user's personal notification room
    socket.join(`user:${userId}`);

    socket.on('disconnect', () => {
      socket.leave(`user:${userId}`);
    });
  });
}

/**
 * Send a notification to a specific user
 */
export function sendUserNotification(
  io: TypedServer,
  userId: string,
  event: {
    type: string;
    projectId: string;
    data: Record<string, unknown>;
  },
) {
  io.of('/notify').to(`user:${userId}`).emit('notify:event', {
    ...event,
    userId: '',
  } as any);
}
