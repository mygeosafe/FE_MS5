"use client"

import type React from "react"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, BarChart3, ListTodo, Shield, Sun, Moon, Sparkles, Settings } from "lucide-react"
import { cn } from "@/lib/utils"
import { ThemeProvider } from "@/components/theme-provider"
import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"

const navigation = [
  { name: "Home", href: "/", icon: Home },
  { name: "KPI", href: "/kpi", icon: BarChart3 },
  { name: "Actions", href: "/actions", icon: ListTodo },
  { name: "Health & Safety", href: "/health-safety", icon: Shield },
  { name: "Insights", href: "/insights", icon: Sparkles },
]

function DashboardContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      <header className="border-b border-border bg-card/50 backdrop-blur-xl z-50 shadow-sm flex-shrink-0">
        <div className="mx-auto max-w-[1600px] px-8 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-5">
              <div className="h-12 w-1.5 bg-gradient-to-b from-primary via-primary to-primary/50 rounded-full" />
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-foreground">MS5.0</h1>
                <p className="text-xs text-muted-foreground mt-1 font-medium">Warburtons Production Dashboard</p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-status-running/10 border border-status-running/20 ring-1 ring-status-running/10">
                <div className="h-2 w-2 rounded-full bg-status-running animate-pulse shadow-lg shadow-status-running/50" />
                <span className="text-xs font-semibold text-status-running">System Online</span>
              </div>
              <div className="flex items-center gap-2">
                <Link href="/settings">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 rounded-full hover:bg-secondary"
                    aria-label="Settings"
                  >
                    <Settings className="h-5 w-5" />
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleTheme}
                  className="h-10 w-10 rounded-full hover:bg-secondary"
                  aria-label="Toggle theme"
                >
                  {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <nav className="border-b border-border bg-card/30 backdrop-blur-xl z-40 flex-shrink-0">
        <div className="mx-auto max-w-[1600px] px-8">
          <div className="flex gap-1">
            {navigation.map((item) => {
              const isActive = pathname === item.href
              const Icon = item.icon
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 px-6 py-2 text-sm font-semibold transition-all relative rounded-t-xl",
                    isActive
                      ? "text-foreground bg-background shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-background/50",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.name}
                  {isActive && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent shadow-[0_0_12px_rgba(var(--primary-rgb),0.6)]" />
                  )}
                </Link>
              )
            })}
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-[1600px] px-8 py-4 flex-1 w-full overflow-hidden">{children}</main>
    </div>
  )
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <DashboardContent>{children}</DashboardContent>
    </ThemeProvider>
  )
}
