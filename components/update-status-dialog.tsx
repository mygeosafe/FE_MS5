"use client"

import { useState } from "react"
import { Calendar as CalendarIcon } from "lucide-react"
import { format } from "date-fns"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import {
  type Action,
  type UpdateActionStatusInput,
  updateActionStatus,
} from "@/lib/api/actions"

interface UpdateStatusDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  action: Action | null
  onActionUpdated?: () => void
}

type ActionType = "continue" | "close" | "escalate" | "extend"

export function UpdateStatusDialog({
  open,
  onOpenChange,
  action,
  onActionUpdated,
}: UpdateStatusDialogProps) {
  const [actionType, setActionType] = useState<ActionType>("continue")
  const [note, setNote] = useState("")
  const [woNumber, setWoNumber] = useState("")
  const [closeOutDescription, setCloseOutDescription] = useState("")
  const [escalationReason, setEscalationReason] = useState("")
  const [extensionReason, setExtensionReason] = useState("")
  const [followUpDate, setFollowUpDate] = useState<Date | undefined>(undefined)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")

  const isDaily = action?.category === "daily"

  const resetForm = () => {
    setActionType("continue")
    setNote("")
    setWoNumber("")
    setCloseOutDescription("")
    setEscalationReason("")
    setExtensionReason("")
    setFollowUpDate(undefined)
    setError("")
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      resetForm()
    }
    onOpenChange(newOpen)
  }

  const validateForm = (): boolean => {
    setError("")

    if (actionType === "close") {
      if (!woNumber.trim()) {
        setError("WO number is required to close an action")
        return false
      }
      if (!closeOutDescription.trim()) {
        setError("Close out description is required")
        return false
      }
    }

    if (actionType === "escalate") {
      if (!escalationReason.trim()) {
        setError("Escalation reason is required")
        return false
      }
      if (!woNumber.trim()) {
        setError("WO number is required for escalation")
        return false
      }
      if (!followUpDate) {
        setError("Follow-up date is required for escalation")
        return false
      }
    }

    if (actionType === "extend") {
      if (!extensionReason.trim()) {
        setError("Extension reason is required")
        return false
      }
      if (!followUpDate) {
        setError("New follow-up date is required")
        return false
      }
    }

    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!action) return
    if (!validateForm()) return

    setIsSubmitting(true)
    setError("")

    try {
      const input: UpdateActionStatusInput = {
        actionType,
        author: "Tom Cotham", // In production, this would come from the logged-in user
        note: note.trim() || undefined,
        woNumber: woNumber.trim() || undefined,
        closeOutDescription: closeOutDescription.trim() || undefined,
        escalationReason: escalationReason.trim() || undefined,
        extensionReason: extensionReason.trim() || undefined,
        newFollowUpDate: followUpDate?.toISOString(),
      }

      await updateActionStatus(action.id, input)

      resetForm()
      onOpenChange(false)
      onActionUpdated?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update action")
    } finally {
      setIsSubmitting(false)
    }
  }

  const getMaxDate = () => {
    const maxDate = new Date()
    maxDate.setDate(maxDate.getDate() + 7)
    return maxDate
  }

  if (!action) return null

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Update Action Status</DialogTitle>
            <DialogDescription>
              Make changes to the action or add notes
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-4">
            {/* Action Type Selection */}
            <div className="space-y-3">
              <Label>Action Type</Label>
              <RadioGroup value={actionType} onValueChange={(value) => setActionType(value as ActionType)}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="continue" id="continue" />
                  <Label htmlFor="continue" className="font-normal cursor-pointer">
                    Continue - Add a note
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="close" id="close" />
                  <Label htmlFor="close" className="font-normal cursor-pointer">
                    Close Action
                  </Label>
                </div>
                {isDaily ? (
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="escalate" id="escalate" />
                    <Label htmlFor="escalate" className="font-normal cursor-pointer">
                      Escalate to Medium Term
                    </Label>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="extend" id="extend" />
                    <Label htmlFor="extend" className="font-normal cursor-pointer">
                      Extend Follow-up Date
                    </Label>
                  </div>
                )}
              </RadioGroup>
            </div>

            {/* Continue: Optional Note */}
            {actionType === "continue" && (
              <div className="space-y-2">
                <Label htmlFor="note">Note (Optional)</Label>
                <Textarea
                  id="note"
                  placeholder="Add any additional information..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                />
              </div>
            )}

            {/* Close Action: WO Number + Close Out Description */}
            {actionType === "close" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="close-wo">WO Number *</Label>
                  <Input
                    id="close-wo"
                    placeholder="e.g., WO-2024-1234"
                    value={woNumber}
                    onChange={(e) => setWoNumber(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="close-description">Close Out Description *</Label>
                  <Textarea
                    id="close-description"
                    placeholder="Describe how the action was completed..."
                    value={closeOutDescription}
                    onChange={(e) => setCloseOutDescription(e.target.value)}
                    rows={4}
                    required
                  />
                </div>
              </>
            )}

            {/* Escalate: Reason + WO Number + Follow-up Date */}
            {actionType === "escalate" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="escalation-reason">Escalation Reason *</Label>
                  <Textarea
                    id="escalation-reason"
                    placeholder="Explain why this action needs to be escalated..."
                    value={escalationReason}
                    onChange={(e) => setEscalationReason(e.target.value)}
                    rows={3}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="escalate-wo">WO Number *</Label>
                  <Input
                    id="escalate-wo"
                    placeholder="e.g., WO-2024-1234"
                    value={woNumber}
                    onChange={(e) => setWoNumber(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Follow-up Date * (Max 7 days)</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !followUpDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {followUpDate ? format(followUpDate, "PPP") : "Select date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={followUpDate}
                        onSelect={setFollowUpDate}
                        disabled={(date) => {
                          const today = new Date()
                          today.setHours(0, 0, 0, 0)
                          if (date < today) return true

                          const maxDate = getMaxDate()
                          if (date > maxDate) return true

                          return false
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </>
            )}

            {/* Extend: Extension Reason + New Follow-up Date */}
            {actionType === "extend" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="extension-reason">Extension Reason *</Label>
                  <Textarea
                    id="extension-reason"
                    placeholder="Explain why this action needs to be extended..."
                    value={extensionReason}
                    onChange={(e) => setExtensionReason(e.target.value)}
                    rows={3}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>New Follow-up Date *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !followUpDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {followUpDate ? format(followUpDate, "PPP") : "Select new date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={followUpDate}
                        onSelect={setFollowUpDate}
                        disabled={(date) => {
                          const today = new Date()
                          today.setHours(0, 0, 0, 0)
                          // Only allow future dates
                          return date < today
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </>
            )}

            {/* Error Message */}
            {error && (
              <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                {error}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Updating..." : "Update"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

