
'use client';

import './globals.css';
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { SidebarNav } from "@/components/sidebar-nav";
import { Toaster } from "@/components/ui/toaster";
import { FirebaseClientProvider } from "@/firebase/client-provider";
import { useUser, useAuth, initiateAnonymousSignIn, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
import { useEffect, useState } from "react";
import { doc } from "firebase/firestore";
import { Loader2, Lock } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

function AuthBarrier({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const supervisorRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'roles_supervisor', user.uid);
  }, [db, user]);
  
  const { data: supervisorRole, isLoading: loadingRole } = useDoc(supervisorRef);

  const isLoginPage = pathname === '/login';
  // Agora protegemos todas as páginas exceto a de login
  const isProtectedPath = !isLoginPage;

  useEffect(() => {
    if (mounted && !isUserLoading && !user && !isLoginPage) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth, isLoginPage, mounted]);

  useEffect(() => {
    // Redireciona para login se o usuário tentar acessar área restrita sem papel de supervisor
    if (mounted && !isUserLoading && !loadingRole && user && isProtectedPath && !supervisorRole) {
      router.push('/login');
    }
  }, [user, isUserLoading, loadingRole, supervisorRole, isProtectedPath, router, mounted]);

  if (!mounted) return <div className="min-h-screen bg-white" />;

  // Se estiver carregando auth ou papel em uma rota protegida, mostra loader centralizado
  if (isProtectedPath && (isUserLoading || loadingRole)) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-white">
        <div className="relative">
          <Loader2 className="h-12 w-12 animate-spin text-header-dark" />
          <Lock className="h-4 w-4 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-header-dark" />
        </div>
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-header-dark animate-pulse">
          Validando Acesso
        </p>
      </div>
    );
  }

  return <>{children}</>;
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased bg-white text-slate-900">
        <FirebaseClientProvider>
          <AuthBarrier>
            <SidebarProvider>
              <SidebarNav />
              <SidebarInset>
                <header className="flex h-14 items-center gap-4 border-b bg-white px-4 print:hidden sticky top-0 z-50">
                  <SidebarTrigger />
                  <div className="flex-1 font-black text-lg text-header-dark uppercase tracking-tighter">
                    Gestão Operacional
                  </div>
                </header>
                <main className="p-4 md:p-6 lg:p-8 flex-1">
                  {children}
                </main>
              </SidebarInset>
              <Toaster />
            </SidebarProvider>
          </AuthBarrier>
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
