"use client"

import { FileText, CheckCircle, ArrowUpCircle, XCircle, Edit } from "lucide-react"
import { type ActionLog } from "@/lib/api/actions"
import { cn } from "@/lib/utils"

interface ActivityLogProps {
  logs: ActionLog[]
}

const actionTypeConfig = {
  created: {
    icon: FileText,
    label: "Created",
    color: "text-blue-600 dark:text-blue-400",
    bgColor: "bg-blue-100 dark:bg-blue-900/30",
  },
  note_added: {
    icon: Edit,
    label: "Note Added",
    color: "text-gray-600 dark:text-gray-400",
    bgColor: "bg-gray-100 dark:bg-gray-800/50",
  },
  escalated: {
    icon: ArrowUpCircle,
    label: "Escalated",
    color: "text-orange-600 dark:text-orange-400",
    bgColor: "bg-orange-100 dark:bg-orange-900/30",
  },
  closed: {
    icon: CheckCircle,
    label: "Closed",
    color: "text-green-600 dark:text-green-400",
    bgColor: "bg-green-100 dark:bg-green-900/30",
  },
  status_updated: {
    icon: Edit,
    label: "Status Updated",
    color: "text-purple-600 dark:text-purple-400",
    bgColor: "bg-purple-100 dark:bg-purple-900/30",
  },
}

// Default configuration for unknown action types
const defaultConfig = {
  icon: FileText,
  label: "Updated",
  color: "text-gray-600 dark:text-gray-400",
  bgColor: "bg-gray-100 dark:bg-gray-800/50",
}

export function ActivityLog({ logs }: ActivityLogProps) {
  // Sort logs by timestamp, most recent first
  const sortedLogs = [...logs].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  )

  if (logs.length === 0) {
    return (
      <div className="text-center py-4 text-sm text-muted-foreground">
        No activity yet
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <h4 className="text-sm font-medium text-foreground mb-3">Activity Log</h4>
      <div className="space-y-2">
        {sortedLogs.map((log, index) => {
          const config = actionTypeConfig[log.actionType as keyof typeof actionTypeConfig] || defaultConfig
          const Icon = config.icon
          const isLast = index === sortedLogs.length - 1

          return (
            <div key={log.id} className="relative">
              {/* Connector line */}
              {!isLast && (
                <div className="absolute left-4 top-8 bottom-0 w-px bg-border" />
              )}

              {/* Log entry */}
              <div className="flex gap-3">
                {/* Icon */}
                <div
                  className={cn(
                    "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center relative z-10",
                    config.bgColor
                  )}
                >
                  <Icon className={cn("h-4 w-4", config.color)} />
                </div>

                {/* Content */}
                <div className="flex-1 pb-4">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-medium text-foreground">
                        {log.author}
                      </span>
                      <span className={cn("text-xs font-medium", config.color)}>
                        {config.label}
                      </span>
                      {log.woNumber && (
                        <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                          {log.woNumber}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground flex-shrink-0">
                      {new Date(log.timestamp).toLocaleString("en-GB", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {log.details}
                  </p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}


