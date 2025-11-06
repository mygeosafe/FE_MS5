import { useEffect, useState, useRef } from 'react'
import type { MachineRealtimeData } from '@/lib/db/types'

interface UseMachineRealtimeOptions {
  enabled?: boolean
}

export function useMachineRealtime(machineId: number | null, options: UseMachineRealtimeOptions = {}) {
  const { enabled = true } = options
  const [data, setData] = useState<MachineRealtimeData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const eventSourceRef = useRef<EventSource | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (!machineId || !enabled) {
      setIsLoading(false)
      return
    }

    let isMounted = true

    const connect = () => {
      try {
        // Clean up existing connection
        if (eventSourceRef.current) {
          eventSourceRef.current.close()
        }

        // Create new SSE connection
        const eventSource = new EventSource(`/api/machines/${machineId}/realtime`)
        eventSourceRef.current = eventSource

        eventSource.onmessage = (event) => {
          if (!isMounted) return

          try {
            const realtimeData = JSON.parse(event.data) as MachineRealtimeData
            setData(realtimeData)
            setIsLoading(false)
            setError(null)
          } catch (err) {
            console.error('Failed to parse SSE data:', err)
            setError(err instanceof Error ? err : new Error('Failed to parse data'))
          }
        }

        eventSource.onerror = (err) => {
          console.error('SSE error:', err)
          
          if (!isMounted) return

          setError(new Error('Connection error'))
          eventSource.close()

          // Attempt to reconnect after 5 seconds
          reconnectTimeoutRef.current = setTimeout(() => {
            if (isMounted) {
              console.log('Attempting to reconnect...')
              connect()
            }
          }, 5000)
        }

        eventSource.onopen = () => {
          console.log('SSE connection established')
        }
      } catch (err) {
        console.error('Failed to create SSE connection:', err)
        setError(err instanceof Error ? err : new Error('Connection failed'))
        setIsLoading(false)
      }
    }

    connect()

    // Cleanup function
    return () => {
      isMounted = false
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
        eventSourceRef.current = null
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
        reconnectTimeoutRef.current = null
      }
    }
  }, [machineId, enabled])

  return {
    data,
    isLoading,
    error,
    isConnected: eventSourceRef.current?.readyState === EventSource.OPEN
  }
}

