/**
 * Collaboration WebSocket namespace handler
 * Handles real-time collaboration events for projects
 */
import type { Server, Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@apis/shared';

type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type TypedServer = Server<ClientToServerEvents, ServerToClientEvents>;
type UserInfo = { username: string; socketId: string };
type UserMap = Map<string, UserInfo>;  // avoids esbuild >> parsing issue

// Track online users per project
const projectUsers = new Map<string, UserMap>();

export function setupCollabNamespace(io: TypedServer) {
  const collabNsp = io.of('/collab');

  collabNsp.use(async (socket, next) => {
    // Auth is already handled by the main io middleware
    // Additional project-level access check can be added here
    next();
  });

  collabNsp.on('connection', (socket) => {
    const userId = socket.data.userId;

    socket.on('collab:join', (projectId) => {
      socket.join(`project:${projectId}`);

      // Track online user
      if (!projectUsers.has(projectId)) {
        projectUsers.set(projectId, new Map());
      }
      projectUsers.get(projectId)!.set(userId, {
        username: userId, // Will be populated from user lookup
        socketId: socket.id,
      });

      // Notify others
      socket.to(`project:${projectId}`).emit('member:joined', {
        userId,
        username: userId,
      });

      // Send current online users to the joiner
      const onlineUsers = Array.from(projectUsers.get(projectId)?.values() || []);
      socket.emit('collab:event', {
        type: 'member:online',
        projectId,
        userId,
        data: { onlineUsers },
      });
    });

    socket.on('collab:leave', (projectId) => {
      socket.leave(`project:${projectId}`);

      // Remove from tracking
      projectUsers.get(projectId)?.delete(userId);

      // Notify others
      socket.to(`project:${projectId}`).emit('member:left', {
        userId,
        username: userId,
      });
    });

    socket.on('collab:update', (data) => {
      // Broadcast the update to all other users in the project
      socket.to(`project:${data.endpointId}`).emit('collab:event', {
        type: 'endpoint:update',
        projectId: data.endpointId, // TODO: use actual projectId
        userId,
        data: data as any,
      });
    });

    socket.on('collab:lock', (data) => {
      socket.to(`project:${data.endpointId}`).emit('collab:event', {
        type: 'endpoint:lock',
        projectId: data.endpointId,
        userId,
        data: data as any,
      });
    });

    socket.on('collab:unlock', (data) => {
      socket.to(`project:${data.endpointId}`).emit('collab:event', {
        type: 'endpoint:unlock',
        projectId: data.endpointId,
        userId,
        data: data as any,
      });
    });

    socket.on('collab:cursor', (data) => {
      socket.to(`project:${data.endpointId}`).emit('collab:event', {
        type: 'cursor:move',
        projectId: data.endpointId,
        userId,
        data: data as any,
      });
    });

    socket.on('disconnect', () => {
      // Clean up user from all projects
      for (const [projectId, users] of projectUsers.entries()) {
        if (users.has(userId)) {
          users.delete(userId);
          collabNsp.to(`project:${projectId}`).emit('member:left', {
            userId,
            username: userId,
          });
        }
      }
    });
  });
}
