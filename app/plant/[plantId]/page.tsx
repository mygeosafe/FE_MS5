"use client"

import { useEffect, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ArrowLeft, Plus, Edit, Trash2 } from "lucide-react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { DashboardLayout } from "@/components/dashboard-layout"
import { MachineCard } from "@/components/machine-card"
import { MachineConfigDrawer } from "@/components/machine-config-drawer"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import type { AreaWithMachines, MachineWithDetails } from "@/lib/db/types"

interface Plant {
  id: number
  name: string
}

interface AreaData {
  id: number
  name: string
  machines: MachineWithDetails[]
}

export default function PlantPage() {
  const params = useParams()
  const plantId = params.plantId as string

  const [plant, setPlant] = useState<Plant | null>(null)
  const [areas, setAreas] = useState<AreaData[]>([])
  const [configMode, setConfigMode] = useState(false)
  const [loading, setLoading] = useState(true)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedMachine, setSelectedMachine] = useState<number | null>(null)
  const [selectedArea, setSelectedArea] = useState<number | null>(null)
  const [deleteDialog, setDeleteDialog] = useState<{ type: 'area' | 'machine', id: number } | null>(null)
  const [editingArea, setEditingArea] = useState<number | null>(null)
  const [editAreaName, setEditAreaName] = useState("")
  const [newAreaName, setNewAreaName] = useState("")
  const [showNewArea, setShowNewArea] = useState(false)

  useEffect(() => {
    fetchPlant()
    fetchAreas()
    fetchConfigMode()
  }, [plantId])

  async function fetchPlant() {
    try {
      const response = await fetch('/api/plants')
      const plants = await response.json()
      const currentPlant = plants.find((p: Plant) => p.id === parseInt(plantId))
      setPlant(currentPlant || null)
    } catch (error) {
      console.error('Failed to fetch plant:', error)
    }
  }

  async function fetchAreas() {
    try {
      setLoading(true)
      const response = await fetch(`/api/plants/${plantId}/areas`)
      if (response.ok) {
        const areasData = await response.json()
        
        // Fetch machines for each area
        const areasWithMachines = await Promise.all(
          areasData.map(async (area: any) => {
            const machinesResponse = await fetch(`/api/areas/${area.id}/machines`)
            const machines = machinesResponse.ok ? await machinesResponse.json() : []
            return { ...area, machines }
          })
        )
        
        setAreas(areasWithMachines)
      }
    } catch (error) {
      console.error('Failed to fetch areas:', error)
      toast.error('Failed to load plant areas')
    } finally {
      setLoading(false)
    }
  }

  async function fetchConfigMode() {
    try {
      const response = await fetch('/api/settings/config-mode')
      const data = await response.json()
      setConfigMode(data.configMode)
    } catch (error) {
      console.error('Failed to fetch config mode:', error)
    }
  }

  function handleAddMachine(areaId: number) {
    setSelectedArea(areaId)
    setSelectedMachine(null)
    setDrawerOpen(true)
  }

  function handleEditMachine(machineId: number, areaId: number) {
    setSelectedArea(areaId)
    setSelectedMachine(machineId)
    setDrawerOpen(true)
  }

  function handleDeleteMachine(machineId: number) {
    setDeleteDialog({ type: 'machine', id: machineId })
  }

  async function confirmDelete() {
    if (!deleteDialog) return

    try {
      if (deleteDialog.type === 'area') {
        const response = await fetch(`/api/plants/${plantId}/areas?areaId=${deleteDialog.id}`, {
          method: 'DELETE'
        })

        if (!response.ok) {
          throw new Error('Failed to delete area')
        }

        toast.success('Area deleted successfully')
      } else {
        const response = await fetch(`/api/machines/${deleteDialog.id}`, {
          method: 'DELETE'
        })

        if (!response.ok) {
          throw new Error('Failed to delete machine')
        }

        toast.success('Machine deleted successfully')
      }

      fetchAreas()
    } catch (error) {
      console.error('Delete failed:', error)
      toast.error(`Failed to delete ${deleteDialog.type}`)
    } finally {
      setDeleteDialog(null)
    }
  }

  async function handleAddArea() {
    if (!newAreaName.trim()) {
      toast.error('Area name is required')
      return
    }

    try {
      const response = await fetch(`/api/plants/${plantId}/areas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newAreaName })
      })

      if (!response.ok) {
        throw new Error('Failed to create area')
      }

      toast.success('Area created successfully')
      setNewAreaName("")
      setShowNewArea(false)
      fetchAreas()
    } catch (error) {
      console.error('Failed to create area:', error)
      toast.error('Failed to create area')
    }
  }

  async function handleUpdateAreaName(areaId: number) {
    if (!editAreaName.trim()) {
      toast.error('Area name is required')
      return
    }

    try {
      const response = await fetch(`/api/plants/${plantId}/areas`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ areaId, name: editAreaName })
      })

      if (!response.ok) {
        throw new Error('Failed to update area')
      }

      toast.success('Area updated successfully')
      setEditingArea(null)
      fetchAreas()
    } catch (error) {
      console.error('Failed to update area:', error)
      toast.error('Failed to update area')
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </DashboardLayout>
    )
  }

  if (!plant) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <p className="text-muted-foreground">Plant not found</p>
        </div>
      </DashboardLayout>
    )
  }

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
            <h1 className="text-3xl font-bold text-foreground">{plant.name}</h1>
            <p className="text-muted-foreground text-sm">
              Machine-by-machine breakdown
            </p>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3">
          {areas.map((area) => (
            <section key={area.id} className="space-y-2">
              <div className="flex items-center gap-2 justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-1 bg-primary rounded-full" />
                  {editingArea === area.id ? (
                    <div className="flex items-center gap-2">
                      <Input
                        value={editAreaName}
                        onChange={(e) => setEditAreaName(e.target.value)}
                        className="h-8"
                        autoFocus
                      />
                      <Button size="sm" onClick={() => handleUpdateAreaName(area.id)}>
                        Save
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditingArea(null)}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <>
                      <h2 className="text-xl font-semibold text-foreground">{area.name}</h2>
                      {configMode && (
                        <div className="flex gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            onClick={() => {
                              setEditingArea(area.id)
                              setEditAreaName(area.name)
                            }}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            onClick={() => setDeleteDialog({ type: 'area', id: area.id })}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
                {configMode && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleAddMachine(area.id)}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Machine
                  </Button>
                )}
              </div>
              <div className="grid gap-3 lg:grid-cols-3">
                {area.machines.length === 0 && configMode ? (
                  <Card
                    className="p-8 border-dashed border-2 cursor-pointer hover:bg-secondary/50 transition-colors flex items-center justify-center"
                    onClick={() => handleAddMachine(area.id)}
                  >
                    <div className="text-center">
                      <Plus className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Add Machine</p>
                    </div>
                  </Card>
                ) : area.machines.length === 0 ? (
                  <Card className="p-8">
                    <p className="text-sm text-muted-foreground text-center">
                      No machines configured
                    </p>
                  </Card>
                ) : (
                  area.machines.map((machine) => (
                    <MachineCard
                      key={machine.id}
                      machineId={machine.machine_config_id}
                      machineName={machine.name}
                      functionalLocation={machine.functional_location || undefined}
                      configMode={configMode}
                      onEdit={() => handleEditMachine(machine.machine_config_id, area.id)}
                      onDelete={() => handleDeleteMachine(machine.machine_config_id)}
                    />
                  ))
                )}
              </div>
            </section>
          ))}

          {configMode && !showNewArea && (
            <Button
              variant="outline"
              className="w-full border-dashed border-2"
              onClick={() => setShowNewArea(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Area
            </Button>
          )}

          {configMode && showNewArea && (
            <Card className="p-4">
              <div className="flex items-center gap-2">
                <Input
                  value={newAreaName}
                  onChange={(e) => setNewAreaName(e.target.value)}
                  placeholder="Area name"
                  autoFocus
                />
                <Button onClick={handleAddArea}>Add</Button>
                <Button variant="ghost" onClick={() => {
                  setShowNewArea(false)
                  setNewAreaName("")
                }}>
                  Cancel
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>

      <MachineConfigDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        machineId={selectedMachine}
        areaId={selectedArea || 0}
        onSave={fetchAreas}
      />

      <AlertDialog open={!!deleteDialog} onOpenChange={() => setDeleteDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the {deleteDialog?.type}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  )
}

