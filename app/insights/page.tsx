"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { InsightsChat } from "@/components/insights-chat"
import { ReportBuilder } from "@/components/report-builder"
import { DashboardLayout } from "@/components/dashboard-layout"

export default function InsightsPage() {
  const [activeTab, setActiveTab] = useState<"chat" | "reports">("chat")

  return (
    <DashboardLayout>
      <div className="h-full flex flex-col gap-3 overflow-hidden">
        <div className="flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-1">Insights</h1>
            <p className="text-muted-foreground text-sm">
              AI-powered analysis and automated downtime reporting
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20">
            <p className="text-xs text-muted-foreground">AI Powered</p>
            <p className="text-sm font-semibold text-foreground">Beta</p>
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as "chat" | "reports")}
          className="flex-1 flex flex-col overflow-hidden"
        >
          <TabsList className="flex-shrink-0">
            <TabsTrigger value="chat">Chat</TabsTrigger>
            <TabsTrigger value="reports">Report Builder</TabsTrigger>
          </TabsList>

          <TabsContent value="chat" className="flex-1 min-h-0 overflow-hidden mt-3">
            <InsightsChat />
          </TabsContent>

          <TabsContent value="reports" className="flex-1 min-h-0 overflow-hidden mt-3">
            <ReportBuilder />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}


