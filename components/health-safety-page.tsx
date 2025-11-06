"use client"

import { Card } from "@/components/ui/card"
import { Shield, AlertTriangle, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"

const safetyMetrics = [
  {
    title: "Days Since Last Incident",
    value: "127",
    trend: "up",
    description: "Target: 365 days",
  },
  {
    title: "Safety Compliance Rate",
    value: "98.5%",
    trend: "up",
    description: "All safety checks completed",
  },
  {
    title: "Active Safety Campaigns",
    value: "3",
    trend: "neutral",
    description: "Ongoing initiatives",
  },
  {
    title: "PPE Compliance",
    value: "100%",
    trend: "up",
    description: "All areas compliant",
  },
]

const recentIncidents = [
  {
    id: 1,
    title: "Minor slip hazard reported",
    severity: "low",
    date: "127 days ago",
    status: "resolved",
    area: "Packaging Area",
  },
  {
    id: 2,
    title: "Near miss - forklift operation",
    severity: "medium",
    date: "145 days ago",
    status: "resolved",
    area: "Warehouse",
  },
]

const activeCampaigns = [
  {
    id: 1,
    title: "Winter Safety Awareness",
    description: "Focus on slip prevention and cold weather PPE",
    startDate: "1 Nov 2025",
    endDate: "28 Feb 2026",
    progress: 15,
  },
  {
    id: 2,
    title: "Machinery Safety Refresh",
    description: "Updated training on all production equipment",
    startDate: "15 Oct 2025",
    endDate: "15 Dec 2025",
    progress: 65,
  },
  {
    id: 3,
    title: "Emergency Response Drills",
    description: "Quarterly fire and evacuation procedures",
    startDate: "1 Nov 2025",
    endDate: "30 Nov 2025",
    progress: 40,
  },
]

export function HealthSafetyPage() {
  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden">
      <div className="flex-shrink-0">
        <h1 className="text-3xl font-bold text-foreground mb-1">Health & Safety</h1>
        <p className="text-muted-foreground text-sm">Safety metrics, incidents, and ongoing campaigns</p>
      </div>

      {/* Safety Metrics */}
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4 flex-shrink-0">
        {safetyMetrics.map((metric) => (
          <Card key={metric.title} className="bg-card border-border p-4">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">{metric.title}</p>
              <p className="text-3xl font-bold text-foreground">{metric.value}</p>
              <p className="text-xs text-muted-foreground">{metric.description}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Active Campaigns */}
      <Card className="bg-card border-border flex-1 min-h-0 overflow-y-auto">
        <div className="p-4">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-semibold text-foreground">Active Safety Campaigns</h2>
          </div>

          <div className="space-y-3">
            {activeCampaigns.map((campaign) => (
              <div key={campaign.id} className="rounded-lg bg-secondary/50 p-3 transition-all hover:bg-secondary">
                <div className="space-y-3">
                  <div>
                    <h3 className="font-medium text-foreground mb-1">{campaign.title}</h3>
                    <p className="text-sm text-muted-foreground">{campaign.description}</p>
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {campaign.startDate} - {campaign.endDate}
                    </span>
                    <span className="font-medium text-foreground">{campaign.progress}%</span>
                  </div>

                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-primary transition-all" style={{ width: `${campaign.progress}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Recent Incidents */}
      <Card className="bg-card border-border flex-1 min-h-0 overflow-y-auto">
        <div className="p-4">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-semibold text-foreground">Recent Incidents</h2>
          </div>

          <div className="space-y-2">
            {recentIncidents.map((incident) => (
              <div key={incident.id} className="rounded-lg bg-secondary/50 p-3 transition-all hover:bg-secondary">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={cn(
                          "text-xs font-medium px-2 py-1 rounded uppercase",
                          incident.severity === "low"
                            ? "bg-status-running/10 text-status-running"
                            : "bg-status-stopped/10 text-status-stopped",
                        )}
                      >
                        {incident.severity}
                      </span>
                      <span className="text-xs text-muted-foreground">{incident.area}</span>
                    </div>
                    <h3 className="font-medium text-foreground mb-1">{incident.title}</h3>
                    <p className="text-xs text-muted-foreground">{incident.date}</p>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-status-running flex-shrink-0 ml-2" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  )
}
