"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Save, Calendar } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface ManualMetrics {
  metric_date: string
  bread_plant_damage_percent: number | null
  crumpet_plant_damage_percent: number | null
  zm01_count: number | null
  zm02_count: number | null
  zm02_compliance_percent: number | null
}

export function ManualMetricsForm() {
  const { toast } = useToast()
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [metrics, setMetrics] = useState<ManualMetrics>({
    metric_date: date,
    bread_plant_damage_percent: null,
    crumpet_plant_damage_percent: null,
    zm01_count: null,
    zm02_count: null,
    zm02_compliance_percent: null,
  })
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Load metrics for selected date
  useEffect(() => {
    loadMetrics()
  }, [date])

  const loadMetrics = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/kpis/manual-metrics?date=${date}`)
      if (response.ok) {
        const data = await response.json()
        setMetrics(data)
      } else {
        // No metrics for this date, reset to null
        setMetrics({
          metric_date: date,
          bread_plant_damage_percent: null,
          crumpet_plant_damage_percent: null,
          zm01_count: null,
          zm02_count: null,
          zm02_compliance_percent: null,
        })
      }
    } catch (error) {
      console.error('Failed to load metrics:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const response = await fetch('/api/kpis/manual-metrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          metric_date: date,
          bread_plant_damage_percent: metrics.bread_plant_damage_percent,
          crumpet_plant_damage_percent: metrics.crumpet_plant_damage_percent,
          zm01_count: metrics.zm01_count,
          zm02_count: metrics.zm02_count,
          zm02_compliance_percent: metrics.zm02_compliance_percent,
        }),
      })

      if (response.ok) {
        toast({
          title: "Metrics saved",
          description: `Manual metrics for ${date} have been saved successfully.`,
        })
      } else {
        throw new Error('Failed to save metrics')
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save metrics. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const updateMetric = (field: keyof ManualMetrics, value: string) => {
    const numValue = value === '' ? null : parseFloat(value)
    setMetrics(prev => ({
      ...prev,
      [field]: numValue
    }))
  }

  return (
    <Card className="bg-card border-border p-6">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Manual Metrics Input</h2>
          <p className="text-sm text-muted-foreground">
            Enter manual metrics for ZM01, ZM02, and damage data that aren't yet in the database
          </p>
        </div>

        {/* Date Selector */}
        <div className="space-y-2">
          <Label htmlFor="metric-date" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Date
          </Label>
          <Input
            id="metric-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="max-w-xs"
          />
        </div>

        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading metrics...</div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {/* Plant Damage Metrics */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground">Plant Damage (%)</h3>
              
              <div className="space-y-2">
                <Label htmlFor="bread-damage">Bread Plant Damage %</Label>
                <Input
                  id="bread-damage"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  placeholder="e.g., 1.4"
                  value={metrics.bread_plant_damage_percent ?? ''}
                  onChange={(e) => updateMetric('bread_plant_damage_percent', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="crumpet-damage">Crumpet Plant Damage %</Label>
                <Input
                  id="crumpet-damage"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  placeholder="e.g., 1.8"
                  value={metrics.crumpet_plant_damage_percent ?? ''}
                  onChange={(e) => updateMetric('crumpet_plant_damage_percent', e.target.value)}
                />
              </div>
            </div>

            {/* Maintenance Metrics */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground">Maintenance Metrics</h3>
              
              <div className="space-y-2">
                <Label htmlFor="zm01-count">ZM01 Count</Label>
                <Input
                  id="zm01-count"
                  type="number"
                  min="0"
                  placeholder="e.g., 15"
                  value={metrics.zm01_count ?? ''}
                  onChange={(e) => updateMetric('zm01_count', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="zm02-count">ZM02 Count</Label>
                <Input
                  id="zm02-count"
                  type="number"
                  min="0"
                  placeholder="e.g., 6"
                  value={metrics.zm02_count ?? ''}
                  onChange={(e) => updateMetric('zm02_count', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="zm02-compliance">ZM02 Compliance %</Label>
                <Input
                  id="zm02-compliance"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  placeholder="e.g., 93"
                  value={metrics.zm02_compliance_percent ?? ''}
                  onChange={(e) => updateMetric('zm02_compliance_percent', e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Save Button */}
        <div className="flex justify-end pt-4 border-t border-border">
          <Button
            onClick={handleSave}
            disabled={isSaving || isLoading}
            className="gap-2"
          >
            <Save className="h-4 w-4" />
            {isSaving ? 'Saving...' : 'Save Metrics'}
          </Button>
        </div>
      </div>
    </Card>
  )
}


