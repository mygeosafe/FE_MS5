import { getDatabase } from '../connection'
import type { Action, ActionLog } from '../types'

export interface CreateActionInput {
  category: 'daily' | 'medium-term' | 'long-term'
  title: string
  short_description: string
  long_description: string
  priority: 'low' | 'medium' | 'high'
  owner: string
  follow_up_date: string
  wo_number?: string
  department?: string
}

export interface UpdateActionStatusInput {
  note?: string
  actionType: 'continue' | 'close' | 'escalate' | 'extend'
  closeOutDescription?: string
  escalationReason?: string
  extensionReason?: string
  woNumber?: string
  newFollowUpDate?: string
  author: string
}

/**
 * Get all actions
 */
export function getAllActions(): Action[] {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM actions ORDER BY created_at DESC')
  return stmt.all() as Action[]
}

/**
 * Get actions by category
 */
export function getActionsByCategory(category: string): Action[] {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM actions WHERE category = ? ORDER BY priority_order, created_at DESC')
  return stmt.all(category) as Action[]
}

/**
 * Get action by ID
 */
export function getActionById(id: number): Action | undefined {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM actions WHERE id = ?')
  return stmt.get(id) as Action | undefined
}

/**
 * Get action logs for an action
 */
export function getActionLogs(actionId: number): ActionLog[] {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM action_logs WHERE action_id = ? ORDER BY timestamp ASC')
  return stmt.all(actionId) as ActionLog[]
}

/**
 * Create a new action
 */
export function createAction(input: CreateActionInput): Action {
  const db = getDatabase()
  
  const now = new Date().toISOString()
  const dueDate = input.follow_up_date.split('T')[0]
  
  const insertAction = db.prepare(`
    INSERT INTO actions (
      category, title, short_description, long_description, priority,
      status, owner, due_date, follow_up_date, wo_number, department,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  
  const result = insertAction.run(
    input.category,
    input.title,
    input.short_description,
    input.long_description,
    input.priority,
    'pending',
    input.owner,
    dueDate,
    input.follow_up_date,
    input.wo_number || null,
    input.department || null,
    now,
    now
  )
  
  const actionId = result.lastInsertRowid as number
  
  // Create initial log entry
  const insertLog = db.prepare(`
    INSERT INTO action_logs (action_id, timestamp, author, action_type, details, wo_number)
    VALUES (?, ?, ?, ?, ?, ?)
  `)
  
  insertLog.run(
    actionId,
    now,
    input.owner,
    'created',
    `Action created - ${input.short_description}`,
    input.wo_number || null
  )
  
  return getActionById(actionId)!
}

/**
 * Update an action
 */
export function updateAction(id: number, updates: Partial<Action>): Action {
  const db = getDatabase()
  
  const fields: string[] = []
  const values: any[] = []
  
  Object.entries(updates).forEach(([key, value]) => {
    if (key !== 'id' && value !== undefined) {
      fields.push(`${key} = ?`)
      values.push(value)
    }
  })
  
  if (fields.length === 0) {
    return getActionById(id)!
  }
  
  fields.push('updated_at = ?')
  values.push(new Date().toISOString())
  values.push(id)
  
  const stmt = db.prepare(`
    UPDATE actions SET ${fields.join(', ')} WHERE id = ?
  `)
  
  stmt.run(...values)
  
  return getActionById(id)!
}

/**
 * Update action status with logging
 */
export function updateActionStatus(actionId: number, input: UpdateActionStatusInput): Action {
  const db = getDatabase()
  
  const action = getActionById(actionId)
  if (!action) {
    throw new Error(`Action with id ${actionId} not found`)
  }
  
  const now = new Date().toISOString()
  const updates: Partial<Action> = { updated_at: now }
  let logEntry: Partial<ActionLog> = {
    action_id: actionId,
    timestamp: now,
    author: input.author
  }
  
  switch (input.actionType) {
    case 'continue':
      if (input.note && input.note.trim()) {
        logEntry.action_type = 'note_added'
        logEntry.details = input.note.trim()
      } else {
        return action // No changes
      }
      break
      
    case 'close':
      if (!input.woNumber || !input.closeOutDescription) {
        throw new Error('WO number and close out description are required to close an action')
      }
      logEntry.action_type = 'closed'
      logEntry.details = input.closeOutDescription.trim()
      logEntry.wo_number = input.woNumber.trim()
      updates.status = 'complete'
      updates.wo_number = input.woNumber.trim()
      break
      
    case 'escalate':
      if (!input.escalationReason || !input.woNumber || !input.newFollowUpDate) {
        throw new Error('Escalation reason, WO number, and follow-up date are required to escalate')
      }
      logEntry.action_type = 'escalated'
      logEntry.details = `Escalated to Medium Term: ${input.escalationReason.trim()}`
      logEntry.wo_number = input.woNumber.trim()
      updates.category = 'medium-term'
      updates.wo_number = input.woNumber.trim()
      updates.follow_up_date = input.newFollowUpDate
      updates.due_date = input.newFollowUpDate.split('T')[0]
      break
      
    case 'extend':
      if (!input.extensionReason || !input.newFollowUpDate) {
        throw new Error('Extension reason and new follow-up date are required to extend')
      }
      logEntry.action_type = 'status_updated'
      logEntry.details = `Follow-up date extended: ${input.extensionReason.trim()}`
      updates.follow_up_date = input.newFollowUpDate
      updates.due_date = input.newFollowUpDate.split('T')[0]
      break
  }
  
  // Insert log entry
  const insertLog = db.prepare(`
    INSERT INTO action_logs (action_id, timestamp, author, action_type, details, wo_number)
    VALUES (?, ?, ?, ?, ?, ?)
  `)
  
  insertLog.run(
    logEntry.action_id,
    logEntry.timestamp,
    logEntry.author,
    logEntry.action_type,
    logEntry.details,
    logEntry.wo_number || null
  )
  
  // Update action if there are changes
  if (Object.keys(updates).length > 1) { // More than just updated_at
    updateAction(actionId, updates)
  }
  
  return getActionById(actionId)!
}

/**
 * Update priority order for daily actions
 */
export function updateActionsPriorityOrder(orderedActionIds: number[]): void {
  const db = getDatabase()
  const now = new Date().toISOString()
  
  const stmt = db.prepare(`
    UPDATE actions 
    SET priority_order = ?, updated_at = ? 
    WHERE id = ?
  `)
  
  orderedActionIds.forEach((id, index) => {
    stmt.run(index + 1, now, id)
  })
}

/**
 * Get top priority daily actions
 */
export function getTopPriorityActions(limit: number = 3): Action[] {
  const db = getDatabase()
  const stmt = db.prepare(`
    SELECT * FROM actions 
    WHERE category = 'daily' AND status != 'complete'
    ORDER BY priority_order ASC, created_at DESC
    LIMIT ?
  `)
  return stmt.all(limit) as Action[]
}

/**
 * Delete an action
 */
export function deleteAction(id: number): void {
  const db = getDatabase()
  const stmt = db.prepare('DELETE FROM actions WHERE id = ?')
  stmt.run(id)
}


