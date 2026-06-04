/**
 * WebSocket event types shared between client and server
 */

export interface ICollabEvent {
  type: 'endpoint:update' | 'endpoint:lock' | 'endpoint:unlock' | 'cursor:move';
  projectId: string;
  userId: string;
  data: Record<string, unknown>;
}

export interface INotifyEvent {
  type: 'member:online' | 'member:offline' | 'comment:new' | 'project:update';
  projectId: string;
  userId: string;
  data: Record<string, unknown>;
}

export interface IMockLogEvent {
  type: 'mock:request';
  projectId: string;
  data: {
    endpointId: string;
    method: string;
    path: string;
    statusCode: number;
    responseTime: number;
    timestamp: string;
  };
}

export interface ICollabCursorData {
  endpointId: string;
  fieldPath: string;
  offset: number;
}

export interface IEndpointLockData {
  endpointId: string;
  fields: string[];
}

export interface IEndpointUpdateData {
  endpointId: string;
  changes: Record<string, unknown>;
  version: number;
}

// Server -> Client events
export type ServerToClientEvents = {
  'collab:event': (event: ICollabEvent) => void;
  'notify:event': (event: INotifyEvent) => void;
  'mock:log': (event: IMockLogEvent) => void;
  'member:joined': (data: { userId: string; username: string }) => void;
  'member:left': (data: { userId: string; username: string }) => void;
};

// Client -> Server events
export type ClientToServerEvents = {
  'collab:join': (projectId: string) => void;
  'collab:leave': (projectId: string) => void;
  'collab:update': (data: IEndpointUpdateData) => void;
  'collab:lock': (data: IEndpointLockData) => void;
  'collab:unlock': (data: IEndpointLockData) => void;
  'collab:cursor': (data: ICollabCursorData) => void;
};
