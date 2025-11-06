"use client"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Activity, Zap, AlertTriangle, Clock, Wrench, BarChart3, Package, TrendingUp, Edit, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useMachineRealtime } from "@/hooks/use-machine-realtime"
import type { MachineRealtimeData } from "@/lib/db/types"

type MachineStatus = "running" | "stopped" | "fault"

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
    icon: Zap,
  },
  fault: {
    color: "bg-status-fault",
    label: "Fault",
    textColor: "text-status-fault",
    icon: AlertTriangle,
  },
}

interface MachineCardProps {
  machineId: number
  machineName: string
  functionalLocation?: string
  configMode?: boolean
  onEdit?: () => void
  onDelete?: () => void
}

export function MachineCard({
  machineId,
  machineName,
  functionalLocation,
  configMode = false,
  onEdit,
  onDelete
}: MachineCardProps) {
  const { data, isLoading, error } = useMachineRealtime(machineId)
  
  // Use real-time data or defaults
  const status = data?.status || 'stopped'
  const efficiency = data?.efficiency || 0
  const downtime = data?.downtime || 0
  const oee = data?.oee || 0
  const production = data?.production || 0
  const quality = data?.quality || 100
  const lastMaintenance = data?.lastMaintenance || 'N/A'
  const nextMaintenance = data?.nextMaintenance || 'N/A'
  const faultDescription = data?.faultDescription
  
  const StatusIcon = statusConfig[status].icon

  return (
    <Card className="group overflow-hidden bg-card border-border shadow-md hover:shadow-lg transition-all duration-300 hover:border-primary/50 hover:scale-[1.01] relative">
      {configMode && (
        <div className="absolute top-2 right-2 z-10 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 bg-background/80 backdrop-blur hover:bg-primary/20"
            onClick={onEdit}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 bg-background/80 backdrop-blur hover:bg-destructive/20"
            onClick={onDelete}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      )}
      
      <div className={cn("h-1 w-full transition-all duration-500", statusConfig[status].color)} />

      <div className="p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <div
                className={cn(
                  "h-10 w-10 rounded-lg flex items-center justify-center transition-all duration-300",
                  statusConfig[status].color,
                  status === "fault" && "animate-pulse",
                )}
              >
                <StatusIcon className="h-5 w-5 text-white" />
              </div>
              {status === "fault" && (
                <div className="absolute inset-0 rounded-lg bg-status-fault/30 blur-md animate-pulse" />
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">{machineName}</h3>
              <p className="text-xs text-muted-foreground">{functionalLocation || 'N/A'}</p>
            </div>
          </div>
          <span
            className={cn(
              "text-[10px] font-bold px-2 py-1 rounded-full",
              statusConfig[status].textColor,
              "bg-background shadow-sm",
            )}
          >
            {statusConfig[status].label}
          </span>
        </div>

        {faultDescription && status === 'fault' && (
          <div className="p-2 rounded-lg bg-status-fault/10 border border-status-fault/30">
            <p className="text-xs text-status-fault font-medium">{faultDescription}</p>
          </div>
        )}

        {isLoading && (
          <div className="text-xs text-muted-foreground text-center py-2">
            Loading real-time data...
          </div>
        )}

        {error && (
          <div className="text-xs text-destructive text-center py-2">
            Connection error
          </div>
        )}

        {!isLoading && !error && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-lg bg-secondary/50 border border-border">
                <div className="flex items-center gap-1.5 mb-1">
                  <BarChart3 className="h-3 w-3 text-primary" />
                  <p className="text-[10px] font-medium text-muted-foreground">Efficiency</p>
                </div>
                <p className="text-xl font-bold text-foreground mb-1">{efficiency}%</p>
                <div className="h-1.5 bg-background rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      efficiency >= 90
                        ? "bg-status-running"
                        : efficiency >= 80
                          ? "bg-status-stopped"
                          : "bg-status-fault",
                    )}
                    style={{ width: `${efficiency}%` }}
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-secondary/50 border border-border">
                <div className="flex items-center gap-1.5 mb-1">
                  <Clock className="h-3 w-3 text-primary" />
                  <p className="text-[10px] font-medium text-muted-foreground">Downtime</p>
                </div>
                <p className="text-xl font-bold text-foreground mb-1">{downtime}h</p>
                <div className="h-1.5 bg-background rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      downtime < 0.5
                        ? "bg-status-running"
                        : downtime < 1.5
                          ? "bg-status-stopped"
                          : "bg-status-fault",
                    )}
                    style={{ width: `${Math.min((downtime / 3) * 100, 100)}%` }}
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-secondary/50 border border-border">
                <div className="flex items-center gap-1.5 mb-1">
                  <TrendingUp className="h-3 w-3 text-primary" />
                  <p className="text-[10px] font-medium text-muted-foreground">OEE Score</p>
                </div>
                <p className="text-lg font-bold text-foreground">{oee}%</p>
              </div>

              <div className="p-2.5 rounded-lg bg-secondary/50 border border-border">
                <div className="flex items-center gap-1.5 mb-1">
                  <Package className="h-3 w-3 text-primary" />
                  <p className="text-[10px] font-medium text-muted-foreground">Production</p>
                </div>
                <p className="text-lg font-bold text-foreground">{production}</p>
                <p className="text-[10px] text-muted-foreground">units/hr</p>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-border">
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">Quality Score</span>
                <span className="text-sm font-semibold text-status-running">{quality}%</span>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-1.5">
                  <Wrench className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Last Maintenance</span>
                </div>
                <span className="text-xs font-medium text-foreground">{lastMaintenance}</span>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-1.5">
                  <Wrench className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Next Scheduled</span>
                </div>
                <span className="text-xs font-medium text-primary">{nextMaintenance}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </Card>
  )
}

