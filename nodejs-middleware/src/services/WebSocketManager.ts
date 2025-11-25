import { WebSocket, WebSocketServer } from 'ws';
import { IncomingMessage } from 'http';
import logger from '../utils/logger';

/**
 * WebSocket Connection Info
 */
interface WSConnection {
  id: string;
  ws: WebSocket;
  createdAt: Date;
  lastActivity: Date;
  metadata?: any;
}

/**
 * WebSocket Message
 */
export interface WSMessage {
  type: 'stream' | 'complete' | 'error' | 'ping' | 'pong';
  data?: any;
  timestamp: number;
  requestId?: string;
}

/**
 * WebSocket Manager
 * Manages WebSocket connections and message routing
 */
export class WebSocketManager {
  private wss: WebSocketServer;
  private connections: Map<string, WSConnection> = new Map();
  private static instance: WebSocketManager;

  private constructor() {
    this.wss = new WebSocketServer({ noServer: true });
    this.setupServer();
    logger.info('WebSocketManager initialized');
  }

  /**
   * Get singleton instance
   */
  static getInstance(): WebSocketManager {
    if (!WebSocketManager.instance) {
      WebSocketManager.instance = new WebSocketManager();
    }
    return WebSocketManager.instance;
  }

  /**
   * Get WebSocket server
   */
  getServer(): WebSocketServer {
    return this.wss;
  }

  /**
   * Setup WebSocket server
   */
  private setupServer(): void {
    this.wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
      const connectionId = this.generateConnectionId();

      const connection: WSConnection = {
        id: connectionId,
        ws,
        createdAt: new Date(),
        lastActivity: new Date(),
      };

      this.connections.set(connectionId, connection);
      logger.info(`WebSocket client connected: ${connectionId}`, {
        totalConnections: this.connections.size,
        url: req.url,
      });

      // Send connection confirmation
      this.sendMessage(connectionId, {
        type: 'complete',
        data: { connectionId, status: 'connected' },
        timestamp: Date.now(),
      });

      // Setup event handlers
      ws.on('message', (data: Buffer) => {
        this.handleMessage(connectionId, data);
      });

      ws.on('close', () => {
        this.handleClose(connectionId);
      });

      ws.on('error', (error) => {
        this.handleError(connectionId, error);
      });

      ws.on('pong', () => {
        this.updateActivity(connectionId);
      });
    });

    // Start heartbeat
    this.startHeartbeat();
  }

  /**
   * Handle incoming message
   */
  private handleMessage(connectionId: string, data: Buffer): void {
    try {
      const message = JSON.parse(data.toString());
      const connection = this.connections.get(connectionId);

      if (!connection) {
        logger.warn(`Message received for unknown connection: ${connectionId}`);
        return;
      }

      this.updateActivity(connectionId);

      // Handle ping
      if (message.type === 'ping') {
        this.sendMessage(connectionId, {
          type: 'pong',
          timestamp: Date.now(),
        });
        return;
      }

      logger.debug(`WebSocket message received from ${connectionId}`, {
        type: message.type,
      });
    } catch (error) {
      logger.error(`Error parsing WebSocket message from ${connectionId}:`, error);
    }
  }

  /**
   * Handle connection close
   */
  private handleClose(connectionId: string): void {
    this.connections.delete(connectionId);
    logger.info(`WebSocket client disconnected: ${connectionId}`, {
      totalConnections: this.connections.size,
    });
  }

  /**
   * Handle connection error
   */
  private handleError(connectionId: string, error: Error): void {
    logger.error(`WebSocket error for ${connectionId}:`, error);
  }

  /**
   * Update last activity time
   */
  private updateActivity(connectionId: string): void {
    const connection = this.connections.get(connectionId);
    if (connection) {
      connection.lastActivity = new Date();
    }
  }

  /**
   * Send message to a specific connection
   */
  sendMessage(connectionId: string, message: WSMessage): boolean {
    const connection = this.connections.get(connectionId);

    if (!connection) {
      logger.warn(`Attempted to send message to unknown connection: ${connectionId}`);
      return false;
    }

    if (connection.ws.readyState !== WebSocket.OPEN) {
      logger.warn(`WebSocket not open for connection: ${connectionId}`);
      return false;
    }

    try {
      connection.ws.send(JSON.stringify(message));
      return true;
    } catch (error) {
      logger.error(`Error sending message to ${connectionId}:`, error);
      return false;
    }
  }

  /**
   * Broadcast message to all connections
   */
  broadcast(message: WSMessage): void {
    this.connections.forEach((_connection, id) => {
      this.sendMessage(id, message);
    });
  }

  /**
   * Stream data to a specific connection
   */
  async streamToConnection(
    connectionId: string,
    generator: AsyncGenerator<any, void, unknown>,
    requestId?: string
  ): Promise<void> {
    try {
      for await (const chunk of generator) {
        const sent = this.sendMessage(connectionId, {
          type: chunk.type || 'stream',
          data: chunk,
          timestamp: Date.now(),
          requestId,
        });

        if (!sent) {
          logger.warn(`Failed to send chunk to ${connectionId}, stopping stream`);
          break;
        }
      }
    } catch (error) {
      logger.error(`Error streaming to ${connectionId}:`, error);
      this.sendMessage(connectionId, {
        type: 'error',
        data: { error: error instanceof Error ? error.message : 'Stream error' },
        timestamp: Date.now(),
        requestId,
      });
    }
  }

  /**
   * Close a specific connection
   */
  closeConnection(connectionId: string): void {
    const connection = this.connections.get(connectionId);
    if (connection) {
      connection.ws.close();
      this.connections.delete(connectionId);
      logger.info(`Connection closed: ${connectionId}`);
    }
  }

  /**
   * Get connection count
   */
  getConnectionCount(): number {
    return this.connections.size;
  }

  /**
   * Get all connection IDs
   */
  getConnectionIds(): string[] {
    return Array.from(this.connections.keys());
  }

  /**
   * Start heartbeat to keep connections alive
   */
  private startHeartbeat(): void {
    setInterval(() => {
      const now = Date.now();
      const timeout = 60000; // 60 seconds

      this.connections.forEach((connection, id) => {
        const inactive = now - connection.lastActivity.getTime();

        if (inactive > timeout) {
          logger.info(`Closing inactive connection: ${id}`);
          this.closeConnection(id);
          return;
        }

        // Send ping
        if (connection.ws.readyState === WebSocket.OPEN) {
          connection.ws.ping();
        }
      });
    }, 30000); // Check every 30 seconds
  }

  /**
   * Generate unique connection ID
   */
  private generateConnectionId(): string {
    return `ws-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

export default WebSocketManager.getInstance();
