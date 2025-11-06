"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Bell, AlertTriangle, Clock, Info, X, MapPin } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

const notifications = [
  {
    id: 1,
    type: "fault",
    title: "Crumpet Plant - Baking",
    message: "Temperature sensor fault detected",
    time: "15 min ago",
    icon: AlertTriangle,
    color: "text-destructive",
    bgColor: "bg-destructive/10",
    borderColor: "border-destructive/30",
  },
  {
    id: 2,
    type: "reminder",
    title: "Action Due Soon",
    message: "Safety audit documentation due tomorrow",
    time: "1 hour ago",
    icon: Clock,
    color: "text-status-stopped",
    bgColor: "bg-status-stopped/10",
    borderColor: "border-status-stopped/30",
  },
  {
    id: 3,
    type: "alert",
    title: "Bread Plant - Packaging",
    message: "Line stopped for scheduled maintenance",
    time: "2 hours ago",
    icon: Info,
    color: "text-primary",
    bgColor: "bg-primary/10",
    borderColor: "border-primary/30",
  },
]

export function NotificationsCard() {
  const [selectedNotification, setSelectedNotification] = useState<(typeof notifications)[0] | null>(null)

  const urgentCount = notifications.filter((n) => n.type === "fault").length

  return (
    <>
      <Card
        className="bg-card border-border shadow-lg hover:shadow-xl transition-all duration-300 h-fit animate-scale-in"
        style={{ animationDelay: "200ms" }}
      >
        <div className="h-1 w-full bg-gradient-to-r from-chart-2 to-destructive" />

        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="relative h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-md shadow-primary/20">
                <Bell className="h-5 w-5 text-white" />
                {urgentCount > 0 && (
                  <div className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-gradient-to-br from-destructive to-destructive/80 flex items-center justify-center text-[10px] font-bold text-white ring-2 ring-background animate-pulse shadow-lg">
                    {urgentCount}
                  </div>
                )}
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">Notifications</h2>
                <p className="text-xs text-muted-foreground">{notifications.length} active alerts</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
              <span className="text-xs font-medium text-muted-foreground">Live</span>
            </div>
          </div>

          <div className="space-y-3">
            {notifications.map((notification, index) => {
              const Icon = notification.icon
              return (
                <div
                  key={notification.id}
                  onClick={() => setSelectedNotification(notification)}
                  className={cn(
                    "rounded-xl bg-gradient-to-br from-secondary/50 to-secondary/30 p-4 transition-all duration-300 hover:from-secondary hover:to-secondary/80 hover:shadow-md hover:scale-[1.02] cursor-pointer border group animate-slide-up",
                    notification.borderColor,
                  )}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex items-start gap-3">
                    <div className={cn("rounded-xl p-2.5 shadow-sm", notification.bgColor)}>
                      <Icon className={cn("h-5 w-5", notification.color)} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <h3 className="font-semibold text-sm text-foreground truncate group-hover:text-primary transition-colors">
                          {notification.title}
                        </h3>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground flex-shrink-0 ml-2">
                          <Clock className="h-3 w-3" />
                          <span className="font-medium">{notification.time}</span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{notification.message}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </Card>

      {selectedNotification && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedNotification(null)}
        >
          <div
            className="bg-card border-2 border-primary/30 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-card/95 backdrop-blur-sm border-b border-border p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div
                  className={cn("h-14 w-14 rounded-xl flex items-center justify-center", selectedNotification.bgColor)}
                >
                  {(() => {
                    const Icon = selectedNotification.icon
                    return <Icon className={cn("h-7 w-7", selectedNotification.color)} />
                  })()}
                </div>
                <div>
                  <span
                    className={cn(
                      "text-xs font-bold px-3 py-1.5 rounded-full mb-2 inline-block uppercase",
                      "bg-background border",
                      selectedNotification.borderColor,
                      selectedNotification.color,
                    )}
                  >
                    {selectedNotification.type}
                  </span>
                  <h2 className="text-xl font-bold text-foreground">{selectedNotification.title}</h2>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedNotification(null)}
                className="rounded-full hover:bg-secondary"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="p-6 space-y-6">
              <div className="p-5 rounded-xl bg-secondary/50 border border-border">
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="h-5 w-5 text-muted-foreground" />
                  <p className="text-sm font-medium text-muted-foreground">Received</p>
                </div>
                <p className="text-lg font-semibold text-foreground">{selectedNotification.time}</p>
              </div>

              <div className="space-y-3">
                <h3 className="text-lg font-bold text-foreground">Alert Details</h3>

                <div className="p-5 rounded-xl bg-gradient-to-br from-secondary/50 to-secondary/30 border border-border">
                  <p className="text-base text-foreground leading-relaxed mb-4">{selectedNotification.message}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    This notification has been automatically generated by the monitoring system. Please review and take
                    appropriate action if required.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-gradient-to-br from-secondary/50 to-secondary/30 border border-border">
                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground">Location</p>
                      <p className="text-base font-semibold text-foreground">{selectedNotification.title}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-gradient-to-br from-secondary/50 to-secondary/30 border border-border">
                  <div className="flex items-center gap-3">
                    <Info className="h-5 w-5 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground">Severity</p>
                      <p className={cn("text-base font-semibold capitalize", selectedNotification.color)}>
                        {selectedNotification.type === "fault"
                          ? "High"
                          : selectedNotification.type === "reminder"
                            ? "Medium"
                            : "Low"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-gradient-to-br from-secondary/50 to-secondary/30 border border-border">
                  <p className="text-sm font-medium text-muted-foreground mb-3">Recommended Actions</p>
                  <ul className="space-y-2 text-sm text-foreground">
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-0.5">•</span>
                      <span>Review the affected area and assess the situation</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-0.5">•</span>
                      <span>Contact the relevant team lead or supervisor</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-0.5">•</span>
                      <span>Document any findings or actions taken</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
