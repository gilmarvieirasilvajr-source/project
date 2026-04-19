
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { 
  Users, 
  Calendar, 
  LayoutDashboard, 
  FileBarChart, 
  FolderOpen,
  LogOut,
  Grid,
  ClipboardList
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar"

const menuItems = [
  { icon: LayoutDashboard, label: "Painel Geral", href: "/" },
  { icon: ClipboardList, label: "Lançamento Diário", href: "/daily" },
  { icon: Calendar, label: "Escala Mensal", href: "/monthly" },
  { icon: Users, label: "Funcionários", href: "/employees" },
  { icon: FileBarChart, label: "Relatórios", href: "/reports" },
  { icon: FolderOpen, label: "Arquivos", href: "/archives" },
]

export function SidebarNav() {
  const pathname = usePathname()

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3 px-2 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1e293b] text-white">
            <Grid className="h-6 w-6" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold leading-none tracking-tight">Escalas</span>
            <span className="text-xs text-muted-foreground font-medium">Gestão Mensal</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarSeparator />
      <SidebarContent className="mt-4">
        <SidebarMenu className="px-3 space-y-1">
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton 
                asChild 
                isActive={pathname === item.href}
                tooltip={item.label}
                className={`py-6 px-4 rounded-xl transition-all duration-200 ${
                  pathname === item.href 
                    ? "bg-[#1e293b] text-white hover:bg-[#1e293b] hover:text-white" 
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <Link href={item.href} className="flex items-center gap-3">
                  <item.icon className="h-5 w-5" />
                  <span className="font-semibold">{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-4">
        <SidebarMenu className="px-2">
          <SidebarMenuItem>
            <SidebarMenuButton className="text-muted-foreground hover:text-destructive transition-colors">
              <LogOut className="h-5 w-5" />
              <span className="font-semibold">Sair</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
