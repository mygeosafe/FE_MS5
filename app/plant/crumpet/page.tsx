"use client"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Activity, Zap, TrendingUp, AlertTriangle, Clock, Wrench, BarChart3, Package } from "lucide-react"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { DashboardLayout } from "@/components/dashboard-layout"

type MachineStatus = "running" | "stopped" | "fault"

interface Machine {
  id: string
  name: string
  status: MachineStatus
  efficiency: number
  downtime: number
  oee: number
  productionRate: number
  qualityScore: number
  lastMaintenance: string
  nextMaintenance: string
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
    icon: Zap,
  },
  fault: {
    color: "bg-status-fault",
    label: "Fault",
    textColor: "text-status-fault",
    icon: AlertTriangle,
  },
}

const mixingMachines: Machine[] = [
  {
    id: "CMX-01",
    name: "Mixer 1",
    status: "running",
    efficiency: 97,
    downtime: 0.05,
    oee: 96,
    productionRate: 1580,
    qualityScore: 99.5,
    lastMaintenance: "1 day ago",
    nextMaintenance: "In 6 days",
  },
  {
    id: "CMX-02",
    name: "Mixer 2",
    status: "running",
    efficiency: 95,
    downtime: 0.15,
    oee: 94,
    productionRate: 1520,
    qualityScore: 99.1,
    lastMaintenance: "2 days ago",
    nextMaintenance: "In 5 days",
  },
]

const bakingMachines: Machine[] = [
  {
    id: "CBK-01",
    name: "Griddle 1",
    status: "fault",
    efficiency: 72,
    downtime: 2.8,
    oee: 68,
    productionRate: 890,
    qualityScore: 95.2,
    lastMaintenance: "6 days ago",
    nextMaintenance: "Overdue",
  },
  {
    id: "CBK-02",
    name: "Griddle 2",
    status: "running",
    efficiency: 88,
    downtime: 0.9,
    oee: 86,
    productionRate: 1150,
    qualityScore: 98.3,
    lastMaintenance: "1 day ago",
    nextMaintenance: "In 6 days",
  },
  {
    id: "CBK-03",
    name: "Griddle 3",
    status: "running",
    efficiency: 84,
    downtime: 1.5,
    oee: 82,
    productionRate: 1080,
    qualityScore: 97.8,
    lastMaintenance: "3 days ago",
    nextMaintenance: "In 4 days",
  },
]

const packagingMachines: Machine[] = [
  {
    id: "CPK-01",
    name: "Packer 1",
    status: "running",
    efficiency: 93,
    downtime: 0.3,
    oee: 91,
    productionRate: 1280,
    qualityScore: 98.9,
    lastMaintenance: "1 day ago",
    nextMaintenance: "In 6 days",
  },
  {
    id: "CPK-02",
    name: "Packer 2",
    status: "running",
    efficiency: 90,
    downtime: 0.5,
    oee: 88,
    productionRate: 1220,
    qualityScore: 98.5,
    lastMaintenance: "2 days ago",
    nextMaintenance: "In 5 days",
  },
]

function MachineCard({ machine }: { machine: Machine }) {
  const StatusIcon = statusConfig[machine.status].icon

  return (
    <Card className="group overflow-hidden bg-card border-border shadow-md hover:shadow-lg transition-all duration-300 hover:border-primary/50 hover:scale-[1.01]">
      <div className={cn("h-1 w-full transition-all duration-500", statusConfig[machine.status].color)} />

      <div className="p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <div
                className={cn(
                  "h-10 w-10 rounded-lg flex items-center justify-center transition-all duration-300",
                  statusConfig[machine.status].color,
                  machine.status === "fault" && "animate-pulse",
                )}
              >
                <StatusIcon className="h-5 w-5 text-white" />
              </div>
              {machine.status === "fault" && (
                <div className="absolute inset-0 rounded-lg bg-status-fault/30 blur-md animate-pulse" />
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">{machine.name}</h3>
              <p className="text-xs text-muted-foreground">{machine.id}</p>
            </div>
          </div>
          <span
            className={cn(
              "text-[10px] font-bold px-2 py-1 rounded-full",
              statusConfig[machine.status].textColor,
              "bg-background shadow-sm",
            )}
          >
            {statusConfig[machine.status].label}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-lg bg-secondary/50 border border-border">
            <div className="flex items-center gap-1.5 mb-1">
              <BarChart3 className="h-3 w-3 text-primary" />
              <p className="text-[10px] font-medium text-muted-foreground">Efficiency</p>
            </div>
            <p className="text-xl font-bold text-foreground mb-1">{machine.efficiency}%</p>
            <div className="h-1.5 bg-background rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  machine.efficiency >= 90
                    ? "bg-status-running"
                    : machine.efficiency >= 80
                      ? "bg-status-stopped"
                      : "bg-status-fault",
                )}
                style={{ width: `${machine.efficiency}%` }}
              />
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-secondary/50 border border-border">
            <div className="flex items-center gap-1.5 mb-1">
              <Clock className="h-3 w-3 text-primary" />
              <p className="text-[10px] font-medium text-muted-foreground">Downtime</p>
            </div>
            <p className="text-xl font-bold text-foreground mb-1">{machine.downtime}h</p>
            <div className="h-1.5 bg-background rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  machine.downtime < 0.5
                    ? "bg-status-running"
                    : machine.downtime < 1.5
                      ? "bg-status-stopped"
                      : "bg-status-fault",
                )}
                style={{ width: `${Math.min((machine.downtime / 3) * 100, 100)}%` }}
              />
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-secondary/50 border border-border">
            <div className="flex items-center gap-1.5 mb-1">
              <TrendingUp className="h-3 w-3 text-primary" />
              <p className="text-[10px] font-medium text-muted-foreground">OEE Score</p>
            </div>
            <p className="text-lg font-bold text-foreground">{machine.oee}%</p>
          </div>

          <div className="p-2.5 rounded-lg bg-secondary/50 border border-border">
            <div className="flex items-center gap-1.5 mb-1">
              <Package className="h-3 w-3 text-primary" />
              <p className="text-[10px] font-medium text-muted-foreground">Production</p>
            </div>
            <p className="text-lg font-bold text-foreground">{machine.productionRate}</p>
            <p className="text-[10px] text-muted-foreground">units/hr</p>
          </div>
        </div>

        <div className="space-y-1.5 pt-2 border-t border-border">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Quality Score</span>
            <span className="text-sm font-semibold text-status-running">{machine.qualityScore}%</span>
          </div>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1.5">
              <Wrench className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Last Maintenance</span>
            </div>
            <span className="text-xs font-medium text-foreground">{machine.lastMaintenance}</span>
          </div>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1.5">
              <Wrench className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Next Scheduled</span>
            </div>
            <span
              className={cn(
                "text-xs font-medium",
                machine.nextMaintenance === "Overdue" ? "text-status-fault" : "text-primary",
              )}
            >
              {machine.nextMaintenance}
            </span>
          </div>
        </div>
      </div>
    </Card>
  )
}

export default function CrumpetPlantPage() {
  const overallEfficiency = Math.round(
    [...mixingMachines, ...bakingMachines, ...packagingMachines].reduce((acc, m) => acc + m.efficiency, 0) /
      (mixingMachines.length + bakingMachines.length + packagingMachines.length),
  )

  return (
    <DashboardLayout>
      <div className="h-full flex flex-col gap-4 overflow-hidden">
        <div className="flex items-center gap-3 flex-shrink-0">
          <Link href="/">
            <Button variant="outline" size="icon" className="rounded-full bg-transparent">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Crumpet Plant</h1>
            <p className="text-muted-foreground text-sm">
              Machine-by-machine breakdown • Overall: {overallEfficiency}% efficiency
            </p>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3">
        <section className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="h-6 w-1 bg-primary rounded-full" />
            <h2 className="text-xl font-semibold text-foreground">Mixing Area</h2>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {mixingMachines.map((machine) => (
              <MachineCard key={machine.id} machine={machine} />
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="h-6 w-1 bg-primary rounded-full" />
            <h2 className="text-xl font-semibold text-foreground">Baking Area</h2>
          </div>
          <div className="grid gap-3 lg:grid-cols-3">
            {bakingMachines.map((machine) => (
              <MachineCard key={machine.id} machine={machine} />
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="h-6 w-1 bg-primary rounded-full" />
            <h2 className="text-xl font-semibold text-foreground">Packaging Area</h2>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {packagingMachines.map((machine) => (
              <MachineCard key={machine.id} machine={machine} />
            ))}
          </div>
        </section>
        </div>
      </div>
    </DashboardLayout>
  )
}
