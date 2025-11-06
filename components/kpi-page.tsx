"use client"

import { useState, useCallback, useEffect } from "react"
import { Card } from "@/components/ui/card"
import {
  TrendingUp,
  TrendingDown,
  Minus,
  ArrowUpRight,
  ArrowDownRight,
  X,
  AlertTriangle,
  Wrench,
  Package,
  FileText,
  ClipboardList,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  ReferenceLine,
} from "recharts"

const downtimeBreakdowns = {
  "Bread Plant Downtime": [
    { machine: "Mixer 2", issue: "Belt replacement", duration: "18 mins", time: "06:45" },
    { machine: "Oven 1", issue: "Temperature sensor fault", duration: "15 mins", time: "10:20" },
    { machine: "Slicer 3", issue: "Blade adjustment", duration: "12 mins", time: "14:30" },
  ],
  "Crumpet Plant Downtime": [
    { machine: "Griddle 2", issue: "Gas pressure issue", duration: "12 mins", time: "08:15" },
    { machine: "Batter mixer", issue: "Motor overheating", duration: "10 mins", time: "13:45" },
  ],
  "Overall Downtime": [
    { plant: "Bread Plant", total: "45 mins", incidents: 3 },
    { plant: "Crumpet Plant", total: "22 mins", incidents: 2 },
  ],
}

const damageIncidents = {
  "Bread Plant Damage": [
    { type: "Crushed loaves", quantity: "24 units", cause: "Conveyor jam", time: "09:30" },
    { type: "Burnt product", quantity: "18 units", cause: "Oven temperature spike", time: "11:15" },
    { type: "Packaging defect", quantity: "12 units", cause: "Sealer malfunction", time: "15:20" },
  ],
  "Crumpet Plant Damage": [
    { type: "Undercooked", quantity: "32 units", cause: "Griddle temperature low", time: "10:45" },
    { type: "Misshapen", quantity: "28 units", cause: "Batter consistency", time: "14:00" },
  ],
}

const zm02Details = {
  completed: [
    { task: "Line 1 - Daily lubrication", engineer: "JM", time: "07:00", duration: "15 mins" },
    { task: "Line 2 - Belt tension check", engineer: "RP", time: "08:30", duration: "20 mins" },
    { task: "Line 3 - Safety guard inspection", engineer: "AS", time: "10:00", duration: "10 mins" },
    { task: "Mixer - Bearing temperature check", engineer: "JM", time: "12:00", duration: "15 mins" },
  ],
  pending: [{ task: "Line 4 - Conveyor alignment", engineer: "TBD", scheduled: "16:00" }],
}

const zm03Details = {
  total: 8,
  incidents: [
    { id: "ZM03-001", machine: "Mixer 2", issue: "Unusual vibration detected", raised: "08:30", engineer: "JM" },
    { id: "ZM03-002", machine: "Oven 1", issue: "Temperature fluctuation", raised: "10:15", engineer: "RP" },
    { id: "ZM03-003", machine: "Slicer 3", issue: "Blade wear noticed", raised: "11:45", engineer: "AS" },
    { id: "ZM03-004", machine: "Conveyor 4", issue: "Belt tracking issue", raised: "13:20", engineer: "JM" },
    { id: "ZM03-005", machine: "Packaging Line 2", issue: "Sealer inconsistency", raised: "14:50", engineer: "RP" },
  ],
}

const zm01Details = {
  total: 15,
  breakdown: [
    { source: "Created from ZM02", count: 6, color: "#f97316" }, // Warburtons orange
    { source: "Created from ZM03", count: 5, color: "#ef4444" }, // Red
    { source: "Proactive", count: 4, color: "#22c55e" }, // Green
  ],
  recentOrders: [
    { id: "ZM01-045", description: "Replace Mixer 2 bearings", source: "ZM03", engineer: "JM", status: "In Progress" },
    {
      id: "ZM01-046",
      description: "Oven 1 temperature sensor replacement",
      source: "ZM02",
      engineer: "RP",
      status: "Ordered",
    },
    {
      id: "ZM01-047",
      description: "Conveyor belt replacement",
      source: "Proactive",
      engineer: "AS",
      status: "Completed",
    },
    { id: "ZM01-048", description: "Slicer blade set", source: "ZM03", engineer: "JM", status: "Ordered" },
  ],
}

const zm01Breakdown = [
  { name: "From ZM02", value: 6, fill: "#f97316" }, // Warburtons orange
  { name: "From ZM03", value: 5, fill: "#ef4444" }, // Red
  { name: "Proactive", value: 4, fill: "#22c55e" }, // Green
]

const dailyDowntimeBreakdowns = {
  "Bread Plant Downtime": {
    Mon: [
      { machine: "Mixer 1", issue: "Motor overheating", duration: "22 mins", time: "07:30" },
      { machine: "Oven 2", issue: "Gas valve issue", duration: "18 mins", time: "11:45" },
    ],
    Tue: [
      { machine: "Slicer 2", issue: "Blade replacement", duration: "25 mins", time: "09:15" },
      { machine: "Packaging Line 1", issue: "Conveyor jam", duration: "15 mins", time: "14:20" },
    ],
    Wed: [{ machine: "Mixer 3", issue: "Belt tension", duration: "20 mins", time: "08:00" }],
    Thu: [
      { machine: "Oven 1", issue: "Temperature sensor", duration: "18 mins", time: "10:30" },
      { machine: "Proofer", issue: "Humidity control", duration: "12 mins", time: "15:45" },
    ],
    Fri: [{ machine: "Slicer 1", issue: "Calibration needed", duration: "16 mins", time: "07:15" }],
    Sat: [{ machine: "Packaging Line 2", issue: "Sealer malfunction", duration: "14 mins", time: "12:00" }],
    Sun: [
      { machine: "Mixer 2", issue: "Belt replacement", duration: "18 mins", time: "06:45" },
      { machine: "Oven 1", issue: "Temperature sensor fault", duration: "15 mins", time: "10:20" },
      { machine: "Slicer 3", issue: "Blade adjustment", duration: "12 mins", time: "14:30" },
    ],
  },
  "Crumpet Plant Downtime": {
    Mon: [{ machine: "Griddle 1", issue: "Heating element", duration: "12 mins", time: "08:30" }],
    Tue: [{ machine: "Batter mixer", issue: "Motor issue", duration: "10 mins", time: "10:15" }],
    Wed: [{ machine: "Griddle 3", issue: "Temperature control", duration: "9 mins", time: "13:20" }],
    Thu: [{ machine: "Packaging unit", issue: "Conveyor alignment", duration: "11 mins", time: "09:45" }],
    Fri: [{ machine: "Griddle 2", issue: "Gas pressure", duration: "8 mins", time: "14:00" }],
    Sat: [{ machine: "Batter mixer", issue: "Cleaning cycle", duration: "7 mins", time: "11:30" }],
    Sun: [
      { machine: "Griddle 2", issue: "Gas pressure issue", duration: "12 mins", time: "08:15" },
      { machine: "Batter mixer", issue: "Motor overheating", duration: "10 mins", time: "13:45" },
    ],
  },
  "Overall Downtime": {
    Mon: [
      { plant: "Bread Plant", total: "40 mins", incidents: 2 },
      { plant: "Crumpet Plant", total: "12 mins", incidents: 1 },
    ],
    Tue: [
      { plant: "Bread Plant", total: "40 mins", incidents: 2 },
      { plant: "Crumpet Plant", total: "10 mins", incidents: 1 },
    ],
    Wed: [
      { plant: "Bread Plant", total: "20 mins", incidents: 1 },
      { plant: "Crumpet Plant", total: "9 mins", incidents: 1 },
    ],
    Thu: [
      { plant: "Bread Plant", total: "30 mins", incidents: 2 },
      { plant: "Crumpet Plant", total: "11 mins", incidents: 1 },
    ],
    Fri: [
      { plant: "Bread Plant", total: "16 mins", incidents: 1 },
      { plant: "Crumpet Plant", total: "8 mins", incidents: 1 },
    ],
    Sat: [
      { plant: "Bread Plant", total: "14 mins", incidents: 1 },
      { plant: "Crumpet Plant", total: "7 mins", incidents: 1 },
    ],
    Sun: [
      { plant: "Bread Plant", total: "45 mins", incidents: 3 },
      { plant: "Crumpet Plant", total: "22 mins", incidents: 2 },
    ],
  },
}

const dailyDamageIncidents = {
  "Bread Plant Damage": {
    Mon: [
      { type: "Burnt product", quantity: "15 units", cause: "Oven temperature spike", time: "09:00" },
      { type: "Packaging defect", quantity: "10 units", cause: "Sealer issue", time: "14:30" },
    ],
    Tue: [{ type: "Crushed loaves", quantity: "20 units", cause: "Conveyor jam", time: "11:15" }],
    Wed: [{ type: "Misshapen", quantity: "12 units", cause: "Proofer timing", time: "10:45" }],
    Thu: [{ type: "Burnt product", quantity: "18 units", cause: "Temperature control", time: "13:20" }],
    Fri: [{ type: "Packaging defect", quantity: "14 units", cause: "Wrapper alignment", time: "15:00" }],
    Sat: [{ type: "Crushed loaves", quantity: "16 units", cause: "Handling error", time: "12:30" }],
    Sun: [
      { type: "Crushed loaves", quantity: "24 units", cause: "Conveyor jam", time: "09:30" },
      { type: "Burnt product", quantity: "18 units", cause: "Oven temperature spike", time: "11:15" },
      { type: "Packaging defect", quantity: "12 units", cause: "Sealer malfunction", time: "15:20" },
    ],
  },
  "Crumpet Plant Damage": {
    Mon: [{ type: "Undercooked", quantity: "25 units", cause: "Griddle temperature", time: "08:45" }],
    Tue: [{ type: "Misshapen", quantity: "22 units", cause: "Batter consistency", time: "10:30" }],
    Wed: [{ type: "Burnt", quantity: "18 units", cause: "Timing issue", time: "13:15" }],
    Thu: [{ type: "Undercooked", quantity: "28 units", cause: "Temperature drop", time: "09:20" }],
    Fri: [{ type: "Misshapen", quantity: "20 units", cause: "Batter mix", time: "14:45" }],
    Sat: [{ type: "Packaging defect", quantity: "24 units", cause: "Sealer issue", time: "11:00" }],
    Sun: [
      { type: "Undercooked", quantity: "32 units", cause: "Griddle temperature low", time: "10:45" },
      { type: "Misshapen", quantity: "28 units", cause: "Batter consistency", time: "14:00" },
    ],
  },
}

const kpis = [
  {
    title: "Bread Plant Downtime",
    value: "45 mins",
    change: -25,
    comparison: "vs previous day",
    trend: "down",
    description: "Yesterday's unplanned downtime for bread production",
    sparklineData: [75, 68, 72, 65, 58, 52, 45],
    target: 60,
    unit: "mins",
    category: "plant",
  },
  {
    title: "Crumpet Plant Downtime",
    value: "22 mins",
    change: -15,
    comparison: "vs previous day",
    trend: "down",
    description: "Yesterday's unplanned downtime for crumpet production",
    sparklineData: [35, 32, 28, 30, 26, 24, 22],
    target: 30,
    unit: "mins",
    category: "plant",
  },
  {
    title: "Overall Downtime",
    value: "67 mins",
    change: -22,
    comparison: "vs previous day",
    trend: "down",
    description: "Total unplanned downtime across all production lines",
    sparklineData: [110, 100, 95, 88, 82, 75, 67],
    target: 90,
    unit: "mins",
    category: "plant",
  },
  {
    title: "Bread Plant Damage",
    value: "1.4%",
    change: -0.3,
    comparison: "vs previous day",
    trend: "down",
    description: "Product damage rate for bread production",
    sparklineData: [2.1, 1.9, 1.8, 1.7, 1.6, 1.5, 1.4],
    target: 2,
    unit: "%",
    category: "plant",
  },
  {
    title: "Crumpet Plant Damage",
    value: "1.8%",
    change: 0.2,
    comparison: "vs previous day",
    trend: "up",
    description: "Product damage rate for crumpet production",
    sparklineData: [1.5, 1.6, 1.5, 1.7, 1.6, 1.7, 1.8],
    target: 2,
    unit: "%",
    category: "plant",
  },
  {
    title: "Yesterday's ZM02 Compliance",
    value: "93%",
    change: 2,
    comparison: "vs last week",
    trend: "up",
    description: "ZM02 maintenance tasks completed on time",
    sparklineData: [88, 89, 90, 91, 91, 92, 93],
    target: 90,
    unit: "%",
    category: "engineering",
  },
  {
    title: "ZM01s from ZM02s Yesterday",
    value: "40%",
    change: 5,
    comparison: "vs previous day",
    trend: "up",
    description: "Percentage of work orders created from ZM02 maintenance tasks",
    sparklineData: [33, 38, 31, 40, 35, 36, 40],
    target: 25,
    unit: "%",
    category: "engineering",
  },
  {
    title: "ZM03s Raised Yesterday",
    value: "8",
    change: 0,
    comparison: "maintenance requests",
    trend: "neutral",
    description: "Number of ZM03 maintenance requests raised yesterday",
    sparklineData: [6, 7, 5, 8, 7, 6, 8],
    target: null,
    unit: "",
    category: "engineering",
  },
  {
    title: "ZM01s Created Yesterday",
    value: "15",
    change: 12,
    comparison: "vs previous day",
    trend: "up",
    description: "Work orders created from ZM02, ZM03, and proactive maintenance",
    sparklineData: [10, 12, 11, 13, 12, 13, 15],
    target: null,
    unit: "",
    category: "engineering",
    chartData: zm01Breakdown,
    chartType: "pie",
  },
]

const CustomTooltip = ({ active, payload, label, unit }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border-2 border-border rounded-lg shadow-xl p-4">
        <p className="text-sm font-semibold text-foreground mb-2">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-base font-bold text-foreground" style={{ color: entry.color }}>
            {entry.name}: {entry.value}
            {unit}
          </p>
        ))}
      </div>
    )
  }
  return null
}

export function KPIPage() {
  const [activeTab, setActiveTab] = useState<"plant" | "engineering">("plant")
  const [selectedKPI, setSelectedKPI] = useState<string | null>(null)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [tappedCard, setTappedCard] = useState<string | null>(null)
  const [lastTap, setLastTap] = useState<number>(0)
  const [tappedBar, setTappedBar] = useState<string | null>(null)
  const [lastBarTap, setLastBarTap] = useState<number>(0)
  
  // State for real-time KPI data
  const [realTimeKPIs, setRealTimeKPIs] = useState<any>({
    breadDowntime: 0,
    crumpetDowntime: 0,
    zm03Count: 0,
    zm01Count: 15,
    zm02Count: 6,
    zm02Compliance: 93,
    breadDamage: 1.4,
    crumpetDamage: 1.8
  })

  // Fetch real-time KPI data
  useEffect(() => {
    const fetchKPIs = async () => {
      try {
        const [breadDowntime, crumpetDowntime, zm03Data, manualMetrics] = await Promise.all([
          fetch('/api/kpis/downtime?plant=bread&hoursBack=24').then(r => r.json()),
          fetch('/api/kpis/downtime?plant=crumpet&hoursBack=24').then(r => r.json()),
          fetch('/api/kpis/zm03?hoursBack=24').then(r => r.json()),
          fetch('/api/kpis/manual-metrics').then(r => r.json()).catch(() => ({}))
        ])

        setRealTimeKPIs({
          breadDowntime: breadDowntime.downtime_minutes || 0,
          crumpetDowntime: crumpetDowntime.downtime_minutes || 0,
          zm03Count: zm03Data.count || 0,
          zm01Count: manualMetrics.zm01_count || 15,
          zm02Count: manualMetrics.zm02_count || 6,
          zm02Compliance: manualMetrics.zm02_compliance_percent || 93,
          breadDamage: manualMetrics.bread_plant_damage_percent || 1.4,
          crumpetDamage: manualMetrics.crumpet_plant_damage_percent || 1.8
        })
      } catch (error) {
        console.error('Failed to fetch KPIs:', error)
      }
    }

    fetchKPIs()
    // Refresh every 2 minutes
    const interval = setInterval(fetchKPIs, 120000)
    return () => clearInterval(interval)
  }, [])

  // Update kpis array with real-time data
  const dynamicKPIs = kpis.map(kpi => {
    if (kpi.title === "Bread Plant Downtime") {
      return { ...kpi, value: `${realTimeKPIs.breadDowntime} mins` }
    }
    if (kpi.title === "Crumpet Plant Downtime") {
      return { ...kpi, value: `${realTimeKPIs.crumpetDowntime} mins` }
    }
    if (kpi.title === "Overall Downtime") {
      const total = realTimeKPIs.breadDowntime + realTimeKPIs.crumpetDowntime
      return { ...kpi, value: `${total} mins` }
    }
    if (kpi.title === "ZM03s Raised Yesterday") {
      return { ...kpi, value: `${realTimeKPIs.zm03Count}` }
    }
    if (kpi.title === "ZM01s Created Yesterday") {
      return { ...kpi, value: `${realTimeKPIs.zm01Count}` }
    }
    if (kpi.title === "Yesterday's ZM02 Compliance") {
      return { ...kpi, value: `${realTimeKPIs.zm02Compliance}%` }
    }
    if (kpi.title === "Bread Plant Damage") {
      return { ...kpi, value: `${realTimeKPIs.breadDamage}%` }
    }
    if (kpi.title === "Crumpet Plant Damage") {
      return { ...kpi, value: `${realTimeKPIs.crumpetDamage}%` }
    }
    if (kpi.title === "ZM01s from ZM02s Yesterday") {
      const percentage = realTimeKPIs.zm02Count > 0 
        ? Math.round((realTimeKPIs.zm01Count / realTimeKPIs.zm02Count) * 100) 
        : 0
      return { ...kpi, value: `${percentage}%` }
    }
    return kpi
  })

  const filteredKPIs = dynamicKPIs.filter((kpi) => kpi.category === activeTab)

  const handleCardTap = useCallback((kpiTitle: string) => {
    const now = Date.now()
    const DOUBLE_TAP_DELAY = 300 // ms

    if (now - lastTap < DOUBLE_TAP_DELAY && tappedCard === kpiTitle) {
      // Double tap - open detail view
      setSelectedKPI(kpiTitle)
      setSelectedDay(null)
      setTappedCard(null)
      setLastTap(0)
    } else {
      // Single tap - show visual feedback
      setTappedCard(kpiTitle)
      setLastTap(now)
      
      // Clear the tap state after a delay
      setTimeout(() => {
        setTappedCard(null)
      }, 400)
    }
  }, [lastTap, tappedCard])

  const handleBarTap = useCallback((day: string, kpiTitle: string) => {
    const now = Date.now()
    const DOUBLE_TAP_DELAY = 300 // ms

    if (now - lastBarTap < DOUBLE_TAP_DELAY && tappedBar === day) {
      // Double tap - show day details
      setSelectedDay(day)
      setTappedBar(null)
      setLastBarTap(0)
    } else {
      // Single tap - show visual feedback
      setTappedBar(day)
      setLastBarTap(now)
      
      // Clear the tap state after a delay
      setTimeout(() => {
        setTappedBar(null)
      }, 400)
    }
  }, [lastBarTap, tappedBar])

  const getDayLabels = () => {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    const today = new Date().getDay()
    const result = []
    for (let i = 6; i >= 0; i--) {
      const dayIndex = (today - i + 7) % 7
      result.push(days[dayIndex])
    }
    return result
  }

  const renderDetailedView = () => {
    if (!selectedKPI) return null

    const kpiData = kpis.find((k) => k.title === selectedKPI)
    const hasHistoricalData = kpiData && kpiData.sparklineData && !kpiData.chartType

    if (selectedDay && (selectedKPI.includes("Downtime") || selectedKPI.includes("Damage"))) {
      const isDowntime = selectedKPI.includes("Downtime")
      const breakdowns = isDowntime
        ? dailyDowntimeBreakdowns[selectedKPI as keyof typeof dailyDowntimeBreakdowns]?.[selectedDay]
        : dailyDamageIncidents[selectedKPI as keyof typeof dailyDamageIncidents]?.[selectedDay]

      if (!breakdowns) return null

      return (
        <div className="space-y-4">
          <button
            onClick={() => setSelectedDay(null)}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4"
          >
            ← Back to 7-day trend
          </button>
          <div className="flex items-center gap-3 mb-4">
            <div
              className={cn(
                "h-10 w-10 rounded-lg flex items-center justify-center",
                isDowntime ? "bg-destructive/10" : "bg-status-stopped/10",
              )}
            >
              {isDowntime ? (
                <AlertTriangle className="h-5 w-5 text-destructive" />
              ) : (
                <Package className="h-5 w-5 text-status-stopped" />
              )}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                {selectedKPI} - {selectedDay}
              </h3>
              <p className="text-sm text-muted-foreground">{isDowntime ? "Breakdown details" : "Damage incidents"}</p>
            </div>
          </div>
          <div className="space-y-3">
            {breakdowns.map((item: any, index: number) => (
              <div key={index} className="p-4 rounded-lg bg-secondary/50 border border-border">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <p className="font-semibold text-foreground">{item.machine || item.plant || item.type}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.issue || item.cause || `${item.incidents} incidents`}
                    </p>
                  </div>
                  <span className={cn("text-lg font-bold", isDowntime ? "text-destructive" : "text-status-stopped")}>
                    {item.duration || item.total || item.quantity}
                  </span>
                </div>
                {item.time && <p className="text-xs text-muted-foreground">Time: {item.time}</p>}
              </div>
            ))}
          </div>
        </div>
      )
    }

    if (hasHistoricalData) {
      const dayLabels = getDayLabels()
      const isDowntimeOrDamage = kpiData.title.includes("Downtime") || kpiData.title.includes("Damage")
      const historicalChartData = kpiData.sparklineData.map((value, idx) => {
        const meetsTarget = kpiData.target
          ? isDowntimeOrDamage
            ? value <= kpiData.target
            : value >= kpiData.target
          : true
        return {
          day: dayLabels[idx],
          value: value,
          target: kpiData.target || 0,
          fill: meetsTarget ? "#22c55e" : "#ef4444",
        }
      })

      return (
        <div className="space-y-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">{selectedKPI}</h3>
              <p className="text-sm text-muted-foreground">
                {isDowntimeOrDamage ? "Click on a day to see detailed breakdowns" : "7-day historical trend"}
              </p>
            </div>
          </div>

          <div className="bg-secondary/30 rounded-lg p-6">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={historicalChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: "currentColor", fontSize: 14 }}
                  tickLine={{ stroke: "currentColor" }}
                  axisLine={{ stroke: "currentColor" }}
                  className="text-foreground"
                />
                <YAxis
                  tick={{ fill: "currentColor", fontSize: 14 }}
                  tickLine={{ stroke: "currentColor" }}
                  axisLine={{ stroke: "currentColor" }}
                  className="text-foreground"
                  label={{
                    value: kpiData.unit,
                    angle: -90,
                    position: "insideLeft",
                    style: { fill: "currentColor", fontSize: "14px" },
                    className: "text-foreground",
                  }}
                />
                <Tooltip content={<CustomTooltip unit={kpiData.unit} />} />
                <Legend wrapperStyle={{ fontSize: "14px" }} iconType="circle" />
                {kpiData.target && (
                  <ReferenceLine
                    y={kpiData.target}
                    stroke="#f97316"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    label={{
                      value: `Target: ${kpiData.target}${kpiData.unit}`,
                      position: "right",
                      fill: "currentColor",
                      fontSize: 14,
                      fontWeight: "bold",
                      className: "text-foreground",
                    }}
                  />
                )}
                <Bar
                  dataKey="value"
                  name="Actual"
                  radius={[8, 8, 0, 0]}
                  onClick={isDowntimeOrDamage ? (data: any) => setSelectedDay(data.day) : undefined}
                  cursor={isDowntimeOrDamage ? "pointer" : "default"}
                >
                  {historicalChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-secondary/50 border border-border">
              <p className="text-sm text-muted-foreground mb-1">Current Value</p>
              <p className="text-2xl font-bold text-foreground">{kpiData.value}</p>
            </div>
            {kpiData.target && (
              <div className="p-4 rounded-lg bg-secondary/50 border border-border">
                <p className="text-sm text-muted-foreground mb-1">Target</p>
                <p className="text-2xl font-bold text-foreground">
                  {isDowntimeOrDamage ? "≤ " : "≥ "}
                  {kpiData.target}
                  {kpiData.unit}
                </p>
              </div>
            )}
          </div>
        </div>
      )
    }

    if (selectedKPI.includes("Downtime")) {
      const breakdowns = downtimeBreakdowns[selectedKPI as keyof typeof downtimeBreakdowns]
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-lg bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">{selectedKPI}</h3>
              <p className="text-sm text-muted-foreground">Breakdown details</p>
            </div>
          </div>
          <div className="space-y-3">
            {breakdowns.map((item: any, index: number) => (
              <div key={index} className="p-4 rounded-lg bg-secondary/50 border border-border">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <p className="font-semibold text-foreground">{item.machine || item.plant}</p>
                    <p className="text-sm text-muted-foreground">{item.issue || `${item.incidents} incidents`}</p>
                  </div>
                  <span className="text-lg font-bold text-destructive">{item.duration || item.total}</span>
                </div>
                {item.time && <p className="text-xs text-muted-foreground">Time: {item.time}</p>}
              </div>
            ))}
          </div>
        </div>
      )
    }

    if (selectedKPI.includes("Damage")) {
      const incidents = damageIncidents[selectedKPI as keyof typeof damageIncidents]
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-lg bg-status-stopped/10 flex items-center justify-center">
              <Package className="h-5 w-5 text-status-stopped" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">{selectedKPI}</h3>
              <p className="text-sm text-muted-foreground">Damage incidents</p>
            </div>
          </div>
          <div className="space-y-3">
            {incidents.map((item: any, index: number) => (
              <div key={index} className="p-4 rounded-lg bg-secondary/50 border border-border">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <p className="font-semibold text-foreground">{item.type}</p>
                    <p className="text-sm text-muted-foreground">{item.cause}</p>
                  </div>
                  <span className="text-sm font-bold text-status-stopped">{item.quantity}</span>
                </div>
                <p className="text-xs text-muted-foreground">Time: {item.time}</p>
              </div>
            ))}
          </div>
        </div>
      )
    }

    if (selectedKPI.includes("ZM02")) {
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Wrench className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">{selectedKPI}</h3>
              <p className="text-sm text-muted-foreground">Maintenance task details</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-status-running mb-3">Completed Tasks</h4>
              <div className="space-y-2">
                {zm02Details.completed.map((task, index) => (
                  <div key={index} className="p-3 rounded-lg bg-status-running/5 border border-status-running/20">
                    <div className="flex items-start justify-between mb-1">
                      <p className="font-medium text-foreground text-sm">{task.task}</p>
                      <span className="text-xs font-semibold text-status-running">{task.duration}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>Engineer: {task.engineer}</span>
                      <span>•</span>
                      <span>{task.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-status-stopped mb-3">Pending Tasks</h4>
              <div className="space-y-2">
                {zm02Details.pending.map((task, index) => (
                  <div key={index} className="p-3 rounded-lg bg-status-stopped/5 border border-status-stopped/20">
                    <p className="font-medium text-foreground text-sm mb-1">{task.task}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>Scheduled: {task.scheduled}</span>
                      <span>•</span>
                      <span>Engineer: {task.engineer}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )
    }

    if (selectedKPI.includes("ZM03")) {
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-lg bg-status-stopped/10 flex items-center justify-center">
              <FileText className="h-5 w-5 text-status-stopped" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">{selectedKPI}</h3>
              <p className="text-sm text-muted-foreground">Maintenance requests raised yesterday</p>
            </div>
          </div>
          <div className="space-y-3">
            {zm03Details.incidents.map((item, index) => (
              <div key={index} className="p-4 rounded-lg bg-secondary/50 border border-border">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono font-semibold text-primary">{item.id}</span>
                      <span className="text-xs text-muted-foreground">{item.raised}</span>
                    </div>
                    <p className="font-semibold text-foreground">{item.machine}</p>
                    <p className="text-sm text-muted-foreground">{item.issue}</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Raised by: {item.engineer}</p>
              </div>
            ))}
          </div>
        </div>
      )
    }

    if (selectedKPI.includes("ZM01")) {
      return (
        <div className="space-y-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <ClipboardList className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">{selectedKPI}</h3>
              <p className="text-sm text-muted-foreground">Work order breakdown by source</p>
            </div>
          </div>

          <div className="bg-secondary/30 rounded-lg p-6">
            <h4 className="text-sm font-semibold text-foreground mb-4 text-center">Source Distribution</h4>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={zm01Details.breakdown}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ count }) => `${count}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {zm01Details.breakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "2px solid hsl(var(--border))",
                    borderRadius: "8px",
                    padding: "12px",
                    color: "hsl(var(--foreground))",
                  }}
                  itemStyle={{
                    color: "hsl(var(--foreground))",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-3 gap-4 mt-4">
              {zm01Details.breakdown.map((item, index) => (
                <div key={index} className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-2xl font-bold text-foreground">{item.count}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{item.source}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-3">Recent Work Orders</h4>
            <div className="space-y-2">
              {zm01Details.recentOrders.map((order, index) => (
                <div key={index} className="p-3 rounded-lg bg-secondary/50 border border-border">
                  <div className="flex items-start justify-between mb-1">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono font-semibold text-primary">{order.id}</span>
                        <span
                          className={cn(
                            "text-xs px-2 py-0.5 rounded-full font-semibold",
                            order.status === "Completed"
                              ? "bg-status-running/10 text-status-running"
                              : order.status === "In Progress"
                                ? "bg-primary/10 text-primary"
                                : "bg-status-stopped/10 text-status-stopped",
                          )}
                        >
                          {order.status}
                        </span>
                      </div>
                      <p className="font-medium text-foreground text-sm">{order.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>Source: {order.source}</span>
                    <span>•</span>
                    <span>Engineer: {order.engineer}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )
    }

    return null
  }

  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden">
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-1">Key Performance Indicators</h1>
          <p className="text-muted-foreground text-sm">Smart metrics with contextual insights and trends</p>
        </div>
        <div className="px-3 py-1.5 rounded-xl bg-secondary/50 border border-border">
          <p className="text-xs text-muted-foreground">Last updated</p>
          <p className="text-sm font-semibold text-foreground">2 minutes ago</p>
        </div>
      </div>

      <div className="flex gap-2 border-b border-border flex-shrink-0">
        <button
          onClick={() => setActiveTab("plant")}
          className={cn(
            "px-6 py-3 font-semibold text-sm transition-all relative active:scale-95",
            activeTab === "plant" ? "text-primary" : "text-muted-foreground",
          )}
        >
          Plant
          {activeTab === "plant" && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />}
        </button>
        <button
          onClick={() => setActiveTab("engineering")}
          className={cn(
            "px-6 py-3 font-semibold text-sm transition-all relative active:scale-95",
            activeTab === "engineering" ? "text-primary" : "text-muted-foreground",
          )}
        >
          Engineering
          {activeTab === "engineering" && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />}
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 auto-rows-min overflow-y-auto">
        {filteredKPIs.map((kpi, index) => {
          const TrendIcon = kpi.trend === "up" ? TrendingUp : kpi.trend === "down" ? TrendingDown : Minus
          const ArrowIcon = kpi.trend === "up" ? ArrowUpRight : ArrowDownRight

          const isDowntimeOrDamage = kpi.title.includes("Downtime") || kpi.title.includes("Damage")
          const trendColor =
            kpi.trend === "up"
              ? isDowntimeOrDamage
                ? "text-destructive"
                : "text-status-running"
              : kpi.trend === "down"
                ? isDowntimeOrDamage
                  ? "text-status-running"
                  : "text-destructive"
                : "text-muted-foreground"

          const trendBg =
            kpi.trend === "up"
              ? isDowntimeOrDamage
                ? "bg-destructive/10"
                : "bg-status-running/10"
              : kpi.trend === "down"
                ? isDowntimeOrDamage
                  ? "bg-status-running/10"
                  : "bg-destructive/10"
                : "bg-secondary"

          const currentValue = Number.parseFloat(kpi.value)
          const isMetTarget = kpi.target
            ? isDowntimeOrDamage
              ? currentValue <= kpi.target
              : currentValue >= kpi.target
            : true

          const dayLabels = getDayLabels()
          const trendChartData = kpi.sparklineData.map((value, idx) => {
            const meetsTarget = kpi.target ? (isDowntimeOrDamage ? value <= kpi.target : value >= kpi.target) : true
            return {
              day: dayLabels[idx],
              value: value,
              fill: meetsTarget ? "#22c55e" : "#ef4444",
            }
          })

          const isTapped = tappedCard === kpi.title

          return (
            <Card
              key={kpi.title}
              onClick={() => handleCardTap(kpi.title)}
              className={cn(
                "bg-card border-border p-3 shadow-lg transition-all duration-200 group animate-slide-up cursor-pointer",
                isTapped ? "shadow-2xl border-primary scale-[0.98]" : "shadow-lg border-border"
              )}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-[11px] font-medium text-muted-foreground mb-1">{kpi.title}</p>
                    <p className={cn("text-2xl font-bold transition-colors", isTapped ? "text-primary" : "text-foreground")}>
                      {kpi.value}
                    </p>
                  </div>
                  <div className={cn("h-9 w-9 rounded-lg flex items-center justify-center", trendBg)}>
                    <TrendIcon className={cn("h-5 w-5", trendColor)} />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {kpi.trend !== "neutral" && (
                    <div
                      className={cn("flex items-center gap-1 px-2 py-1 rounded-full font-bold text-[11px]", trendBg)}
                    >
                      <ArrowIcon className={cn("h-3 w-3", trendColor)} />
                      <span className={trendColor}>
                        {kpi.change > 0 ? "+" : ""}
                        {kpi.change}
                        {kpi.unit === "%" ? "pp" : "%"}
                      </span>
                    </div>
                  )}
                  <span className="text-[11px] text-muted-foreground font-medium">{kpi.comparison}</span>
                </div>

                <p className="text-[10px] text-muted-foreground leading-snug">{kpi.description}</p>

                {kpi.target && !kpi.chartType && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-muted-foreground">
                        Target: {isDowntimeOrDamage ? "≤ " : "≥ "}
                        {kpi.target}
                        {kpi.unit}
                      </span>
                      <span className={cn("font-semibold", isMetTarget ? "text-status-running" : "text-destructive")}>
                        {isMetTarget ? "✓ Met" : "✗ Not Met"}
                      </span>
                    </div>
                    <div className="h-2 bg-secondary rounded-full overflow-hidden">
                      <div
                        className={cn(
                          "h-full transition-all duration-500 rounded-full",
                          isMetTarget ? "bg-status-running" : "bg-destructive",
                        )}
                        style={{
                          width: `${Math.min(100, (currentValue / kpi.target) * 100)}%`,
                        }}
                      />
                    </div>
                    <div 
                      className="h-32 bg-secondary/30 rounded-lg p-2 relative group/chart"
                      onClick={(e) => {
                        if (isDowntimeOrDamage) {
                          const target = e.target as HTMLElement
                          if (target.tagName === 'path' || target.closest('.recharts-bar-rectangle')) {
                            e.stopPropagation()
                          }
                        }
                      }}
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={trendChartData}
                          onClick={isDowntimeOrDamage ? (data: any) => {
                            if (data && data.activePayload && data.activePayload[0]) {
                              handleBarTap(data.activePayload[0].payload.day, kpi.title)
                            }
                          } : undefined}
                        >
                          <XAxis
                            dataKey="day"
                            tick={{ fill: "currentColor", fontSize: 9 }}
                            tickLine={{ stroke: "currentColor" }}
                            axisLine={{ stroke: "currentColor" }}
                            className="text-foreground"
                          />
                          <Tooltip content={<CustomTooltip unit={kpi.unit} />} />
                          <ReferenceLine y={kpi.target} stroke="#f97316" strokeWidth={1.5} strokeDasharray="3 3" />
                          <Bar 
                            dataKey="value" 
                            radius={[3, 3, 0, 0]}
                          >
                            {trendChartData.map((entry, idx) => (
                              <Cell 
                                key={`cell-${idx}`} 
                                fill={entry.fill}
                                fillOpacity={tappedBar === entry.day ? 0.7 : 1}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {kpi.chartType === "pie" && kpi.chartData && (
                  <div className="space-y-2">
                    <div className="h-40 bg-secondary/30 rounded-lg p-3">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={kpi.chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={30}
                            outerRadius={50}
                            paddingAngle={2}
                            dataKey="value"
                          >
                            {kpi.chartData.map((entry: any, idx: number) => (
                              <Cell key={`cell-${idx}`} fill={entry.fill} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "hsl(var(--card))",
                              border: "1px solid hsl(var(--border))",
                              borderRadius: "6px",
                              color: "hsl(var(--foreground))",
                            }}
                            itemStyle={{
                              color: "hsl(var(--foreground))",
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {kpi.chartData.map((item: any, idx: number) => (
                        <div key={idx} className="text-center">
                          <div className="flex items-center justify-center gap-1 mb-0.5">
                            <div className="h-2 w-2 rounded-full" style={{ backgroundColor: item.fill }} />
                            <span className="text-sm font-bold text-foreground">{item.value}</span>
                          </div>
                          <p className="text-[9px] text-muted-foreground leading-tight">{item.name}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {!kpi.target && !kpi.chartType && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] text-muted-foreground">7-day trend</p>
                    <div className="h-32 bg-secondary/30 rounded-lg p-2 relative group/chart">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={trendChartData}
                          onClick={(data: any) => {
                            if (data && data.activePayload && data.activePayload[0]) {
                              handleBarTap(data.activePayload[0].payload.day, kpi.title)
                            }
                          }}
                        >
                          <XAxis
                            dataKey="day"
                            tick={{ fill: "currentColor", fontSize: 9 }}
                            tickLine={{ stroke: "currentColor" }}
                            axisLine={{ stroke: "currentColor" }}
                            className="text-foreground"
                          />
                          <Tooltip content={<CustomTooltip unit={kpi.unit} />} />
                          <Bar 
                            dataKey="value" 
                            fill="#f97316" 
                            radius={[3, 3, 0, 0]}
                          >
                            {trendChartData.map((entry, idx) => (
                              <Cell 
                                key={`cell-${idx}`}
                                fillOpacity={tappedBar === entry.day ? 0.7 : 1}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-border/50">
                  <p className="text-[9px] text-muted-foreground text-center opacity-60">
                    Double tap for details
                  </p>
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {selectedKPI && (
        <div
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => {
            setSelectedKPI(null)
            setSelectedDay(null) // Reset selected day when closing modal
          }}
        >
          <div
            className="bg-card border border-border rounded-xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto p-6 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => {
                setSelectedKPI(null)
                setSelectedDay(null) // Reset selected day when closing modal
              }}
              className="absolute top-4 right-4 h-8 w-8 rounded-lg bg-secondary active:bg-secondary/60 active:scale-95 flex items-center justify-center transition-all"
            >
              <X className="h-4 w-4 text-foreground" />
            </button>
            {renderDetailedView()}
          </div>
        </div>
      )}
    </div>
  )
}
