import { ManualMetricsForm } from "@/components/manual-metrics-form"
import { DashboardLayout } from "@/components/dashboard-layout"

export default function MetricsPage() {
  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 max-w-4xl">
        <ManualMetricsForm />
      </div>
    </DashboardLayout>
  )
}

