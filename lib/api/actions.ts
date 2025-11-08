export type ActionCategory = "daily" | "medium-term" | "long-term" | "suggested"
export type ActionPriority = "low" | "medium" | "high"
export type ActionStatus = "pending" | "in-progress" | "awaiting-parts" | "complete"
export type ActionLogType = "created" | "note_added" | "escalated" | "closed" | "status_updated"

export interface ActionLog {
  id: number
  timestamp: string
  author: string
  actionType: ActionLogType
  details: string
  woNumber?: string
}

export interface Action {
  id: number
  category: ActionCategory
  title: string // shortDescription (max 50 chars)
  priority: ActionPriority
  status: ActionStatus
  owner: string
  dueDate: string
  followUpDate: string // ISO datetime string
  shortDescription: string
  longDescription: string
  woNumber?: string
  description?: string // legacy field for compatibility
  createdAt?: string
  updatedAt?: string
  department?: string
  activityLog: ActionLog[]
  priorityOrder?: number // For daily actions - determines display order (1 = highest priority)
}

export interface CreateActionInput {
  category: ActionCategory
  title: string
  priority: ActionPriority
  owner: string
  shortDescription: string
  longDescription: string
  woNumber?: string
  followUpDate: string
}

export interface SuggestedAction {
  id: number
  eventType: string
  description: string
  timestamp: string
  duration: number
  affectedLine: string
}

// Team members list
export const TEAM_MEMBERS = [
  "Craig Wolfenden",
  "Vaughn Aldred",
  "Nathan Lanlsey",
  "Mike Hall",
  "Chris Heyes",
  "Ash Patel",
  "Wayne Arrowsmith",
  "Bradley Harper",
  "Eddie Parkinson",
  "Gary Powell",
  "Ste Steward",
  "Stu Newby",
  "Dave Barr",
  "John Brown",
  "Dylan Hubert",
  "Izzy Clarke",
  "Andrew Harling",
  "Colin Arnold",
  "Daniella Hurst",
  "Wendy Pryor",
  "Tom Cotham",
]

export interface UpdateActionStatusInput {
  note?: string
  actionType: "continue" | "close" | "escalate" | "extend"
  closeOutDescription?: string
  escalationReason?: string
  extensionReason?: string
  woNumber?: string
  newFollowUpDate?: string
  author: string
}

// API functions connected to backend endpoints

/**
 * Fetch all actions from the API
 */
export async function fetchActions(): Promise<Action[]> {
  const response = await fetch('/api/actions')
  if (!response.ok) {
    throw new Error('Failed to fetch actions')
  }
  return await response.json()
}

/**
 * Fetch actions by category
 */
export async function fetchActionsByCategory(category: ActionCategory): Promise<Action[]> {
  const response = await fetch(`/api/actions?category=${category}`)
  if (!response.ok) {
    throw new Error('Failed to fetch actions by category')
  }
  return await response.json()
}

/**
 * Create a new action
 */
export async function createAction(input: CreateActionInput): Promise<Action> {
  // Transform camelCase to snake_case for backend
  const backendInput = {
    category: input.category,
    title: input.title,
    short_description: input.shortDescription,
    long_description: input.longDescription,
    priority: input.priority,
    owner: input.owner,
    follow_up_date: input.followUpDate,
    wo_number: input.woNumber,
  }
  
  const response = await fetch('/api/actions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(backendInput),
  })
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.error || 'Failed to create action')
  }
  
  return await response.json()
}

/**
 * Update an existing action
 */
export async function updateAction(id: number, updates: Partial<Action>): Promise<Action> {
  const response = await fetch(`/api/actions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  })
  
  if (!response.ok) {
    throw new Error('Failed to update action')
  }
  
  return await response.json()
}

/**
 * Delete an action
 */
export async function deleteAction(id: number): Promise<void> {
  const response = await fetch(`/api/actions/${id}`, { method: 'DELETE' })
  
  if (!response.ok) {
    throw new Error('Failed to delete action')
  }
}

/**
 * Update action status with validation and activity logging
 */
export async function updateActionStatus(
  actionId: number,
  input: UpdateActionStatusInput
): Promise<Action> {
  const response = await fetch(`/api/actions/${actionId}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to update action status')
  }
  
  return await response.json()
}

/**
 * Update priority order for daily actions
 */
export async function updateActionsPriorityOrder(orderedActionIds: number[]): Promise<Action[]> {
  const response = await fetch('/api/actions/priority-order', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderedActionIds }),
  })
  
  if (!response.ok) {
    throw new Error('Failed to update priority order')
  }
  
  // Return updated actions
  return await fetchActionsByCategory('daily')
}

/**
 * Fetch top priority daily actions
 */
export async function fetchTopPriorityActions(limit: number = 3): Promise<Action[]> {
  const response = await fetch(`/api/actions/top-priority?limit=${limit}`)
  
  if (!response.ok) {
    throw new Error('Failed to fetch top priority actions')
  }
  
  return await response.json()
}

/**
 * Fetch suggested actions based on downtime events from last 24 hours
 */
export async function fetchSuggestedActions(): Promise<SuggestedAction[]> {
  const response = await fetch('/api/actions/suggested')
  
  if (!response.ok) {
    throw new Error('Failed to fetch suggested actions')
  }
  
  return await response.json()
}

/**
 * Calculate follow-up date based on category
 */
export function calculateFollowUpDate(category: ActionCategory, customDate?: Date): Date {
  const now = new Date()
  
  switch (category) {
    case "daily": {
      // Next day at 08:00
      const tomorrow = new Date(now)
      tomorrow.setDate(tomorrow.getDate() + 1)
      tomorrow.setHours(8, 0, 0, 0)
      return tomorrow
    }
    case "medium-term": {
      // Use custom date if provided, otherwise default to 3 days
      if (customDate) {
        const maxDate = new Date(now)
        maxDate.setDate(maxDate.getDate() + 7)
        // Ensure it's not more than 7 days in the future
        return customDate > maxDate ? maxDate : customDate
      }
      const threeDays = new Date(now)
      threeDays.setDate(threeDays.getDate() + 3)
      threeDays.setHours(8, 0, 0, 0)
      return threeDays
    }
    case "long-term": {
      // Use custom date if provided, otherwise default to 14 days
      if (customDate) {
        return customDate
      }
      const twoWeeks = new Date(now)
      twoWeeks.setDate(twoWeeks.getDate() + 14)
      twoWeeks.setHours(8, 0, 0, 0)
      return twoWeeks
    }
    default:
      return now
  }
}

