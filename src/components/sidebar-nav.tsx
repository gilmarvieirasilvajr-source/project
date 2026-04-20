
"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useUser, useFirestore, useDoc, useMemoFirebase } from "@/firebase"
import { doc, deleteDoc } from "firebase/firestore"
import { 
  CalendarDays,
  Users,
  BarChart3,
  Folder,
  LayoutGrid,
  ClipboardList,
  MapPin,
  LogOut,
  LogIn,
  ShieldCheck,
  Wallet,
  History
} from "lucide-react"
import Image from "next/image"
import { PlaceHolderImages } from "@/lib/placeholder-images"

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
import { toast } from "@/hooks/use-toast"
import { logAction } from "@/firebase/logging"

const menuItems = [
  { icon: ClipboardList, label: "Lançamento Diário", href: "/daily" },
  { icon: CalendarDays, label: "Escala", href: "/monthly" },
  { icon: MapPin, label: "Postos", href: "/posts" },
  { icon: Users, label: "Funcionários", href: "/employees" },
  { icon: Wallet, label: "Centro de Custos", href: "/costs" },
  { icon: BarChart3, label: "Relatórios", href: "/reports" },
  { icon: Folder, label: "Arquivos", href: "/files" },
]

export function SidebarNav() {
  const pathname = usePathname()
  const { user } = useUser()
  const db = useFirestore()
  const router = useRouter()

  const logo = PlaceHolderImages.find(img => img.id === 'app-logo');

  // Verifica se é supervisor
  const supervisorRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'roles_supervisor', user.uid);
  }, [db, user]);
  
  const { data: supervisorRole } = useDoc(supervisorRef);
  const isSuperAdmin = supervisorRole?.funcionarioId === 'ROOT_ADMIN';

  const handleLogout = async () => {
    if (!db || !user) return;
    
    logAction(db, supervisorRole?.name || 'Sessão', 'LOGOUT', 'Usuário encerrou a sessão.');

    // Remove a role de supervisor do Firestore para "deslogar"
    const docRef = doc(db, 'roles_supervisor', user.uid);
    const adminRef = doc(db, 'roles_admin', user.uid);
    
    await deleteDoc(docRef);
    if (isSuperAdmin) await deleteDoc(adminRef);
    
    toast({
      title: "Sessão Encerrada",
      description: "Você saiu da área de supervisão.",
    });
    
    router.push('/');
  }

  return (
    <Sidebar className="bg-white border-r">
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="relative h-10 w-10 overflow-hidden rounded-lg bg-slate-50 flex items-center justify-center">
            {logo ? (
              <Image 
                src={logo.imageUrl} 
                alt="Logo" 
                fill 
                className="object-contain p-1"
                data-ai-hint={logo.imageHint}
              />
            ) : (
              <ShieldCheck className="h-6 w-6 text-header-dark" />
            )}
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-black leading-none tracking-tight text-[#111827] uppercase">Proteger</span>
            <span className="text-[9px] text-muted-foreground font-black uppercase tracking-widest">Operacional</span>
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
          
          {isSuperAdmin && (
            <SidebarMenuItem>
              <SidebarMenuButton 
                asChild 
                isActive={pathname === '/logs'}
                className="py-6 px-4 rounded-lg hover:bg-slate-100 data-[active=true]:bg-amber-600 data-[active=true]:text-white transition-all duration-200"
              >
                <Link href="/logs" className="flex items-center gap-3">
                  <History className="h-5 w-5" />
                  <span className="font-semibold text-sm">Auditoria (Admin)</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-4 border-t">
        {supervisorRole ? (
          <div className="space-y-2">
            <div className="px-2 py-2 bg-green-50 rounded-md border border-green-100 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-green-600" />
              <div className="flex flex-col">
                <p className="text-[10px] font-bold text-green-700 uppercase leading-none">Supervisor</p>
                <p className="text-[9px] text-green-600 font-medium">Acesso Liberado</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              onClick={handleLogout}
              className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50 p-2 h-9"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Encerrar Sessão
            </Button>
          </div>
        ) : (
          <SidebarMenuButton asChild className="hover:bg-slate-100 rounded-lg p-2 h-10 border border-dashed">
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
