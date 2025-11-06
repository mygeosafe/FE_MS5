"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { AlertCircle, Clock, CheckCircle2, User, X, Calendar, MessageSquare } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { fetchTopPriorityActions, type Action } from "@/lib/api/actions"

function getInitials(fullName: string): string {
  return fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

function getDueDateLabel(dueDate: string): string {
  const due = new Date(dueDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  
  due.setHours(0, 0, 0, 0)
  
  if (due.getTime() === today.getTime()) return "Today"
  if (due.getTime() === tomorrow.getTime()) return "Tomorrow"
  
  const daysUntil = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  if (daysUntil < 0) return "Overdue"
  if (daysUntil <= 7) return `In ${daysUntil} days`
  
  return due.toLocaleDateString("en-GB", { day: "numeric", month: "short" })
}

function getActionStatus(dueDate: string): "overdue" | "due-soon" | "on-track" {
  const due = new Date(dueDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  due.setHours(0, 0, 0, 0)
  
  const daysUntil = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  
  if (daysUntil < 0) return "overdue"
  if (daysUntil <= 1) return "due-soon"
  return "on-track"
}

const priorityConfig = {
  high: { color: "text-destructive", bg: "bg-destructive/10", border: "border-destructive/30" },
  medium: { color: "text-status-stopped", bg: "bg-status-stopped/10", border: "border-status-stopped/30" },
  low: { color: "text-status-running", bg: "bg-status-running/10", border: "border-status-running/30" },
}

const statusConfig = {
  overdue: { color: "text-destructive", icon: AlertCircle, bg: "bg-destructive/10" },
  "due-soon": { color: "text-status-stopped", icon: Clock, bg: "bg-status-stopped/10" },
  "on-track": { color: "text-status-running", icon: CheckCircle2, bg: "bg-status-running/10" },
}

export function PriorityActionsCard() {
  const [selectedAction, setSelectedAction] = useState<Action | null>(null)
  const [actions, setActions] = useState<Action[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    loadPriorityActions()
  }, [])

  const loadPriorityActions = async () => {
    try {
      const topActions = await fetchTopPriorityActions(3)
      setActions(topActions)
    } catch (error) {
      console.error("Failed to load priority actions:", error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <Card className="bg-card border-border shadow-sm overflow-hidden h-full flex flex-col">
        <div className="p-3 flex-1 flex items-center justify-center">
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </Card>
    )
  }

  const urgentCount = actions.filter((a) => getActionStatus(a.dueDate) === "overdue").length

  return (
    <>
      <Card
        onClick={() => router.push("/actions")}
        className="bg-card border-border shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden h-full flex flex-col cursor-pointer"
      >
        <div className="px-3 pt-2 pb-3 flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-1.5 flex-shrink-0">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-foreground">Priority Actions</h2>
              <p className="text-sm text-muted-foreground">{actions.length} active tasks</p>
            </div>
            {urgentCount > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-destructive/10 border border-destructive/20">
                <AlertCircle className="h-3.5 w-3.5 text-destructive" />
                <span className="text-sm font-semibold text-destructive">
                  {urgentCount} Urgent
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1.5 flex-1 min-h-0">
            {actions.slice(0, 3).map((action) => {
              const actionStatus = getActionStatus(action.dueDate)
              const StatusIcon = statusConfig[actionStatus].icon
              const dueLabel = getDueDateLabel(action.dueDate)
              const initials = getInitials(action.owner)
              
              return (
                <div
                  key={action.id}
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedAction(action)
                  }}
                  className="px-2 py-1 rounded-lg border border-border bg-secondary/30 hover:bg-secondary/50 hover:border-primary/30 transition-all duration-200 cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 flex-1 min-w-0">
                      {action.priorityOrder && (
                        <span className="text-[8px] font-bold text-foreground bg-primary/10 px-1 py-0.5 rounded leading-none flex-shrink-0">
                          #{action.priorityOrder}
                        </span>
                      )}
                      <span
                        className={cn(
                          "text-[9px] font-semibold px-1 py-0.5 rounded uppercase leading-none flex-shrink-0",
                          priorityConfig[action.priority].color,
                          priorityConfig[action.priority].bg
                        )}
                      >
                        {action.priority}
                      </span>
                      <div className="flex items-center gap-0.5 flex-shrink-0">
                        <StatusIcon
                          className={cn(
                            "h-2.5 w-2.5",
                            statusConfig[actionStatus].color
                          )}
                        />
                        <span className="text-[9px] text-muted-foreground whitespace-nowrap">{dueLabel}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <div className="h-4 w-4 rounded-full bg-primary/10 flex items-center justify-center text-[8px] font-semibold text-primary">
                        {initials}
                      </div>
                      <span className="text-[9px] text-muted-foreground whitespace-nowrap">{action.owner}</span>
                    </div>
                  </div>

                  <h3 className="font-semibold text-[11px] text-foreground leading-tight line-clamp-1 mt-0.5">{action.title}</h3>
                </div>
              )
            })}
          </div>
        </div>
      </Card>

      {selectedAction && (() => {
        const actionStatus = getActionStatus(selectedAction.dueDate)
        const dueLabel = getDueDateLabel(selectedAction.dueDate)
        const StatusIcon = statusConfig[actionStatus].icon
        
        return (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
            onClick={() => setSelectedAction(null)}
          >
            <div
              className="bg-card border border-border rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-card/95 backdrop-blur-sm border-b border-border p-6 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className={cn(
                        "text-xs font-semibold px-2 py-1 rounded uppercase",
                        priorityConfig[selectedAction.priority].color,
                        priorityConfig[selectedAction.priority].bg
                      )}
                    >
                      {selectedAction.priority} Priority
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-foreground">{selectedAction.title}</h2>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedAction(null)}
                  className="rounded-full hover:bg-secondary"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-secondary/30 border border-border">
                    <p className="text-sm text-muted-foreground mb-2">Status</p>
                    <div className="flex items-center gap-2">
                      <StatusIcon
                        className={cn("h-5 w-5", statusConfig[actionStatus].color)}
                      />
                      <p className="text-lg font-bold text-foreground capitalize">
                        {selectedAction.status.replace("-", " ")}
                      </p>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">Due {dueLabel}</p>
                  </div>

                  <div className="p-4 rounded-lg bg-secondary/30 border border-border">
                    <p className="text-sm text-muted-foreground mb-2">Category</p>
                    <p className="text-lg font-bold text-foreground capitalize">{selectedAction.category.replace("-", " ")}</p>
                    {selectedAction.woNumber && (
                      <p className="text-sm text-muted-foreground mt-1">WO: {selectedAction.woNumber}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-foreground">Details</h3>

                  <div className="space-y-3">
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30">
                      <User className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Assigned To</p>
                        <p className="text-base font-semibold text-foreground">{selectedAction.owner}</p>
                      </div>
                    </div>

                    {selectedAction.createdAt && (
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="text-sm text-muted-foreground">Created</p>
                          <p className="text-base font-semibold text-foreground">
                            {new Date(selectedAction.createdAt).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30">
                      <Clock className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Follow-up Date</p>
                        <p className="text-base font-semibold text-foreground">
                          {new Date(selectedAction.followUpDate).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>

                    {selectedAction.longDescription && (
                      <div className="p-3 rounded-lg bg-secondary/30">
                        <div className="flex items-start gap-3">
                          <MessageSquare className="h-5 w-5 text-muted-foreground mt-0.5" />
                          <div>
                            <p className="text-sm text-muted-foreground mb-2">Description</p>
                            <p className="text-sm text-foreground leading-relaxed">
                              {selectedAction.longDescription}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      })()}
    </>
  )
}
