
"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useUser, useAuth } from "@/firebase"
import { signOut } from "firebase/auth"
import { 
  CalendarDays,
  Users,
  BarChart3,
  Folder,
  LayoutGrid,
  ClipboardList,
  MapPin,
  LogOut,
  LogIn
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  SidebarFooter,
} from "@/components/ui/sidebar"
import { Button } from "./ui/button"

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
  const { user } = useUser()
  const auth = useAuth()
  const router = useRouter()

  const handleLogout = async () => {
    await signOut(auth)
    router.push('/')
  }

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
      <SidebarFooter className="p-4 border-t">
        {user && !user.isAnonymous ? (
          <div className="space-y-2">
            <div className="px-2 py-1">
              <p className="text-[10px] font-bold text-muted-foreground uppercase">Logado como:</p>
              <p className="text-xs font-bold truncate">{user.email}</p>
            </div>
            <Button 
              variant="ghost" 
              onClick={handleLogout}
              className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50 p-2 h-9"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sair
            </Button>
          </div>
        ) : (
          <SidebarMenuButton asChild className="hover:bg-slate-100 rounded-lg p-2 h-10">
            <Link href="/login" className="flex items-center gap-2">
              <LogIn className="h-4 w-4" />
              <span className="font-semibold text-sm">Acesso Supervisor</span>
            </Link>
          </SidebarMenuButton>
        )}
      </SidebarFooter>
    </Sidebar>
  )
}
