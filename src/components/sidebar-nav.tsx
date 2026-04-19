"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { 
  CalendarDays,
  Users,
  BarChart3,
  Folder,
  LayoutGrid,
  ClipboardList,
  MapPin
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar"

const menuItems = [
  { icon: ClipboardList, label: "Lançamento Diário", href: "/daily" },
  { icon: CalendarDays, label: "Escala", href: "/monthly" },
  { icon: MapPin, label: "Postos", href: "/posts" },
  { icon: Users, label: "Funcionários", href: "/employees" },
  { icon: BarChart3, label: "Relatórios", href: "/reports" },
  { icon: Folder, label: "Arquivos", href: "/files" },
]

export function SidebarNav() {
  const pathname = usePathname()

  return (
    <Sidebar className="bg-white border-r">
      <SidebarHeader className="p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#111827] text-white">
            <LayoutGrid className="h-6 w-6" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold leading-none tracking-tight text-[#111827]">Escalas</span>
            <span className="text-[10px] text-muted-foreground font-medium">Gestão Mensal</span>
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
                className="py-6 px-4 rounded-lg hover:bg-slate-100 data-[active=true]:bg-[#111827] data-[active=true]:text-white transition-all duration-200"
              >
                <Link href={item.href} className="flex items-center gap-3">
                  <item.icon className="h-5 w-5" />
                  <span className="font-semibold text-sm">{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
    </Sidebar>
  )
}
