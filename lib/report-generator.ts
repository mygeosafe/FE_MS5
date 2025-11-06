import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

interface ReportData {
  summary: {
    plants: string[]
    equipment: string[]
    dateRange: { start: string; end: string }
    totalDowntimeHours: number
    totalEvents: number
    availability: string
    daysCovered: number
  }
  equipmentBreakdown: Array<{
    equipment: string
    totalDowntime: number
    eventCount: number
    events: Array<{
      workOrder: string
      issue: string
      duration: number
      date: string
      time: string
      engineer: string
    }>
  }>
  faultBreakdown: Array<{
    fault: string
    totalDowntime: number
    occurrences: number
  }>
  dailyBreakdown: Record<string, number>
}

export function generateDowntimeReport(data: ReportData): jsPDF {
  const doc = new jsPDF()
  
  // Set up fonts and styles
  const primaryColor: [number, number, number] = [41, 128, 185] // Blue
  const headerColor: [number, number, number] = [52, 73, 94] // Dark gray
  const lightGray: [number, number, number] = [236, 240, 241]
  
  let yPos = 20

  // Title Page
  doc.setFontSize(24)
  doc.setTextColor(...headerColor)
  doc.text('Downtime Analysis Report', 105, yPos, { align: 'center' })
  
  yPos += 15
  doc.setFontSize(12)
  doc.setTextColor(100, 100, 100)
  doc.text(`${data.summary.plants.join(', ')}`, 105, yPos, { align: 'center' })
  
  yPos += 8
  doc.text(`Period: ${formatDate(data.summary.dateRange.start)} - ${formatDate(data.summary.dateRange.end)}`, 105, yPos, { align: 'center' })
  
  yPos += 8
  doc.text(`Generated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 105, yPos, { align: 'center' })

  // Executive Summary Section
  yPos += 20
  doc.setFontSize(16)
  doc.setTextColor(...primaryColor)
  doc.text('Executive Summary', 20, yPos)
  
  yPos += 10
  doc.setFontSize(10)
  doc.setTextColor(60, 60, 60)
  
  const summaryText = [
    `Analysis Period: ${data.summary.daysCovered} days`,
    `Total Downtime Events: ${data.summary.totalEvents}`,
    `Total Downtime: ${data.summary.totalDowntimeHours.toFixed(2)} hours (${(data.summary.totalDowntimeHours / data.summary.daysCovered).toFixed(2)} hours/day avg)`,
    `Plant Availability: ${data.summary.availability}%`,
    `Equipment Scope: ${data.summary.equipment.join(', ')}`
  ]
  
  summaryText.forEach(text => {
    doc.text(text, 25, yPos)
    yPos += 6
  })

  // Equipment Breakdown Table
  yPos += 10
  doc.setFontSize(14)
  doc.setTextColor(...primaryColor)
  doc.text('Downtime by Equipment', 20, yPos)
  yPos += 5

  const equipmentTableData = data.equipmentBreakdown.slice(0, 10).map(item => [
    item.equipment,
    item.eventCount.toString(),
    `${item.totalDowntime.toFixed(2)} hrs`,
    `${(item.totalDowntime / item.eventCount).toFixed(2)} hrs`,
    `${((item.totalDowntime / data.summary.totalDowntimeHours) * 100).toFixed(1)}%`
  ])

  autoTable(doc, {
    startY: yPos,
    head: [['Equipment', 'Events', 'Total Downtime', 'Avg/Event', '% of Total']],
    body: equipmentTableData,
    theme: 'grid',
    headStyles: { fillColor: primaryColor, fontSize: 9 },
    styles: { fontSize: 8, cellPadding: 3 },
    columnStyles: {
      0: { cellWidth: 60 },
      1: { halign: 'center' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' }
    }
  })

  yPos = (doc as any).lastAutoTable.finalY + 15

  // Start new page if needed
  if (yPos > 250) {
    doc.addPage()
    yPos = 20
  }

  // Fault Breakdown Table
  doc.setFontSize(14)
  doc.setTextColor(...primaryColor)
  doc.text('Downtime by Fault Type', 20, yPos)
  yPos += 5

  const faultTableData = data.faultBreakdown.slice(0, 15).map(item => [
    item.fault.substring(0, 60), // Truncate long fault descriptions
    item.occurrences.toString(),
    `${item.totalDowntime.toFixed(2)} hrs`,
    `${(item.totalDowntime / item.occurrences).toFixed(2)} hrs`,
    `${((item.totalDowntime / data.summary.totalDowntimeHours) * 100).toFixed(1)}%`
  ])

  autoTable(doc, {
    startY: yPos,
    head: [['Fault Description', 'Count', 'Total Downtime', 'Avg/Event', '% of Total']],
    body: faultTableData,
    theme: 'grid',
    headStyles: { fillColor: primaryColor, fontSize: 9 },
    styles: { fontSize: 8, cellPadding: 3 },
    columnStyles: {
      0: { cellWidth: 80 },
      1: { halign: 'center' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' }
    }
  })

  yPos = (doc as any).lastAutoTable.finalY + 15

  // Detailed Events Section (Top 20)
  if (yPos > 200) {
    doc.addPage()
    yPos = 20
  }

  doc.setFontSize(14)
  doc.setTextColor(...primaryColor)
  doc.text('Detailed Downtime Events', 20, yPos)
  yPos += 5

  // Get top events from equipment breakdown
  const allEvents: Array<any> = []
  data.equipmentBreakdown.forEach(equip => {
    equip.events.forEach(event => {
      allEvents.push({
        ...event,
        equipment: equip.equipment
      })
    })
  })

  // Sort by duration and take top 20
  const topEvents = allEvents
    .sort((a, b) => b.duration - a.duration)
    .slice(0, 20)

  const eventsTableData = topEvents.map(event => [
    event.date,
    event.time,
    event.equipment,
    event.issue ? event.issue.substring(0, 40) : 'N/A',
    `${event.duration.toFixed(2)} hrs`,
    event.engineer || 'N/A'
  ])

  autoTable(doc, {
    startY: yPos,
    head: [['Date', 'Time', 'Equipment', 'Issue', 'Duration', 'Engineer']],
    body: eventsTableData,
    theme: 'striped',
    headStyles: { fillColor: primaryColor, fontSize: 8 },
    styles: { fontSize: 7, cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 18 },
      2: { cellWidth: 35 },
      3: { cellWidth: 50 },
      4: { halign: 'right', cellWidth: 22 },
      5: { cellWidth: 25 }
    }
  })

  // Recommendations Section
  if ((doc as any).lastAutoTable.finalY > 240) {
    doc.addPage()
    yPos = 20
  } else {
    yPos = (doc as any).lastAutoTable.finalY + 15
  }

  doc.setFontSize(14)
  doc.setTextColor(...primaryColor)
  doc.text('Recommendations', 20, yPos)
  yPos += 8

  doc.setFontSize(9)
  doc.setTextColor(60, 60, 60)

  const recommendations = generateRecommendations(data)
  recommendations.forEach((rec, index) => {
    if (yPos > 270) {
      doc.addPage()
      yPos = 20
    }
    doc.text(`${index + 1}. ${rec}`, 25, yPos, { maxWidth: 160 })
    yPos += 10
  })

  // Footer on all pages
  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150, 150, 150)
    doc.text(
      `Page ${i} of ${pageCount}`,
      105,
      290,
      { align: 'center' }
    )
    doc.text(
      'Manufacturing Excellence System - Downtime Analysis Report',
      105,
      285,
      { align: 'center' }
    )
  }

  return doc
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-GB', { 
    day: '2-digit', 
    month: 'short', 
    year: 'numeric' 
  })
}

function generateRecommendations(data: ReportData): string[] {
  const recommendations: string[] = []

  // Top equipment issues
  if (data.equipmentBreakdown.length > 0) {
    const topEquipment = data.equipmentBreakdown[0]
    const pct = ((topEquipment.totalDowntime / data.summary.totalDowntimeHours) * 100).toFixed(1)
    recommendations.push(
      `Focus preventive maintenance efforts on ${topEquipment.equipment}, which accounts for ${pct}% of total downtime with ${topEquipment.eventCount} events.`
    )
  }

  // Top fault issues
  if (data.faultBreakdown.length > 0) {
    const topFault = data.faultBreakdown[0]
    recommendations.push(
      `Investigate root cause of "${topFault.fault}" which occurred ${topFault.occurrences} times, totaling ${topFault.totalDowntime.toFixed(2)} hours of downtime.`
    )
  }

  // Availability recommendation
  const availability = parseFloat(data.summary.availability)
  if (availability < 85) {
    recommendations.push(
      `Current availability of ${availability.toFixed(2)}% is below the 85% target. Implement immediate corrective actions on top downtime contributors.`
    )
  } else if (availability < 90) {
    recommendations.push(
      `Availability of ${availability.toFixed(2)}% meets minimum targets but has room for improvement. Consider predictive maintenance strategies.`
    )
  }

  // Event frequency
  const avgEventsPerDay = data.summary.totalEvents / data.summary.daysCovered
  if (avgEventsPerDay > 5) {
    recommendations.push(
      `High event frequency (${avgEventsPerDay.toFixed(1)} events/day) suggests potential systemic issues. Review maintenance procedures and operator training.`
    )
  }

  // Mean time between failures
  if (data.equipmentBreakdown.length > 0) {
    const highFreqEquip = data.equipmentBreakdown.filter(e => e.eventCount > 3)
    if (highFreqEquip.length > 0) {
      recommendations.push(
        `Equipment with high failure frequency: ${highFreqEquip.map(e => e.equipment).join(', ')}. Consider condition monitoring and predictive maintenance implementation.`
      )
    }
  }

  return recommendations
}


