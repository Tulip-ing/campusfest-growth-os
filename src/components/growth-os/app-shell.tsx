import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  Calculator,
  CheckSquare,
  Compass,
  FlaskConical,
  LayoutDashboard,
  Megaphone,
  Sparkles,
} from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { useGrowthOs } from "@/lib/growth-os/store";
import type { WorkspaceMode } from "@/lib/growth-os/types";

const NAV_ITEMS = [
  { title: "Executive Overview", url: "/", icon: LayoutDashboard },
  { title: "Funnel & Audience", url: "/analytics", icon: BarChart3 },
  { title: "Campaigns", url: "/campaigns", icon: Megaphone },
  { title: "Experiment Center", url: "/experiments", icon: FlaskConical },
  { title: "Budget & Scenarios", url: "/budget", icon: Calculator },
  { title: "Task Manager", url: "/tasks", icon: CheckSquare },
  { title: "AI Growth Copilot", url: "/copilot", icon: Sparkles },
] as const;

function GrowthSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const currentPath = useRouterState({
    select: (router) => router.location.pathname,
  });

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border px-3 py-4">
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <Compass className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold tracking-tight text-sidebar-foreground">
                CampusFest Growth OS
              </div>
              <div className="truncate text-[11px] text-sidebar-foreground/65">
                RISA Labs · Growth APM
              </div>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2 py-3">
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] uppercase tracking-wider text-sidebar-foreground/55">
            Workspace
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => {
                const active = currentPath === item.url;
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                      <Link to={item.url} className="flex items-center gap-2.5">
                        <item.icon className="h-4 w-4 shrink-0" />
                        {!collapsed && <span className="truncate">{item.title}</span>}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {!collapsed && (
        <SidebarFooter className="border-t border-sidebar-border p-3">
          <div className="rounded-md bg-sidebar-accent/70 p-2.5 text-[11px] leading-relaxed text-sidebar-foreground/80">
            <div className="font-medium text-sidebar-foreground">Shell Milestone</div>
            <div>Local planning state only. Database & XLSX import pending.</div>
          </div>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { mode, setMode } = useGrowthOs();
  const currentPath = useRouterState({
    select: (router) => router.location.pathname,
  });
  const currentNav = NAV_ITEMS.find((n) => n.url === currentPath) ?? NAV_ITEMS[0];

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background text-foreground">
        <GrowthSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b bg-card/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/85 md:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <SidebarTrigger className="shrink-0" />
              <div className="h-4 w-px bg-border" />
              <span className="truncate text-sm font-semibold text-foreground">
                {currentNav.title}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <Badge
                variant="outline"
                className={
                  mode === "planning_delhi"
                    ? "hidden border-gold/40 bg-gold-muted text-foreground sm:inline-flex"
                    : "hidden border-border bg-muted text-muted-foreground sm:inline-flex"
                }
              >
                {mode === "planning_delhi"
                  ? "Planning Assumptions"
                  : "No Historical Data Imported"}
              </Badge>

              <Select value={mode} onValueChange={(v) => setMode(v as WorkspaceMode)}>
                <SelectTrigger
                  aria-label="Global workspace mode"
                  className="h-9 w-[210px] text-xs font-medium sm:w-[250px]"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="planning_delhi">
                    New Delhi Festival Planning
                  </SelectItem>
                  <SelectItem value="historical_2025">
                    Historical CampusFest 2025
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 md:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}