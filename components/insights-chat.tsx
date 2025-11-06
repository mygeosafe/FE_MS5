"use client"

import { useState, useRef, useEffect } from "react"
import { Send, Sparkles, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
}

// Mock AI responses based on keywords
const generateMockResponse = (userMessage: string): string => {
  const message = userMessage.toLowerCase()
  
  if (message.includes("downtime") || message.includes("breakdown")) {
    return "Based on the maintenance records, I can see that the Crumpet plant has experienced 127 minutes of downtime in the last 24 hours. The main issues were related to the Flour Silo (45 mins) and the Mixing Unit (32 mins). Would you like me to provide more details on specific equipment or time periods?"
  }
  
  if (message.includes("availability") || message.includes("oee")) {
    return "Current plant availability metrics show: Bread Plant at 91.3% and Crumpet Plant at 88.7%. Both are above the target threshold of 85%, but there's room for improvement. The main factors affecting availability are unplanned maintenance stops and changeover times."
  }
  
  if (message.includes("maintenance") || message.includes("zm03")) {
    return "In the last 24 hours, there have been 7 ZM03 maintenance requests raised. 4 were classified as 'RB Reactive Breakdown' and 3 as 'RR Reactive Running'. The engineering team has completed 5 of these, with 2 still in progress."
  }
  
  if (message.includes("equipment") || message.includes("machine")) {
    return "I have access to data from multiple equipment across both plants including mixers, ovens, cooling units, packaging lines, and material handling systems. Which specific equipment would you like to know more about?"
  }
  
  if (message.includes("trend") || message.includes("pattern")) {
    return "Analyzing historical data, I've identified a pattern of increased downtime during shift changeovers, particularly between the night and day shifts. Additionally, there's a recurring issue with the Flour Silo approximately every 3-4 days, suggesting a preventive maintenance opportunity."
  }
  
  if (message.includes("recommendation") || message.includes("suggest")) {
    return "Based on recent downtime analysis, I recommend: 1) Scheduling preventive maintenance for the Flour Silo system, 2) Reviewing shift handover procedures to minimize changeover downtime, 3) Investigating the root cause of repetitive faults on the Mixing Unit. Would you like detailed action items for any of these?"
  }
  
  if (message.includes("hello") || message.includes("hi") || message.includes("hey")) {
    return "Hello! I'm your AI assistant for plant operations and maintenance insights. I can help you analyze downtime patterns, equipment performance, maintenance records, and provide recommendations. What would you like to know?"
  }
  
  // Default response
  return "I understand you're asking about plant operations. While I'm currently in demo mode with mock responses, I can discuss topics like downtime analysis, equipment performance, maintenance trends, and operational recommendations. In the full version, I'll have direct access to your plant database to provide real-time insights. What specific aspect would you like to explore?"
}

export function InsightsChat() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Welcome to Plant Insights! I'm your AI assistant for analyzing downtime, maintenance records, and equipment performance. Ask me anything about your plant operations.",
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSend = async () => {
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)

    // Simulate AI processing delay
    setTimeout(() => {
      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: generateMockResponse(input),
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, aiResponse])
      setIsLoading(false)
    }, 1000 + Math.random() * 1000) // 1-2 second delay
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="h-full flex flex-col gap-3">
      {/* Chat Header */}
      <Card className="flex-shrink-0 p-4 bg-gradient-to-r from-primary/10 via-primary/5 to-background border-primary/20">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 ring-1 ring-primary/20">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">AI Plant Assistant</h2>
            <p className="text-sm text-muted-foreground">
              Ask questions about downtime, maintenance, and equipment performance
            </p>
          </div>
        </div>
      </Card>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto space-y-4 px-2">
        {messages.map((message) => (
          <div
            key={message.id}
            className={cn(
              "flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300",
              message.role === "user" ? "justify-end" : "justify-start"
            )}
          >
            {message.role === "assistant" && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center ring-1 ring-primary/20">
                <Sparkles className="h-4 w-4 text-primary" />
              </div>
            )}
            
            <div
              className={cn(
                "max-w-[80%] rounded-2xl px-4 py-3 shadow-sm",
                message.role === "user"
                  ? "bg-primary text-primary-foreground rounded-br-sm"
                  : "bg-card border border-border rounded-bl-sm"
              )}
            >
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
              <p
                className={cn(
                  "text-xs mt-1.5",
                  message.role === "user" ? "text-primary-foreground/70" : "text-muted-foreground"
                )}
              >
                {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>

            {message.role === "user" && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-secondary flex items-center justify-center ring-1 ring-border">
                <User className="h-4 w-4 text-muted-foreground" />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 justify-start animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center ring-1 ring-primary/20">
              <Sparkles className="h-4 w-4 text-primary animate-pulse" />
            </div>
            <div className="bg-card border border-border rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
              <div className="flex gap-1">
                <div className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <Card className="flex-shrink-0 p-4 border-t bg-card/50 backdrop-blur-sm">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask about downtime, maintenance, or equipment performance..."
            className="flex-1"
            disabled={isLoading}
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            size="icon"
            className="flex-shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-2 text-center">
          Demo mode - Responses are currently mocked. Full AI integration coming soon.
        </p>
      </Card>
    </div>
  )
}


