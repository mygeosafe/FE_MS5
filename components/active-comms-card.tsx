"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { MessageSquare, Clock, X, User, Tag } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

const communications = [
  {
    id: 1,
    title: "Scheduled Maintenance - Line 3",
    category: "Shutdown Prep",
    timestamp: "2 hours ago",
    description: "Planned maintenance on packaging line 3 scheduled for tomorrow 6am-10am.",
    categoryColor: "bg-chart-1 text-chart-1",
    priority: "high",
  },
  {
    id: 2,
    title: "New Safety Protocol Update",
    category: "H&S Update",
    timestamp: "5 hours ago",
    description: "Updated PPE requirements for mixing area effective immediately.",
    categoryColor: "bg-destructive text-destructive",
    priority: "urgent",
  },
  {
    id: 3,
    title: "Parts Delivery Confirmed",
    category: "Parts Info",
    timestamp: "1 day ago",
    description: "Replacement conveyor belts arriving Thursday morning.",
    categoryColor: "bg-chart-2 text-chart-2",
    priority: "normal",
  },
]

export function ActiveCommsCard() {
  const [selectedComm, setSelectedComm] = useState<(typeof communications)[0] | null>(null)

  return (
    <>
      <Card
        className="bg-card border-border shadow-sm hover:shadow-md transition-all duration-300 h-full flex flex-col overflow-hidden"
        style={{ animationDelay: "100ms" }}
      >
        <div className="p-4 flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-3 flex-shrink-0">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center">
                <MessageSquare className="h-4 w-4 text-foreground" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Updates</h3>
                <p className="text-xs text-muted-foreground">Click for details</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-status-running/10">
              <div className="h-1.5 w-1.5 rounded-full bg-status-running animate-pulse" />
              <span className="text-xs font-medium text-status-running">Live</span>
            </div>
          </div>

          <div className="space-y-2 flex-1 min-h-0">
            {communications.slice(0, 2).map((comm) => (
              <div
                key={comm.id}
                onClick={() => setSelectedComm(comm)}
                className="rounded-lg bg-muted/50 p-2.5 hover:bg-muted transition-all cursor-pointer group"
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="text-xs font-semibold text-foreground leading-snug flex-1 group-hover:text-primary transition-colors">
                    {comm.title}
                  </p>
                  <span className="text-xs text-muted-foreground flex-shrink-0">{comm.timestamp}</span>
                </div>
                <span className="text-xs font-medium text-muted-foreground">{comm.category}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {selectedComm && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedComm(null)}
        >
          <div
            className="bg-card border-2 border-primary/30 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-card/95 backdrop-blur-sm border-b border-border p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                  <MessageSquare className="h-7 w-7 text-white" />
                </div>
                <div>
                  <span
                    className={cn(
                      "text-xs font-bold px-3 py-1.5 rounded-full mb-2 inline-block",
                      "bg-background border",
                      selectedComm.categoryColor,
                    )}
                  >
                    {selectedComm.category}
                  </span>
                  <h2 className="text-xl font-bold text-foreground">{selectedComm.title}</h2>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedComm(null)}
                className="rounded-full hover:bg-secondary"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="p-6 space-y-6">
              <div className="p-5 rounded-xl bg-secondary/50 border border-border">
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="h-5 w-5 text-muted-foreground" />
                  <p className="text-sm font-medium text-muted-foreground">Posted</p>
                </div>
                <p className="text-lg font-semibold text-foreground">{selectedComm.timestamp}</p>
              </div>

              <div className="space-y-3">
                <h3 className="text-lg font-bold text-foreground">Message Details</h3>

                <div className="p-5 rounded-xl bg-gradient-to-br from-secondary/50 to-secondary/30 border border-border">
                  <p className="text-base text-foreground leading-relaxed">{selectedComm.description}</p>
                </div>

                <div className="p-4 rounded-xl bg-gradient-to-br from-secondary/50 to-secondary/30 border border-border">
                  <div className="flex items-center gap-3">
                    <Tag className="h-5 w-5 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground">Priority Level</p>
                      <p className="text-base font-semibold text-foreground capitalize">{selectedComm.priority}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-gradient-to-br from-secondary/50 to-secondary/30 border border-border">
                  <div className="flex items-center gap-3">
                    <User className="h-5 w-5 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground">Posted By</p>
                      <p className="text-base font-semibold text-foreground">Operations Manager</p>
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-gradient-to-br from-secondary/50 to-secondary/30 border border-border">
                  <p className="text-sm font-medium text-muted-foreground mb-3">Additional Information</p>
                  <p className="text-sm text-foreground leading-relaxed">
                    All relevant team members have been notified. Please ensure you review this communication and take
                    any necessary actions. Contact the operations team if you have any questions or concerns.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
