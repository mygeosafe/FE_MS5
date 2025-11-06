"use client"

import { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Settings as SettingsIcon } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"

export default function SettingsPage() {
  const [configMode, setConfigMode] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchConfigMode()
  }, [])

  async function fetchConfigMode() {
    try {
      const response = await fetch('/api/settings/config-mode')
      const data = await response.json()
      setConfigMode(data.configMode)
    } catch (error) {
      console.error('Failed to fetch config mode:', error)
      toast.error('Failed to load settings')
    } finally {
      setLoading(false)
    }
  }

  async function toggleConfigMode(enabled: boolean) {
    try {
      const response = await fetch('/api/settings/config-mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled })
      })

      if (!response.ok) {
        throw new Error('Failed to update config mode')
      }

      setConfigMode(enabled)
      toast.success(enabled ? 'Config mode enabled' : 'Config mode disabled')
    } catch (error) {
      console.error('Failed to toggle config mode:', error)
      toast.error('Failed to update config mode')
    }
  }

  return (
    <DashboardLayout>
      <div className="h-full flex flex-col gap-6 overflow-hidden">
        <div className="flex items-center gap-3 flex-shrink-0">
          <Link href="/">
            <Button variant="outline" size="icon" className="rounded-full bg-transparent">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <SettingsIcon className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold text-foreground">Settings</h1>
              <p className="text-muted-foreground text-sm">
                Configure application settings and preferences
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="max-w-2xl">
            <Card className="p-6">
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-foreground mb-2">
                    Machine Configuration
                  </h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    Control whether machine areas and individual machines can be edited
                  </p>
                </div>

                <div className="flex items-center justify-between p-4 border border-border rounded-lg bg-secondary/30">
                  <div className="flex-1">
                    <Label htmlFor="config-mode" className="text-base font-medium text-foreground">
                      Configuration Mode
                    </Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      Enable to add, edit, or remove machine areas and configurations
                    </p>
                  </div>
                  <Switch
                    id="config-mode"
                    checked={configMode}
                    onCheckedChange={toggleConfigMode}
                    disabled={loading}
                  />
                </div>

                {configMode && (
                  <div className="p-4 border border-primary/30 rounded-lg bg-primary/5">
                    <p className="text-sm text-foreground">
                      <strong>Config mode is active.</strong> You can now:
                    </p>
                    <ul className="text-sm text-muted-foreground mt-2 space-y-1 ml-5 list-disc">
                      <li>Add, edit, or remove machine areas</li>
                      <li>Add, edit, or remove individual machines</li>
                      <li>Configure machine tags and fault descriptions</li>
                      <li>Set up PM tracking schedules</li>
                    </ul>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

