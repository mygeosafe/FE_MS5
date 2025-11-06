"use client"
import { useState, useEffect } from "react"
import { PlantStatusCard } from "@/components/plant-status-card"
import { PriorityActionsCard } from "@/components/priority-actions-card"
import { ActiveCommsCard } from "@/components/active-comms-card"
import { AlertTriangle, TrendingUp, Activity } from "lucide-react"
import Link from "next/link"
import { fetchTopPriorityActions } from "@/lib/api/actions"

export function HomePage() {
  const [urgentCount, setUrgentCount] = useState(0)

  useEffect(() => {
    loadUrgentCount()
  }, [])

  const loadUrgentCount = async () => {
    try {
      const actions = await fetchTopPriorityActions(10)
      const urgent = actions.filter((a) => {
        const due = new Date(a.dueDate)
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        due.setHours(0, 0, 0, 0)
        return due.getTime() < today.getTime()
      }).length
      setUrgentCount(urgent)
    } catch (error) {
      console.error("Failed to load urgent count:", error)
    }
  }
  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden">
      <section className="flex-shrink-0">
        <div className="grid gap-3 md:grid-cols-3">
          <Link href="/plant/bread" className="block group">
            <div className="metric-card hover-lift clickable-card h-full">
              <div className="absolute top-0 right-0 w-32 h-32 bg-status-running/10 rounded-full blur-3xl -mr-16 -mt-16 transition-all group-hover:bg-status-running/20" />
              <div className="relative space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-status-running/10 ring-1 ring-status-running/20">
                    <Activity className="h-4 w-4 text-status-running" />
                  </div>
                  <span className="text-xs font-semibold text-muted-foreground">Bread Plant</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-foreground tabular-nums">91.3%</span>
                  <span className="text-xs text-status-running flex items-center gap-1 font-semibold">
                    <TrendingUp className="h-3.5 w-3.5" />
                    +1.8%
                  </span>
                </div>
              </div>
            </div>
          </Link>

          <Link href="/plant/crumpet" className="block group">
            <div className="metric-card hover-lift clickable-card h-full">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-16 -mt-16 transition-all group-hover:bg-primary/20" />
              <div className="relative space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-primary/10 ring-1 ring-primary/20">
                    <Activity className="h-4 w-4 text-primary" />
                  </div>
                  <span className="text-xs font-semibold text-muted-foreground">Crumpet Plant</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-foreground tabular-nums">88.3%</span>
                  <span className="text-xs text-status-stopped flex items-center gap-1 font-semibold">
                    <TrendingUp className="h-3.5 w-3.5" />
                    +0.5%
                  </span>
                </div>
              </div>
            </div>
          </Link>

          <Link href="/actions" className="block group">
            <div className="metric-card border-status-fault/30 bg-gradient-to-br from-card to-status-fault/5 h-full hover-lift clickable-card">
              <div className="absolute top-0 right-0 w-32 h-32 bg-status-fault/10 rounded-full blur-3xl -mr-16 -mt-16" />
              <div className="relative space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-status-fault/10 ring-1 ring-status-fault/20">
                    <AlertTriangle className="h-4 w-4 text-status-fault" />
                  </div>
                  <span className="text-xs font-semibold text-muted-foreground">Priority Actions</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-foreground tabular-nums">{urgentCount}</span>
                  <span className="text-xs text-muted-foreground">urgent</span>
                </div>
              </div>
            </div>
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-12 gap-3 flex-1 min-h-0">
        <div className="col-span-7 flex flex-col gap-3 min-h-0">
          <div className="flex-1 min-h-0">
            <PlantStatusCard
              plantName="Bread Plant"
              areas={[
                { name: "Mixing", status: "running", efficiency: 94, downtime: 0.2 },
                { name: "Baking", status: "running", efficiency: 92, downtime: 0.5 },
                { name: "Packaging", status: "stopped", efficiency: 88, downtime: 1.2 },
              ]}
            />
          </div>
          <div className="flex-1 min-h-0">
            <PlantStatusCard
              plantName="Crumpet Plant"
              areas={[
                { name: "Mixing", status: "running", efficiency: 96, downtime: 0.1 },
                { name: "Baking", status: "fault", efficiency: 78, downtime: 2.3 },
                { name: "Packaging", status: "running", efficiency: 91, downtime: 0.4 },
              ]}
            />
          </div>
        </div>

        <div className="col-span-5 flex flex-col gap-3 min-h-0">
          <div className="flex-1 min-h-0">
            <PriorityActionsCard />
          </div>
          <div className="flex-1 min-h-0">
            <ActiveCommsCard />
          </div>
        </div>
      </section>
    </div>
  )
}
