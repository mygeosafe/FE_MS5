"use client"

import { useState } from "react"
import { Calendar as CalendarIcon } from "lucide-react"
import { format } from "date-fns"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import {
  type ActionCategory,
  type ActionPriority,
  type CreateActionInput,
  TEAM_MEMBERS,
  calculateFollowUpDate,
  createAction,
} from "@/lib/api/actions"

interface AddActionDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onActionCreated?: () => void
}

export function AddActionDrawer({ open, onOpenChange, onActionCreated }: AddActionDrawerProps) {
  const [category, setCategory] = useState<ActionCategory>("daily")
  const [shortDescription, setShortDescription] = useState("")
  const [priority, setPriority] = useState<ActionPriority>("medium")
  const [owner, setOwner] = useState("")
  const [longDescription, setLongDescription] = useState("")
  const [woNumber, setWoNumber] = useState("")
  const [customDate, setCustomDate] = useState<Date | undefined>(undefined)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!shortDescription.trim() || !owner) {
      return
    }

    setIsSubmitting(true)
    
    try {
      const followUpDate = calculateFollowUpDate(category, customDate)
      
      const input: CreateActionInput = {
        category,
        title: shortDescription.trim(),
        priority,
        owner,
        shortDescription: shortDescription.trim(),
        longDescription: longDescription.trim(),
        woNumber: woNumber.trim() || undefined,
        followUpDate: followUpDate.toISOString(),
      }

      await createAction(input)
      
      // Reset form
      setCategory("daily")
      setShortDescription("")
      setPriority("medium")
      setOwner("")
      setLongDescription("")
      setWoNumber("")
      setCustomDate(undefined)
      
      onOpenChange(false)
      onActionCreated?.()
    } catch (error) {
      console.error("Failed to create action:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCategoryChange = (value: ActionCategory) => {
    setCategory(value)
    // Reset custom date when category changes
    setCustomDate(undefined)
  }

  const getFollowUpDateLabel = () => {
    if (category === "daily") {
      const date = calculateFollowUpDate("daily")
      return `Auto-set to ${format(date, "PPP 'at' HH:mm")}`
    }
    
    if (customDate) {
      return format(customDate, "PPP")
    }
    
    if (category === "medium-term") {
      return "Select date (max 7 days)"
    }
    
    return "Select follow-up date"
  }

  const getMaxDate = () => {
    if (category === "medium-term") {
      const maxDate = new Date()
      maxDate.setDate(maxDate.getDate() + 7)
      return maxDate
    }
    return undefined
  }

  const isFormValid = shortDescription.trim().length > 0 && 
                       shortDescription.trim().length <= 50 && 
                       owner.length > 0

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-[500px] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <SheetHeader>
            <SheetTitle>Add New Action</SheetTitle>
            <SheetDescription>
              Create a new action item with all required details
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-6 py-6">
            {/* Category Selection */}
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select value={category} onValueChange={handleCategoryChange}>
                <SelectTrigger id="category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="medium-term">Medium Term</SelectItem>
                  <SelectItem value="long-term">Long Term</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Determines the follow-up date and where the action is displayed
              </p>
            </div>

            {/* Short Description */}
            <div className="space-y-2">
              <Label htmlFor="short-description">
                Short Description * 
                <span className="text-muted-foreground ml-2 font-normal">
                  ({shortDescription.length}/50)
                </span>
              </Label>
              <Input
                id="short-description"
                placeholder="Brief description of the action"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value.slice(0, 50))}
                maxLength={50}
                required
              />
            </div>

            {/* Priority */}
            <div className="space-y-2">
              <Label htmlFor="priority">Priority *</Label>
              <Select value={priority} onValueChange={(value) => setPriority(value as ActionPriority)}>
                <SelectTrigger id="priority" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Owner/Assignee */}
            <div className="space-y-2">
              <Label htmlFor="owner">Assign To *</Label>
              <Select value={owner} onValueChange={setOwner}>
                <SelectTrigger id="owner" className="w-full">
                  <SelectValue placeholder="Select team member" />
                </SelectTrigger>
                <SelectContent>
                  {TEAM_MEMBERS.map((member) => (
                    <SelectItem key={member} value={member}>
                      {member}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Follow-up Date (conditional based on category) */}
            {category !== "daily" && (
              <div className="space-y-2">
                <Label>Follow-up Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !customDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {customDate ? format(customDate, "PPP") : getFollowUpDateLabel()}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={customDate}
                      onSelect={setCustomDate}
                      disabled={(date) => {
                        const today = new Date()
                        today.setHours(0, 0, 0, 0)
                        if (date < today) return true
                        
                        const maxDate = getMaxDate()
                        if (maxDate && date > maxDate) return true
                        
                        return false
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                {category === "daily" && (
                  <p className="text-xs text-muted-foreground">
                    {getFollowUpDateLabel()}
                  </p>
                )}
              </div>
            )}

            {category === "daily" && (
              <div className="space-y-2">
                <Label>Follow-up Date</Label>
                <p className="text-sm text-muted-foreground">
                  {getFollowUpDateLabel()}
                </p>
              </div>
            )}

            {/* Long Description */}
            <div className="space-y-2">
              <Label htmlFor="long-description">Detailed Description</Label>
              <Textarea
                id="long-description"
                placeholder="Add detailed information about this action..."
                value={longDescription}
                onChange={(e) => setLongDescription(e.target.value)}
                rows={4}
              />
            </div>

            {/* WO Number (Optional) */}
            <div className="space-y-2">
              <Label htmlFor="wo-number">Work Order Number</Label>
              <Input
                id="wo-number"
                placeholder="e.g., WO-2024-1234 (optional)"
                value={woNumber}
                onChange={(e) => setWoNumber(e.target.value)}
              />
            </div>
          </div>

          <SheetFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!isFormValid || isSubmitting}
            >
              {isSubmitting ? "Creating..." : "Create Action"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}

