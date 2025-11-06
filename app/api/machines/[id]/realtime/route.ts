import { calculateMachineMetrics } from '@/lib/db/queries/machines'

/**
 * GET /api/machines/[id]/realtime
 * Server-Sent Events endpoint for real-time machine data
 */
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const machineId = parseInt(params.id)
  
  if (isNaN(machineId)) {
    return new Response('Invalid machine ID', { status: 400 })
  }
  
  // Create a readable stream for SSE
  const encoder = new TextEncoder()
  
  const stream = new ReadableStream({
    async start(controller) {
      // Function to send data
      const sendUpdate = () => {
        try {
          const metrics = calculateMachineMetrics(machineId)
          
          if (metrics) {
            const data = `data: ${JSON.stringify(metrics)}\n\n`
            controller.enqueue(encoder.encode(data))
          }
        } catch (error) {
          console.error('Error calculating metrics:', error)
        }
      }
      
      // Send initial update
      sendUpdate()
      
      // Set up interval to send updates every 3 seconds
      const interval = setInterval(sendUpdate, 3000)
      
      // Clean up on disconnect
      request.signal.addEventListener('abort', () => {
        clearInterval(interval)
        controller.close()
      })
    }
  })
  
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}

