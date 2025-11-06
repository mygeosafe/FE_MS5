"use client"

import { useState, useEffect } from "react"
import { Calendar, Download, Mail, FileText, Loader2, CheckCircle, Trash2, Clock, Factory, Maximize2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { generateDowntimeReport } from "@/lib/report-generator"
import { 
  saveReport, 
  getAllReports, 
  getReportPDF, 
  deleteReport, 
  downloadReport, 
  initializeDemoReport,
  type SavedReport 
} from "@/lib/report-storage"
import { cn } from "@/lib/utils"

interface Plant {
  id: number
  name: string
}

interface Equipment {
  id: number
  name: string
  plantId: number
}

export function ReportBuilder() {
  const [activeTab, setActiveTab] = useState<"new" | "history">("new")
  const [plants, setPlants] = useState<Plant[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [selectedPlants, setSelectedPlants] = useState<string[]>([])
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([])
  const [dateStart, setDateStart] = useState("")
  const [dateEnd, setDateEnd] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [reportGenerated, setReportGenerated] = useState(false)
  const [savedReports, setSavedReports] = useState<SavedReport[]>([])
  const [selectedReport, setSelectedReport] = useState<SavedReport | null>(null)
  const [previewReport, setPreviewReport] = useState<SavedReport | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [showPreviewDialog, setShowPreviewDialog] = useState(false)

  // Set default dates (last 7 days)
  useEffect(() => {
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - 7)
    
    setDateEnd(end.toISOString().split('T')[0])
    setDateStart(start.toISOString().split('T')[0])
  }, [])

  // Load plants and reports on mount
  useEffect(() => {
    loadPlants()
    initializeDemoReport()
    loadSavedReports()
  }, [])

  const loadSavedReports = () => {
    const reports = getAllReports()
    setSavedReports(reports)
  }

  // Load equipment when plants are selected
  useEffect(() => {
    if (selectedPlants.length > 0) {
      loadEquipment()
    } else {
      setEquipment([])
      setSelectedEquipment([])
    }
  }, [selectedPlants])

  const loadPlants = async () => {
    try {
      // For now, use hardcoded plants matching the system
      setPlants([
        { id: 1, name: 'bread' },
        { id: 2, name: 'crumpet' }
      ])
    } catch (error) {
      console.error('Error loading plants:', error)
    }
  }

  const loadEquipment = async () => {
    try {
      // Mock equipment data - in a real implementation, this would come from the API
      const mockEquipment: Equipment[] = [
        { id: 1, name: 'Mixer', plantId: 1 },
        { id: 2, name: 'Oven', plantId: 1 },
        { id: 3, name: 'Cooling Unit', plantId: 1 },
        { id: 4, name: 'Packaging Line', plantId: 1 },
        { id: 5, name: 'Flour Silo', plantId: 2 },
        { id: 6, name: 'Mixing Unit', plantId: 2 },
        { id: 7, name: 'Griddle', plantId: 2 },
        { id: 8, name: 'Cooling Conveyor', plantId: 2 },
      ]
      
      // Filter equipment based on selected plants
      const plantIds = selectedPlants.map(name => 
        name === 'bread' ? 1 : name === 'crumpet' ? 2 : 0
      )
      const filtered = mockEquipment.filter(eq => plantIds.includes(eq.plantId))
      setEquipment(filtered)
    } catch (error) {
      console.error('Error loading equipment:', error)
    }
  }

  const togglePlant = (plantName: string) => {
    setSelectedPlants(prev => 
      prev.includes(plantName) 
        ? prev.filter(p => p !== plantName)
        : [...prev, plantName]
    )
  }

  const toggleEquipment = (equipmentName: string) => {
    setSelectedEquipment(prev => 
      prev.includes(equipmentName) 
        ? prev.filter(e => e !== equipmentName)
        : [...prev, equipmentName]
    )
  }

  const generateReport = async () => {
    if (selectedPlants.length === 0 || !dateStart || !dateEnd) {
      alert('Please select at least one plant and specify date range')
      return
    }

    setIsGenerating(true)
    setReportGenerated(false)

    try {
      // Fetch report data from API
      const params = new URLSearchParams({
        plants: selectedPlants.join(','),
        dateStart,
        dateEnd
      })

      if (selectedEquipment.length > 0) {
        params.append('equipment', selectedEquipment.join(','))
      }

      const response = await fetch(`/api/insights/report-data?${params}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch report data')
      }

      const reportData = await response.json()

      // Generate PDF
      const pdf = generateDowntimeReport(reportData)
      
      // Create blob and URL
      const blob = pdf.output('blob')
      const url = URL.createObjectURL(blob)

      // Clean up old URL if exists
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl)
      }

      setPdfBlob(blob)
      setPdfUrl(url)
      setReportGenerated(true)

      // Save report to storage
      const reportTitle = `${selectedPlants.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' & ')} Downtime Report`
      await saveReport({
        title: reportTitle,
        plants: selectedPlants,
        equipment: selectedEquipment,
        dateRange: { start: dateStart, end: dateEnd }
      }, blob)

      // Refresh saved reports list
      loadSavedReports()

    } catch (error) {
      console.error('Error generating report:', error)
      alert('Failed to generate report. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  const downloadReport = () => {
    if (!pdfBlob) return

    const link = document.createElement('a')
    link.href = pdfUrl!
    link.download = `Downtime_Report_${selectedPlants.join('_')}_${dateStart}_to_${dateEnd}.pdf`
    link.click()
  }

  const emailReport = () => {
    // In a real implementation, this would open an email modal or send via API
    alert('Email functionality will be implemented in the next phase. For now, please download the PDF and attach it manually.')
  }

  const clearReport = () => {
    if (pdfUrl) {
      URL.revokeObjectURL(pdfUrl)
    }
    setPdfBlob(null)
    setPdfUrl(null)
    setReportGenerated(false)
    setSelectedReport(null)
  }

  const viewReport = async (report: SavedReport) => {
    setSelectedReport(report)
    const url = await getReportPDF(report)
    if (url) {
      if (pdfUrl && !pdfUrl.startsWith('/')) {
        URL.revokeObjectURL(pdfUrl)
      }
      setPdfUrl(url)
      setReportGenerated(true)
      setActiveTab("new") // Switch to view tab
    }
  }

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm('Are you sure you want to delete this report?')) return
    
    try {
      await deleteReport(reportId)
      loadSavedReports()
      
      // Clear view if deleted report was being viewed
      if (selectedReport?.id === reportId) {
        clearReport()
      }
    } catch (error) {
      console.error('Error deleting report:', error)
      alert('Failed to delete report')
    }
  }

  const handleDownloadReport = async (report: SavedReport) => {
    try {
      await downloadReport(report)
    } catch (error) {
      console.error('Error downloading report:', error)
      alert('Failed to download report')
    }
  }

  const handlePreviewReport = async (report: SavedReport) => {
    setPreviewReport(report)
    const url = await getReportPDF(report)
    if (url) {
      setPreviewUrl(url)
      setShowPreviewDialog(true)
    }
  }

  const closePreviewDialog = () => {
    setShowPreviewDialog(false)
    // Clean up blob URL if it was created
    if (previewUrl && !previewUrl.startsWith('/')) {
      setTimeout(() => {
        URL.revokeObjectURL(previewUrl!)
        setPreviewUrl(null)
      }, 100)
    } else {
      setPreviewUrl(null)
    }
    setPreviewReport(null)
  }

  const downloadCurrentPreview = async () => {
    if (previewReport) {
      await handleDownloadReport(previewReport)
    } else if (pdfBlob) {
      // Download the currently generated report
      downloadReport()
    }
  }

  const handlePreviewCurrentReport = () => {
    if (pdfUrl) {
      setPreviewUrl(pdfUrl)
      const reportTitle = selectedPlants.length > 0 
        ? `${selectedPlants.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' & ')} Downtime Report`
        : 'Downtime Report'
      
      setPreviewReport({
        id: 'current',
        title: reportTitle,
        plants: selectedPlants,
        equipment: selectedEquipment,
        dateRange: { start: dateStart, end: dateEnd },
        generatedAt: new Date().toISOString()
      })
      setShowPreviewDialog(true)
    }
  }

  return (
    <>
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "new" | "history")} className="h-full flex flex-col overflow-hidden">
        <TabsList className="flex-shrink-0 mb-3">
          <TabsTrigger value="new">New Report</TabsTrigger>
          <TabsTrigger value="history">
            Generated Reports {savedReports.length > 0 && `(${savedReports.length})`}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="new" className="flex-1 min-h-0 overflow-hidden mt-0">
          <NewReportView
            plants={plants}
            equipment={equipment}
            selectedPlants={selectedPlants}
            selectedEquipment={selectedEquipment}
            dateStart={dateStart}
            dateEnd={dateEnd}
            isGenerating={isGenerating}
            reportGenerated={reportGenerated}
            pdfUrl={pdfUrl}
            pdfBlob={pdfBlob}
            togglePlant={togglePlant}
            toggleEquipment={toggleEquipment}
            setDateStart={setDateStart}
            setDateEnd={setDateEnd}
            generateReport={generateReport}
            downloadReport={downloadReport}
            emailReport={emailReport}
            clearReport={clearReport}
            onPreview={handlePreviewCurrentReport}
          />
        </TabsContent>

        <TabsContent value="history" className="flex-1 min-h-0 overflow-hidden mt-0">
          <ReportHistoryView
            reports={savedReports}
            onViewReport={viewReport}
            onPreviewReport={handlePreviewReport}
            onDownloadReport={handleDownloadReport}
            onDeleteReport={handleDeleteReport}
          />
        </TabsContent>
      </Tabs>

      {/* PDF Preview Dialog */}
      <Dialog open={showPreviewDialog} onOpenChange={(open) => !open && closePreviewDialog()}>
        <DialogContent className="max-w-6xl h-[90vh] flex flex-col p-0">
          <DialogHeader className="px-6 py-4 border-b flex-shrink-0">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle>{previewReport?.title || 'Report Preview'}</DialogTitle>
                {previewReport && (
                  <p className="text-sm text-muted-foreground mt-1">
                    {previewReport.plants.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(', ')} • {' '}
                    {new Date(previewReport.dateRange.start).toLocaleDateString()} - {new Date(previewReport.dateRange.end).toLocaleDateString()}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <Button onClick={downloadCurrentPreview} size="sm" variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
                <Button onClick={closePreviewDialog} size="sm" variant="ghost">
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </DialogHeader>
          <div className="flex-1 overflow-hidden p-6">
            {previewUrl && (
              <iframe
                src={previewUrl}
                className="w-full h-full rounded-lg border border-border"
                title="PDF Preview"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

function NewReportView({
  plants,
  equipment,
  selectedPlants,
  selectedEquipment,
  dateStart,
  dateEnd,
  isGenerating,
  reportGenerated,
  pdfUrl,
  pdfBlob,
  togglePlant,
  toggleEquipment,
  setDateStart,
  setDateEnd,
  generateReport,
  downloadReport,
  emailReport,
  clearReport,
  onPreview
}: {
  plants: Plant[]
  equipment: Equipment[]
  selectedPlants: string[]
  selectedEquipment: string[]
  dateStart: string
  dateEnd: string
  isGenerating: boolean
  reportGenerated: boolean
  pdfUrl: string | null
  pdfBlob: Blob | null
  togglePlant: (name: string) => void
  toggleEquipment: (name: string) => void
  setDateStart: (date: string) => void
  setDateEnd: (date: string) => void
  generateReport: () => void
  downloadReport: () => void
  emailReport: () => void
  clearReport: () => void
  onPreview: () => void
}) {
  return (
    <div className="h-full flex gap-4 overflow-hidden">
      {/* Left Panel - Configuration */}
      <div className="w-80 flex-shrink-0 space-y-4 overflow-y-auto pr-2">
        <Card className="p-4 bg-gradient-to-br from-card to-card/50">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="h-5 w-5 text-primary" />
            <h3 className="font-semibold text-foreground">Report Configuration</h3>
          </div>

          {/* Plant Selection */}
          <div className="space-y-3 mb-6">
            <Label className="text-sm font-semibold">Select Plant(s)</Label>
            <div className="space-y-2">
              {plants.map(plant => (
                <div key={plant.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`plant-${plant.id}`}
                    checked={selectedPlants.includes(plant.name)}
                    onCheckedChange={() => togglePlant(plant.name)}
                  />
                  <label
                    htmlFor={`plant-${plant.id}`}
                    className="text-sm font-medium capitalize leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                  >
                    {plant.name} Plant
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* Equipment Selection */}
          {selectedPlants.length > 0 && (
            <div className="space-y-3 mb-6">
              <Label className="text-sm font-semibold">
                Filter by Equipment (Optional)
              </Label>
              <p className="text-xs text-muted-foreground mb-2">
                Leave unchecked to include all equipment
              </p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {equipment.map(equip => (
                  <div key={equip.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`equip-${equip.id}`}
                      checked={selectedEquipment.includes(equip.name)}
                      onCheckedChange={() => toggleEquipment(equip.name)}
                    />
                    <label
                      htmlFor={`equip-${equip.id}`}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                    >
                      {equip.name}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Date Range */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold">Date Range</Label>
            <div className="space-y-2">
              <div>
                <Label htmlFor="dateStart" className="text-xs text-muted-foreground">
                  Start Date
                </Label>
                <Input
                  id="dateStart"
                  type="date"
                  value={dateStart}
                  onChange={(e) => setDateStart(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="dateEnd" className="text-xs text-muted-foreground">
                  End Date
                </Label>
                <Input
                  id="dateEnd"
                  type="date"
                  value={dateEnd}
                  onChange={(e) => setDateEnd(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
          </div>

          {/* Generate Button */}
          <Button
            onClick={generateReport}
            disabled={selectedPlants.length === 0 || !dateStart || !dateEnd || isGenerating}
            className="w-full mt-6"
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <FileText className="mr-2 h-4 w-4" />
                Generate Report
              </>
            )}
          </Button>
        </Card>

        {/* Report Actions */}
        {reportGenerated && pdfUrl && (
          <Card className="p-4 bg-gradient-to-br from-green-500/10 to-green-500/5 border-green-500/20">
            <div className="flex items-center gap-2 mb-4 text-green-700 dark:text-green-400">
              <CheckCircle className="h-5 w-5" />
              <h3 className="font-semibold">Report Ready</h3>
            </div>
            <div className="space-y-2">
              <Button onClick={onPreview} variant="default" className="w-full">
                <Maximize2 className="mr-2 h-4 w-4" />
                Full Screen Preview
              </Button>
              <Button onClick={downloadReport} variant="outline" className="w-full">
                <Download className="mr-2 h-4 w-4" />
                Download PDF
              </Button>
              <Button onClick={emailReport} variant="outline" className="w-full">
                <Mail className="mr-2 h-4 w-4" />
                Email Report
              </Button>
              <Button onClick={clearReport} variant="ghost" className="w-full text-muted-foreground">
                Clear & Generate New
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* Right Panel - PDF Preview */}
      <Card className="flex-1 p-4 overflow-hidden flex flex-col">
        {!pdfUrl && !isGenerating && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-3">
              <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center">
                <FileText className="h-8 w-8 text-muted-foreground" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">No Report Generated</h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Configure your report parameters and click "Generate Report" to create a comprehensive downtime analysis PDF
                </p>
              </div>
            </div>
          </div>
        )}

        {isGenerating && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-3">
              <Loader2 className="h-12 w-12 mx-auto animate-spin text-primary" />
              <div>
                <h3 className="font-semibold text-foreground mb-1">Generating Report</h3>
                <p className="text-sm text-muted-foreground">
                  Analyzing data and creating your PDF...
                </p>
              </div>
            </div>
          </div>
        )}

        {pdfUrl && !isGenerating && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Report Preview</h3>
              <div className="text-xs text-muted-foreground">
                {selectedPlants.join(', ')} | {dateStart} to {dateEnd}
              </div>
            </div>
            <div className="flex-1 overflow-hidden rounded-lg border border-border bg-muted/30">
              <iframe
                src={pdfUrl}
                className="w-full h-full"
                title="Report Preview"
              />
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}

function ReportHistoryView({
  reports,
  onViewReport,
  onPreviewReport,
  onDownloadReport,
  onDeleteReport
}: {
  reports: SavedReport[]
  onViewReport: (report: SavedReport) => void
  onPreviewReport: (report: SavedReport) => void
  onDownloadReport: (report: SavedReport) => void
  onDeleteReport: (reportId: string) => void
}) {
  if (reports.length === 0) {
    return (
      <Card className="h-full flex items-center justify-center p-8">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center">
            <FileText className="h-8 w-8 text-muted-foreground" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground mb-1">No Reports Yet</h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              Generate your first downtime analysis report to see it here
            </p>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {reports.map((report) => (
          <Card
            key={report.id}
            className="p-4 hover:shadow-md transition-shadow cursor-pointer group relative"
          >
            <div onClick={() => onViewReport(report)}>
              <div className="flex items-start gap-3 mb-3">
                <div className="p-2 rounded-lg bg-primary/10 ring-1 ring-primary/20 flex-shrink-0">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-foreground truncate mb-1">
                    {report.title}
                  </h3>
                  {report.isDemo && (
                    <span className="inline-block px-2 py-0.5 text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded">
                      Demo Report
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Factory className="h-4 w-4 flex-shrink-0" />
                  <span className="truncate">
                    {report.plants.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(', ')}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4 flex-shrink-0" />
                  <span className="text-xs">
                    {new Date(report.dateRange.start).toLocaleDateString()} - {new Date(report.dateRange.end).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="h-4 w-4 flex-shrink-0" />
                  <span className="text-xs">
                    Generated {new Date(report.generatedAt).toLocaleDateString()} at {new Date(report.generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {report.equipment.length > 0 && (
                  <div className="text-xs text-muted-foreground pt-1 border-t border-border">
                    Equipment: {report.equipment.join(', ')}
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2 mt-4 pt-3 border-t border-border">
              <Button
                size="sm"
                variant="default"
                onClick={(e) => {
                  e.stopPropagation()
                  onPreviewReport(report)
                }}
                className="flex-1"
              >
                <Maximize2 className="h-3.5 w-3.5 mr-1.5" />
                Preview
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={(e) => {
                  e.stopPropagation()
                  onDownloadReport(report)
                }}
              >
                <Download className="h-3.5 w-3.5" />
              </Button>
              {!report.isDemo && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation()
                    onDeleteReport(report.id)
                  }}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}

