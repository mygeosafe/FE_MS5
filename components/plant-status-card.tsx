"use client"

import { Card } from "@/components/ui/card"
import { Activity, AlertTriangle, Pause } from "lucide-react"
import { cn } from "@/lib/utils"
import Link from "next/link"

type AreaStatus = "running" | "stopped" | "fault"

interface Area {
  name: string
  status: AreaStatus
  efficiency: number
  downtime: number
}

interface PlantStatusCardProps {
  plantName: string
  areas: Area[]
}

const statusConfig = {
  running: {
    color: "bg-status-running",
    label: "Running",
    textColor: "text-status-running",
    icon: Activity,
  },
  stopped: {
    color: "bg-status-stopped",
    label: "Stopped",
    textColor: "text-status-stopped",
    icon: Pause,
  },
  fault: {
    color: "bg-status-fault",
    label: "Fault",
    textColor: "text-status-fault",
    icon: AlertTriangle,
  },
}

export function PlantStatusCard({ plantName, areas }: PlantStatusCardProps) {
  const overallEfficiency = Math.round(areas.reduce((acc, area) => acc + area.efficiency, 0) / areas.length)
  const hasFault = areas.some((area) => area.status === "fault")
  const hasStopped = areas.some((area) => area.status === "stopped")

  const plantLink = plantName === "Bread Plant" ? "/plant/bread" : "/plant/crumpet"

  return (
    <Link
      href={plantLink}
      className="block group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-xl h-full"
    >
      <Card className="overflow-hidden bg-card border-border shadow-sm hover:shadow-lg transition-all duration-300 hover:border-primary/30 clickable-card hover-lift h-full flex flex-col">
        <div className="p-3 flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-2 flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center">
                <Activity className="h-5 w-5 text-foreground" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">{plantName}</h2>
                <p className="text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground text-sm">{overallEfficiency}%</span> efficiency
                </p>
              </div>
            </div>
            <div className="text-muted-foreground group-hover:text-primary transition-colors">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 flex-1 min-h-0">
            {areas.map((area) => {
              const StatusIcon = statusConfig[area.status].icon
              return (
                <div
                  key={area.name}
                  className="rounded-lg bg-muted/30 p-2 transition-all duration-300 hover:bg-muted/50 flex flex-col min-h-0"
                >
                  <div className="flex items-center gap-2 mb-1.5 flex-shrink-0">
                    <div
                      className={cn(
                        "h-2 w-2 rounded-full",
                        statusConfig[area.status].color,
                        area.status === "fault" && "animate-pulse",
                      )}
                    />
                    <span className="font-bold text-xs text-foreground">{area.name}</span>
                    {area.status !== "running" && (
                      <StatusIcon className={cn("h-3 w-3 ml-auto", statusConfig[area.status].textColor)} />
                    )}
                  </div>

                  <div className="space-y-2 flex-1 flex flex-col justify-center">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-muted-foreground">Efficiency</p>
                      <p className="text-base font-bold text-foreground tabular-nums">{area.efficiency}%</p>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          area.efficiency >= 90
                            ? "bg-status-running"
                            : area.efficiency >= 80
                              ? "bg-status-stopped"
                              : "bg-status-fault",
                        )}
                        style={{ width: `${area.efficiency}%` }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </Card>
    </Link>
  )
}
