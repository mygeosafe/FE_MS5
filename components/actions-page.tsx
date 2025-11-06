"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Search, ChevronDown, Plus, Clock, AlertCircle, GripVertical } from "lucide-react"
import { cn } from "@/lib/utils"
import { AddActionDrawer } from "@/components/add-action-drawer"
import { UpdateStatusDialog } from "@/components/update-status-dialog"
import { ActivityLog } from "@/components/activity-log"
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import {
  type Action,
  type ActionCategory,
  type SuggestedAction,
  fetchActions,
  fetchSuggestedActions,
  updateActionsPriorityOrder,
} from "@/lib/api/actions"

const priorityConfig = {
  high: { color: "text-destructive", bg: "bg-destructive/10" },
  medium: { color: "text-status-stopped", bg: "bg-status-stopped/10" },
  low: { color: "text-status-running", bg: "bg-status-running/10" },
}

const statusConfig = {
  pending: { label: "Pending", color: "text-muted-foreground", bg: "bg-muted" },
  "in-progress": { label: "In Progress", color: "text-status-stopped", bg: "bg-status-stopped/10" },
  "awaiting-parts": { label: "Awaiting Parts", color: "text-status-stopped", bg: "bg-status-stopped/10" },
  complete: { label: "Complete", color: "text-status-running", bg: "bg-status-running/10" },
}

export function ActionsPage() {
  const [selectedAction, setSelectedAction] = useState<number | null>(null)
  const [activeTab, setActiveTab] = useState<ActionCategory | "suggested">("daily")
  const [searchQuery, setSearchQuery] = useState("")
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false)
  const [actionToUpdate, setActionToUpdate] = useState<Action | null>(null)
  const [actions, setActions] = useState<Action[]>([])
  const [suggestedActions, setSuggestedActions] = useState<SuggestedAction[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [mounted, setMounted] = useState(false)

  // Ensure component is mounted (prevents hydration issues)
  useEffect(() => {
    setMounted(true)
  }, [])

  // Load actions on mount and when drawer closes
  useEffect(() => {
    loadActions()
  }, [])

  const loadActions = async () => {
    setIsLoading(true)
    try {
      const [actionsData, suggestedData] = await Promise.all([
        fetchActions(),
        fetchSuggestedActions(),
      ])
      setActions(actionsData)
      setSuggestedActions(suggestedData)
    } catch (error) {
      console.error("Failed to load actions:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleActionCreated = () => {
    loadActions()
  }

  const handleActionUpdated = () => {
    loadActions()
  }

  const handleUpdateStatusClick = (action: Action, e: React.MouseEvent) => {
    e.stopPropagation() // Prevent the card from collapsing
    setActionToUpdate(action)
    setUpdateDialogOpen(true)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (!over || active.id === over.id) {
      return
    }

    const oldIndex = filteredActions.findIndex((action) => action.id === active.id)
    const newIndex = filteredActions.findIndex((action) => action.id === over.id)

    if (oldIndex === -1 || newIndex === -1) {
      return
    }

    // Reorder locally and update priority order
    const reordered = arrayMove(filteredActions, oldIndex, newIndex).map((action, index) => ({
      ...action,
      priorityOrder: index + 1, // Update priority order (1-based)
    }))
    
    // Update local state immediately for smooth UX
    setActions((prev) => {
      const nonDaily = prev.filter((a) => a.category !== "daily")
      return [...nonDaily, ...reordered]
    })

    // Update priority order on server
    const orderedIds = reordered.map((action) => action.id)
    try {
      await updateActionsPriorityOrder(orderedIds)
    } catch (error) {
      console.error("Failed to update priority order:", error)
      // Optionally reload actions on error to revert
      loadActions()
    }
  }

  const getFilteredActions = () => {
    let filtered = actions

    // Filter by category/tab
    if (activeTab !== "suggested") {
      filtered = filtered.filter((action) => action.category === activeTab)
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(
        (action) =>
          action.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          action.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          action.owner.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Sort daily actions by priority order
    if (activeTab === "daily") {
      filtered = filtered.sort((a, b) => (a.priorityOrder || 999) - (b.priorityOrder || 999))
    }

    return filtered
  }

  const filteredActions = getFilteredActions()

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden">
      <div className="flex-shrink-0">
        <div className="flex items-start justify-between mb-1">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-1">Actions</h1>
            <p className="text-muted-foreground text-sm">Track and manage all production and maintenance actions</p>
          </div>
          <Button onClick={() => setDrawerOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Action
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <Card className="bg-card border-border p-3 flex-shrink-0">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search actions..."
            className="pl-9 bg-secondary border-border"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </Card>

      {/* Tabs */}
      {!mounted ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      ) : (
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as ActionCategory | "suggested")} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="flex-shrink-0">
            <TabsTrigger value="daily">Daily</TabsTrigger>
            <TabsTrigger value="medium-term">Medium Term</TabsTrigger>
            <TabsTrigger value="long-term">Long Term</TabsTrigger>
            <TabsTrigger value="suggested">Suggested</TabsTrigger>
          </TabsList>

        {/* Daily Tab */}
        <TabsContent value="daily" className="flex-1 min-h-0 overflow-y-auto mt-3">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredActions.map((a) => a.id)}
              strategy={verticalListSortingStrategy}
            >
              <ActionsList
                actions={filteredActions}
                selectedAction={selectedAction}
                onSelectAction={setSelectedAction}
                onUpdateStatusClick={handleUpdateStatusClick}
                isLoading={isLoading}
                isDraggable={true}
              />
            </SortableContext>
          </DndContext>
        </TabsContent>

        {/* Medium Term Tab */}
        <TabsContent value="medium-term" className="flex-1 min-h-0 overflow-y-auto mt-3">
          <ActionsList
            actions={filteredActions}
            selectedAction={selectedAction}
            onSelectAction={setSelectedAction}
            onUpdateStatusClick={handleUpdateStatusClick}
            isLoading={isLoading}
            isDraggable={false}
          />
        </TabsContent>

        {/* Long Term Tab */}
        <TabsContent value="long-term" className="flex-1 min-h-0 overflow-y-auto mt-3">
          <ActionsList
            actions={filteredActions}
            selectedAction={selectedAction}
            onSelectAction={setSelectedAction}
            onUpdateStatusClick={handleUpdateStatusClick}
            isLoading={isLoading}
            isDraggable={false}
          />
        </TabsContent>

        {/* Suggested Tab */}
        <TabsContent value="suggested" className="flex-1 min-h-0 overflow-y-auto mt-3">
          <SuggestedActionsList
            suggestedActions={suggestedActions}
            isLoading={isLoading}
          />
        </TabsContent>
        </Tabs>
      )}

      {/* Add Action Drawer */}
      <AddActionDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onActionCreated={handleActionCreated}
      />

      {/* Update Status Dialog */}
      <UpdateStatusDialog
        open={updateDialogOpen}
        onOpenChange={setUpdateDialogOpen}
        action={actionToUpdate}
        onActionUpdated={handleActionUpdated}
      />
    </div>
  )
}

interface ActionsListProps {
  actions: Action[]
  selectedAction: number | null
  onSelectAction: (id: number | null) => void
  onUpdateStatusClick: (action: Action, e: React.MouseEvent) => void
  isLoading: boolean
  isDraggable: boolean
}

function ActionsList({ actions, selectedAction, onSelectAction, onUpdateStatusClick, isLoading, isDraggable }: ActionsListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-muted-foreground">Loading actions...</p>
      </div>
    )
  }

  if (actions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-muted-foreground mb-2">No actions found</p>
        <p className="text-sm text-muted-foreground">Create a new action to get started</p>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      {actions.map((action) => (
        isDraggable ? (
          <SortableActionItem
            key={action.id}
            action={action}
            isSelected={selectedAction === action.id}
            onSelect={() => onSelectAction(selectedAction === action.id ? null : action.id)}
            onUpdateStatusClick={onUpdateStatusClick}
          />
        ) : (
          <ActionItem
            key={action.id}
            action={action}
            isSelected={selectedAction === action.id}
            onSelect={() => onSelectAction(selectedAction === action.id ? null : action.id)}
            onUpdateStatusClick={onUpdateStatusClick}
          />
        )
      ))}
    </div>
  )
}

interface ActionItemProps {
  action: Action
  isSelected: boolean
  onSelect: () => void
  onUpdateStatusClick: (action: Action, e: React.MouseEvent) => void
  isDragging?: boolean
  dragHandleProps?: any
}

function ActionItem({ action, isSelected, onSelect, onUpdateStatusClick, isDragging, dragHandleProps }: ActionItemProps) {
  return (
    <Card
      className={cn(
        "bg-card border-border overflow-hidden transition-all hover:border-primary/50",
        isDragging && "opacity-50"
      )}
    >
      <div className="px-2.5 py-1.5">
        <div className="flex items-start gap-2">
          {/* Drag Handle */}
          {dragHandleProps && (
            <div
              {...dragHandleProps}
              className="flex items-center justify-center flex-shrink-0 cursor-grab active:cursor-grabbing pt-1"
              onClick={(e) => e.stopPropagation()}
            >
              <GripVertical className="h-4 w-4 text-muted-foreground" />
            </div>
          )}
          
          {/* Main Content */}
          <div className="flex-1 min-w-0 cursor-pointer" onClick={onSelect}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1 mb-0.5">
                  {action.priorityOrder && (
                    <span className="text-[9px] font-bold text-muted-foreground bg-muted px-1.5 py-0.5 rounded leading-none mr-0.5">
                      #{action.priorityOrder}
                    </span>
                  )}
                  <span
                    className={cn(
                      "text-[9px] font-semibold px-1 py-0.5 rounded uppercase leading-none",
                      priorityConfig[action.priority].color,
                      priorityConfig[action.priority].bg
                    )}
                  >
                    {action.priority}
                  </span>
                  <span
                    className={cn(
                      "text-[9px] font-medium px-1 py-0.5 rounded leading-none",
                      statusConfig[action.status].color,
                      statusConfig[action.status].bg
                    )}
                  >
                    {statusConfig[action.status].label}
                  </span>
                  <h3 className="text-sm font-semibold text-foreground leading-none ml-1">{action.title}</h3>
                </div>
                <p className="text-[11px] text-muted-foreground leading-tight line-clamp-1">{action.description}</p>
              </div>
              
              <div className="flex items-center gap-3 text-[11px] flex-shrink-0">
                <div className="text-right">
                  <div className="text-muted-foreground leading-tight">{action.owner}</div>
                </div>
                <div className="text-right">
                  <div className="text-foreground font-medium leading-tight whitespace-nowrap">
                    {new Date(action.dueDate).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </div>
                </div>
                {action.woNumber && (
                  <div className="text-foreground font-medium leading-tight">{action.woNumber}</div>
                )}
              <ChevronDown
                className={cn(
                  "h-3 w-3 text-muted-foreground transition-transform flex-shrink-0",
                  isSelected && "rotate-180"
                )}
              />
              </div>
            </div>

            {isSelected && (
              <div className="mt-6 pt-6 border-t border-border space-y-4">
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-2">Action Details</h4>
                  <div className="space-y-2 text-sm">
                    {action.longDescription && (
                      <div className="mb-3">
                        <p className="text-muted-foreground">{action.longDescription}</p>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Follow-up:</span>
                      <span className="text-foreground">
                        {new Date(action.followUpDate).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    {action.createdAt && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Created:</span>
                        <span className="text-foreground">
                          {new Date(action.createdAt).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    )}
                    {action.department && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Department:</span>
                        <span className="text-foreground">{action.department}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Activity Log */}
                <div className="border-t border-border pt-4">
                  <ActivityLog logs={action.activityLog} />
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="flex-1 bg-transparent"
                    onClick={(e) => onUpdateStatusClick(action, e)}
                  >
                    Update Status
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}

interface SortableActionItemProps {
  action: Action
  isSelected: boolean
  onSelect: () => void
  onUpdateStatusClick: (action: Action, e: React.MouseEvent) => void
}

function SortableActionItem({ action, isSelected, onSelect, onUpdateStatusClick }: SortableActionItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: action.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div ref={setNodeRef} style={style}>
      <ActionItem
        action={action}
        isSelected={isSelected}
        onSelect={onSelect}
        onUpdateStatusClick={onUpdateStatusClick}
        isDragging={isDragging}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  )
}

interface SuggestedActionsListProps {
  suggestedActions: SuggestedAction[]
  isLoading: boolean
}

function SuggestedActionsList({ suggestedActions, isLoading }: SuggestedActionsListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-muted-foreground">Loading suggested actions...</p>
      </div>
    )
  }

  if (suggestedActions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-muted-foreground mb-2">No downtime events in the last 24 hours</p>
        <p className="text-sm text-muted-foreground">Suggested actions will appear here when downtime events are detected</p>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mb-1.5">
        <Clock className="h-3 w-3" />
        <span>Downtime events from the last 24 hours</span>
      </div>
      {suggestedActions.map((suggestion) => (
        <Card key={suggestion.id} className="bg-card border-border overflow-hidden">
          <div className="px-2.5 py-1.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1 mb-0.5">
                  <span className="text-[9px] font-medium px-1 py-0.5 rounded bg-status-stopped/10 text-status-stopped leading-none">
                    {suggestion.eventType}
                  </span>
                  <span className="text-[9px] text-muted-foreground leading-none">
                    {suggestion.duration} mins
                  </span>
                  <h3 className="text-sm font-semibold text-foreground leading-none ml-1">{suggestion.description}</h3>
                </div>
                <p className="text-[11px] text-muted-foreground leading-tight">
                  {suggestion.affectedLine} • {new Date(suggestion.timestamp).toLocaleString("en-GB", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <Button size="sm" variant="default" className="h-7 text-xs px-2">
                  Create Action
                </Button>
                <Button size="sm" variant="outline" className="bg-transparent h-7 text-xs px-2">
                  View Details
                </Button>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
