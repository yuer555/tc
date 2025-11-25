/**
 * WebSocket 客户端管理
 * 用于处理AI服务的实时流式输出
 */

export type MessageHandler = (data: any) => void
export type ErrorHandler = (error: Error) => void
export type CloseHandler = () => void

interface WebSocketConnection {
  id: string
  ws: WebSocket
  handlers: {
    onMessage: MessageHandler[]
    onError: ErrorHandler[]
    onClose: CloseHandler[]
  }
}

class WebSocketManager {
  private baseUrl: string
  private connections: Map<string, WebSocketConnection> = new Map()
  private reconnectAttempts: Map<string, number> = new Map()
  private reconnectDelay = 3000
  private maxReconnectAttempts = 5

  constructor(baseUrl: string = 'ws://localhost:3000') {
    this.baseUrl = baseUrl
  }

  /**
   * 连接到WebSocket服务器
   */
  connect(path: string = '/ws', id?: string): Promise<WebSocket> {
    return new Promise((resolve, reject) => {
      const connectionId = id || `ws-${Date.now()}`
      const wsUrl = `${this.baseUrl}${path}`

      try {
        const ws = new WebSocket(wsUrl)

        ws.onopen = () => {
          console.log(`[WebSocket] Connected: ${connectionId}`)
          this.reconnectAttempts.delete(connectionId)
          this.storeConnection(connectionId, ws)
          resolve(ws)
        }

        ws.onerror = (event) => {
          console.error(`[WebSocket] Error in ${connectionId}:`, event)
          this.callErrorHandlers(connectionId, new Error('WebSocket connection error'))
          reject(new Error('WebSocket connection failed'))
        }

        ws.onclose = () => {
          console.log(`[WebSocket] Closed: ${connectionId}`)
          this.callCloseHandlers(connectionId)
          this.removeConnection(connectionId)
          this.attemptReconnect(connectionId, path)
        }

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data)
            this.callMessageHandlers(connectionId, data)
          } catch (e) {
            // 如果不是JSON，当作纯文本处理
            this.callMessageHandlers(connectionId, { text: event.data })
          }
        }
      } catch (error) {
        reject(error)
      }
    })
  }

  /**
   * 发送消息到WebSocket服务器
   */
  send(connectionId: string, data: any): boolean {
    const connection = this.connections.get(connectionId)
    if (!connection) {
      console.warn(`[WebSocket] Connection not found: ${connectionId}`)
      return false
    }

    if (connection.ws.readyState === WebSocket.OPEN) {
      connection.ws.send(JSON.stringify(data))
      return true
    }

    console.warn(`[WebSocket] Connection not ready: ${connectionId}`)
    return false
  }

  /**
   * 注册消息处理器
   */
  onMessage(connectionId: string, handler: MessageHandler): void {
    const connection = this.connections.get(connectionId)
    if (connection) {
      connection.handlers.onMessage.push(handler)
    }
  }

  /**
   * 注册错误处理器
   */
  onError(connectionId: string, handler: ErrorHandler): void {
    const connection = this.connections.get(connectionId)
    if (connection) {
      connection.handlers.onError.push(handler)
    }
  }

  /**
   * 注册关闭处理器
   */
  onClose(connectionId: string, handler: CloseHandler): void {
    const connection = this.connections.get(connectionId)
    if (connection) {
      connection.handlers.onClose.push(handler)
    }
  }

  /**
   * 断开连接
   */
  disconnect(connectionId: string): void {
    const connection = this.connections.get(connectionId)
    if (connection) {
      connection.ws.close()
      this.removeConnection(connectionId)
    }
  }

  /**
   * 断开所有连接
   */
  disconnectAll(): void {
    for (const [id, connection] of this.connections.entries()) {
      connection.ws.close()
      this.removeConnection(id)
    }
  }

  /**
   * 检查连接状态
   */
  isConnected(connectionId: string): boolean {
    const connection = this.connections.get(connectionId)
    return connection !== undefined && connection.ws.readyState === WebSocket.OPEN
  }

  /**
   * 获取所有连接ID
   */
  getConnectionIds(): string[] {
    return Array.from(this.connections.keys())
  }

  /**
   * 获取连接数
   */
  getConnectionCount(): number {
    return this.connections.size
  }

  // Private methods

  private storeConnection(id: string, ws: WebSocket): void {
    this.connections.set(id, {
      id,
      ws,
      handlers: {
        onMessage: [],
        onError: [],
        onClose: []
      }
    })
  }

  private removeConnection(id: string): void {
    this.connections.delete(id)
  }

  private callMessageHandlers(connectionId: string, data: any): void {
    const connection = this.connections.get(connectionId)
    if (connection) {
      connection.handlers.onMessage.forEach(handler => {
        try {
          handler(data)
        } catch (e) {
          console.error('[WebSocket] Error in message handler:', e)
        }
      })
    }
  }

  private callErrorHandlers(connectionId: string, error: Error): void {
    const connection = this.connections.get(connectionId)
    if (connection) {
      connection.handlers.onError.forEach(handler => {
        try {
          handler(error)
        } catch (e) {
          console.error('[WebSocket] Error in error handler:', e)
        }
      })
    }
  }

  private callCloseHandlers(connectionId: string): void {
    const connection = this.connections.get(connectionId)
    if (connection) {
      connection.handlers.onClose.forEach(handler => {
        try {
          handler()
        } catch (e) {
          console.error('[WebSocket] Error in close handler:', e)
        }
      })
    }
  }

  private attemptReconnect(connectionId: string, path: string): void {
    const attempts = this.reconnectAttempts.get(connectionId) || 0

    if (attempts < this.maxReconnectAttempts) {
      console.log(
        `[WebSocket] Attempting to reconnect ${connectionId} (${attempts + 1}/${this.maxReconnectAttempts})...`
      )

      setTimeout(() => {
        this.connect(path, connectionId).catch(error => {
          console.error('[WebSocket] Reconnection failed:', error)
          this.reconnectAttempts.set(connectionId, attempts + 1)
        })
      }, this.reconnectDelay * (attempts + 1))

      this.reconnectAttempts.set(connectionId, attempts + 1)
    } else {
      console.error(`[WebSocket] Max reconnection attempts reached for ${connectionId}`)
    }
  }
}

// 导出单例
export const wsManager = new WebSocketManager()
export default wsManager
