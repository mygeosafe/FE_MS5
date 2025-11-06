"use client"

import { useState, useEffect } from "react"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Save, Upload } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { CSVFaultUpload } from "./csv-fault-upload"
import type { Tag, FaultTagUpload } from "@/lib/db/types"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface MachineConfigDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  machineId?: number | null
  areaId: number
  onSave?: () => void
}

export function MachineConfigDrawer({
  open,
  onOpenChange,
  machineId,
  areaId,
  onSave
}: MachineConfigDrawerProps) {
  const [loading, setLoading] = useState(false)
  const [tags, setTags] = useState<Tag[]>([])
  const [showCSVUpload, setShowCSVUpload] = useState(false)

  // Form state
  const [name, setName] = useState("")
  const [functionalLocation, setFunctionalLocation] = useState("")
  const [statusTagId, setStatusTagId] = useState<string>("")
  const [speedTagId, setSpeedTagId] = useState<string>("")
  const [plannedTagId, setPlannedTagId] = useState<string>("")
  const [plannedExpression, setPlannedExpression] = useState("")
  const [totalCountTagId, setTotalCountTagId] = useState<string>("")
  const [idealCycleTime, setIdealCycleTime] = useState("")
  const [qualityTagId, setQualityTagId] = useState<string>("")
  const [lastMaintenanceDate, setLastMaintenanceDate] = useState<Date | undefined>()
  const [maintenanceInterval, setMaintenanceInterval] = useState("7")

  useEffect(() => {
    if (open) {
      fetchTags()
      if (machineId) {
        fetchMachineConfig()
      } else {
        resetForm()
      }
    }
  }, [open, machineId])

  async function fetchTags() {
    try {
      const response = await fetch('/api/tags')
      if (response.ok) {
        const data = await response.json()
        setTags(data)
      }
    } catch (error) {
      console.error('Failed to fetch tags:', error)
    }
  }

  async function fetchMachineConfig() {
    if (!machineId) return

    try {
      const response = await fetch(`/api/machines/${machineId}`)
      if (response.ok) {
        const data = await response.json()
        
        setName(data.name || "")
        setFunctionalLocation(data.functional_location || "")
        setStatusTagId(data.status_tag_id?.toString() || "")
        setSpeedTagId(data.speed_tag_id?.toString() || "")
        setPlannedTagId(data.planned_tag_id?.toString() || "")
        setPlannedExpression(data.planned_expression || "")
        setTotalCountTagId(data.total_count_tag_id?.toString() || "")
        setIdealCycleTime(data.ideal_cycle_time?.toString() || "")
        setQualityTagId(data.quality_tag_id?.toString() || "")

        // Fetch PM data
        const pmResponse = await fetch(`/api/machines/${machineId}/pm`)
        if (pmResponse.ok) {
          const pmData = await pmResponse.json()
          if (pmData.last_maintenance_date) {
            setLastMaintenanceDate(new Date(pmData.last_maintenance_date))
          }
          setMaintenanceInterval(pmData.maintenance_interval_days?.toString() || "7")
        }
      }
    } catch (error) {
      console.error('Failed to fetch machine config:', error)
      toast.error('Failed to load machine configuration')
    }
  }

  function resetForm() {
    setName("")
    setFunctionalLocation("")
    setStatusTagId("")
    setSpeedTagId("")
    setPlannedTagId("")
    setPlannedExpression("")
    setTotalCountTagId("")
    setIdealCycleTime("")
    setQualityTagId("")
    setLastMaintenanceDate(undefined)
    setMaintenanceInterval("7")
  }

  async function handleSave() {
    if (!name) {
      toast.error('Machine name is required')
      return
    }

    setLoading(true)
    try {
      let finalMachineId = machineId

      // If creating new machine
      if (!machineId) {
        // Create machine config first
        const createResponse = await fetch(`/api/areas/${areaId}/machines`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            machine_name: name,
            plc_id: 1 // Default PLC, could be made configurable
          })
        })

        if (!createResponse.ok) {
          throw new Error('Failed to create machine')
        }

        const { machineConfigId } = await createResponse.json()
        finalMachineId = machineConfigId
      }

      // Update display config
      const updateResponse = await fetch(`/api/machines/${finalMachineId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          functional_location: functionalLocation,
          status_tag_id: statusTagId ? parseInt(statusTagId) : null,
          speed_tag_id: speedTagId ? parseInt(speedTagId) : null,
          planned_tag_id: plannedTagId ? parseInt(plannedTagId) : null,
          planned_expression: plannedExpression || null,
          total_count_tag_id: totalCountTagId ? parseInt(totalCountTagId) : null,
          ideal_cycle_time: idealCycleTime ? parseFloat(idealCycleTime) : null,
          quality_tag_id: qualityTagId ? parseInt(qualityTagId) : null,
        })
      })

      if (!updateResponse.ok) {
        throw new Error('Failed to update machine configuration')
      }

      // Update PM tracking
      await fetch(`/api/machines/${finalMachineId}/pm`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          last_maintenance_date: lastMaintenanceDate?.toISOString().split('T')[0],
          maintenance_interval_days: parseInt(maintenanceInterval)
        })
      })

      toast.success(machineId ? 'Machine updated successfully' : 'Machine created successfully')
      onSave?.()
      onOpenChange(false)
    } catch (error) {
      console.error('Failed to save machine:', error)
      toast.error('Failed to save machine configuration')
    } finally {
      setLoading(false)
    }
  }

  async function handleFaultTagsUpload(faultTags: FaultTagUpload[]) {
    if (!machineId) {
      toast.error('Please save the machine first before uploading fault tags')
      return
    }

    try {
      const response = await fetch(`/api/machines/${machineId}/fault-tags/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          faultTags,
          replaceExisting: true
        })
      })

      if (!response.ok) {
        throw new Error('Failed to upload fault tags')
      }

      const result = await response.json()
      toast.success(`Uploaded ${result.added} fault tags`)
      setShowCSVUpload(false)
    } catch (error) {
      console.error('Failed to upload fault tags:', error)
      toast.error('Failed to upload fault tags')
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[50vw] sm:max-w-[50vw] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{machineId ? 'Edit Machine' : 'Add Machine'}</SheetTitle>
          <SheetDescription>
            Configure machine tags, fault descriptions, and PM schedule
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="basic">Basic</TabsTrigger>
              <TabsTrigger value="tags">Tags</TabsTrigger>
              <TabsTrigger value="faults">Faults</TabsTrigger>
              <TabsTrigger value="pm">PM</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="name">Machine Name *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Mixer 1"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="functional-location">Functional Location</Label>
                <Input
                  id="functional-location"
                  value={functionalLocation}
                  onChange={(e) => setFunctionalLocation(e.target.value)}
                  placeholder="e.g., MX-01"
                />
              </div>
            </TabsContent>

            <TabsContent value="tags" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="status-tag">Status Tag</Label>
                <Select value={statusTagId} onValueChange={setStatusTagId}>
                  <SelectTrigger id="status-tag">
                    <SelectValue placeholder="Select status tag" />
                  </SelectTrigger>
                  <SelectContent>
                    {tags.map(tag => (
                      <SelectItem key={tag.id} value={tag.id.toString()}>
                        {tag.tag_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="speed-tag">Speed Tag (units/hr)</Label>
                <Select value={speedTagId} onValueChange={setSpeedTagId}>
                  <SelectTrigger id="speed-tag">
                    <SelectValue placeholder="Select speed tag" />
                  </SelectTrigger>
                  <SelectContent>
                    {tags.map(tag => (
                      <SelectItem key={tag.id} value={tag.id.toString()}>
                        {tag.tag_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="planned-tag">Planned Tag</Label>
                <Select value={plannedTagId} onValueChange={setPlannedTagId}>
                  <SelectTrigger id="planned-tag">
                    <SelectValue placeholder="Select planned tag" />
                  </SelectTrigger>
                  <SelectContent>
                    {tags.map(tag => (
                      <SelectItem key={tag.id} value={tag.id.toString()}>
                        {tag.tag_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="planned-expression">Planned Expression</Label>
                <Input
                  id="planned-expression"
                  value={plannedExpression}
                  onChange={(e) => setPlannedExpression(e.target.value)}
                  placeholder="e.g., IF Tag_001 NEQ 46 THEN True"
                />
                <p className="text-xs text-muted-foreground">
                  Format: IF Tag_XXX OPERATOR VALUE THEN True/False
                </p>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="total-count-tag">Total Count Tag</Label>
                <Select value={totalCountTagId} onValueChange={setTotalCountTagId}>
                  <SelectTrigger id="total-count-tag">
                    <SelectValue placeholder="Select total count tag" />
                  </SelectTrigger>
                  <SelectContent>
                    {tags.map(tag => (
                      <SelectItem key={tag.id} value={tag.id.toString()}>
                        {tag.tag_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="ideal-cycle-time">Ideal Cycle Time (seconds)</Label>
                <Input
                  id="ideal-cycle-time"
                  type="number"
                  step="0.01"
                  value={idealCycleTime}
                  onChange={(e) => setIdealCycleTime(e.target.value)}
                  placeholder="e.g., 2.5"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="quality-tag">Quality Tag (optional)</Label>
                <Select value={qualityTagId} onValueChange={setQualityTagId}>
                  <SelectTrigger id="quality-tag">
                    <SelectValue placeholder="Select quality tag" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {tags.map(tag => (
                      <SelectItem key={tag.id} value={tag.id.toString()}>
                        {tag.tag_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>

            <TabsContent value="faults" className="space-y-4 mt-4">
              {!machineId && (
                <div className="p-4 border border-amber-500/30 rounded-lg bg-amber-500/10">
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    Save the machine configuration first before uploading fault tags.
                  </p>
                </div>
              )}

              {machineId && !showCSVUpload && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setShowCSVUpload(true)}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Fault Tags from CSV
                </Button>
              )}

              {machineId && showCSVUpload && (
                <CSVFaultUpload
                  onUploadComplete={handleFaultTagsUpload}
                  onCancel={() => setShowCSVUpload(false)}
                />
              )}
            </TabsContent>

            <TabsContent value="pm" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Last Maintenance Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !lastMaintenanceDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {lastMaintenanceDate ? (
                        format(lastMaintenanceDate, "PPP")
                      ) : (
                        <span>Pick a date</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={lastMaintenanceDate}
                      onSelect={setLastMaintenanceDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label htmlFor="maintenance-interval">Maintenance Interval (days)</Label>
                <Input
                  id="maintenance-interval"
                  type="number"
                  value={maintenanceInterval}
                  onChange={(e) => setMaintenanceInterval(e.target.value)}
                  placeholder="7"
                />
              </div>

              {lastMaintenanceDate && maintenanceInterval && (
                <div className="p-4 border rounded-lg bg-secondary/30">
                  <p className="text-sm font-medium">Next Scheduled Maintenance</p>
                  <p className="text-lg font-bold text-primary mt-1">
                    {format(
                      new Date(lastMaintenanceDate.getTime() + parseInt(maintenanceInterval) * 24 * 60 * 60 * 1000),
                      "PPP"
                    )}
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>

          <Separator />

          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={loading} className="flex-1">
              <Save className="h-4 w-4 mr-2" />
              {loading ? 'Saving...' : 'Save Machine'}
            </Button>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

