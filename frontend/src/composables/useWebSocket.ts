/**
 * WebSocket Composition API
 * 提供响应式的WebSocket连接管理
 */

import { ref, computed, onMounted, onUnmounted } from 'vue'
import { wsManager } from '@/api/websocket'

export interface UseWebSocketOptions {
  path?: string
  autoConnect?: boolean
  reconnect?: boolean
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const {
    path = '/ws',
    autoConnect = true,
    reconnect = true
  } = options

  const connectionId = ref<string>('')
  const isConnected = ref(false)
  const isConnecting = ref(false)
  const error = ref<Error | null>(null)
  const messages = ref<any[]>([])

  /**
   * 连接到WebSocket服务器
   */
  const connect = async (): Promise<boolean> => {
    try {
      isConnecting.value = true
      error.value = null
      connectionId.value = `ws-${Date.now()}`

      const ws = await wsManager.connect(path, connectionId.value)

      // 注册消息处理
      wsManager.onMessage(connectionId.value, (data) => {
        messages.value.push(data)
      })

      // 注册错误处理
      wsManager.onError(connectionId.value, (err) => {
        error.value = err
        isConnected.value = false
      })

      // 注册关闭处理
      wsManager.onClose(connectionId.value, () => {
        isConnected.value = false
      })

      isConnected.value = true
      isConnecting.value = false
      return true
    } catch (e: any) {
      error.value = e
      isConnecting.value = false
      isConnected.value = false
      return false
    }
  }

  /**
   * 断开连接
   */
  const disconnect = (): void => {
    if (connectionId.value) {
      wsManager.disconnect(connectionId.value)
      isConnected.value = false
    }
  }

  /**
   * 发送消息
   */
  const send = (data: any): boolean => {
    if (!connectionId.value) {
      error.value = new Error('Not connected')
      return false
    }

    return wsManager.send(connectionId.value, data)
  }

  /**
   * 清空消息列表
   */
  const clearMessages = (): void => {
    messages.value = []
  }

  /**
   * 添加自定义消息处理器
   */
  const addMessageHandler = (handler: (data: any) => void): void => {
    if (connectionId.value) {
      wsManager.onMessage(connectionId.value, handler)
    }
  }

  /**
   * 最后一条消息
   */
  const lastMessage = computed(() => {
    return messages.value[messages.value.length - 1] || null
  })

  /**
   * 消息计数
   */
  const messageCount = computed(() => {
    return messages.value.length
  })

  onMounted(() => {
    if (autoConnect) {
      connect()
    }
  })

  onUnmounted(() => {
    disconnect()
  })

  return {
    // 状态
    isConnected,
    isConnecting,
    error,
    messages,
    lastMessage,
    messageCount,

    // 方法
    connect,
    disconnect,
    send,
    clearMessages,
    addMessageHandler
  }
}
