// Report storage utilities using localStorage for metadata and IndexedDB for PDF blobs

export interface SavedReport {
  id: string
  title: string
  plants: string[]
  equipment: string[]
  dateRange: {
    start: string
    end: string
  }
  generatedAt: string
  fileSize?: number
  isDemo?: boolean
  publicPath?: string // For demo PDF stored in public folder
}

const STORAGE_KEY = 'downtime_reports'
const DB_NAME = 'DowntimeReportsDB'
const DB_VERSION = 1
const STORE_NAME = 'pdfs'

// IndexedDB helpers
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
    
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
  })
}

async function storePDFBlob(id: string, blob: Blob): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite')
    const store = transaction.objectStore(STORE_NAME)
    const request = store.put(blob, id)
    
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve()
  })
}

async function getPDFBlob(id: string): Promise<Blob | null> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readonly')
    const store = transaction.objectStore(STORE_NAME)
    const request = store.get(id)
    
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result || null)
  })
}

async function deletePDFBlob(id: string): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite')
    const store = transaction.objectStore(STORE_NAME)
    const request = store.delete(id)
    
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve()
  })
}

// LocalStorage helpers for metadata
function getReportsMetadata(): SavedReport[] {
  if (typeof window === 'undefined') return []
  
  const stored = localStorage.getItem(STORAGE_KEY)
  if (!stored) return []
  
  try {
    return JSON.parse(stored)
  } catch {
    return []
  }
}

function saveReportsMetadata(reports: SavedReport[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports))
}

// Public API
export async function saveReport(
  report: Omit<SavedReport, 'id' | 'generatedAt'>,
  pdfBlob?: Blob
): Promise<SavedReport> {
  const id = `report-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  
  const savedReport: SavedReport = {
    ...report,
    id,
    generatedAt: new Date().toISOString(),
    fileSize: pdfBlob?.size
  }
  
  // Store PDF blob in IndexedDB if provided
  if (pdfBlob) {
    await storePDFBlob(id, pdfBlob)
  }
  
  // Store metadata in localStorage
  const reports = getReportsMetadata()
  reports.unshift(savedReport) // Add to beginning
  saveReportsMetadata(reports)
  
  return savedReport
}

export function getAllReports(): SavedReport[] {
  return getReportsMetadata()
}

export async function getReportPDF(report: SavedReport): Promise<string | null> {
  // If it's the demo PDF, return the public path
  if (report.publicPath) {
    return report.publicPath
  }
  
  // Otherwise, get from IndexedDB
  const blob = await getPDFBlob(report.id)
  if (!blob) return null
  
  return URL.createObjectURL(blob)
}

export async function deleteReport(id: string): Promise<void> {
  // Delete from IndexedDB
  await deletePDFBlob(id)
  
  // Delete from localStorage
  const reports = getReportsMetadata()
  const filtered = reports.filter(r => r.id !== id)
  saveReportsMetadata(filtered)
}

export async function downloadReport(report: SavedReport): Promise<void> {
  const url = await getReportPDF(report)
  if (!url) return
  
  const link = document.createElement('a')
  link.href = url
  link.download = `${report.title}.pdf`
  link.click()
  
  // Clean up blob URL if it was created
  if (!report.publicPath) {
    URL.revokeObjectURL(url)
  }
}

// Initialize with demo report if no reports exist
export function initializeDemoReport(): void {
  const reports = getReportsMetadata()
  
  // Only add demo if no reports exist
  if (reports.length === 0) {
    const demoReport: SavedReport = {
      id: 'demo-report-crumpet',
      title: 'Crumpet Line Downtime Analysis',
      plants: ['crumpet'],
      equipment: [],
      dateRange: {
        start: '2024-01-01',
        end: '2024-01-31'
      },
      generatedAt: '2024-01-31T23:59:59.000Z',
      isDemo: true,
      publicPath: '/reports/Crumpet_Line_Downtime_Analysis_Report.pdf'
    }
    
    reports.push(demoReport)
    saveReportsMetadata(reports)
  }
}


