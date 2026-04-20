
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

function LoadingScreen() {
  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-white">
      <div className="relative">
        <Loader2 className="h-12 w-12 animate-spin text-header-dark" />
        <Lock className="h-4 w-4 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-header-dark" />
      </div>
      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-header-dark animate-pulse">
        Sincronizando Portal
      </p>
    </div>
  );
}

function AuthBarrier({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { 
    setMounted(true); 
  }, []);

  const isLoginPage = pathname === '/login';

  useEffect(() => {
    if (mounted && !isUserLoading && !user) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth, mounted]);

  const supervisorRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'roles_supervisor', user.uid);
  }, [db, user]);
  
  const { data: supervisorRole, isLoading: loadingRole } = useDoc(supervisorRef);

  useEffect(() => {
    if (mounted && !isUserLoading && !loadingRole && user && !supervisorRole && !isLoginPage) {
      router.push('/login');
    }
  }, [user, isUserLoading, loadingRole, supervisorRole, isLoginPage, router, mounted]);

  if (!mounted) return null;

  // Libera a página de login imediatamente para evitar travamentos
  if (isLoginPage) return <>{children}</>;

  // Carregamento inicial do Firebase Auth
  if (isUserLoading) return <LoadingScreen />;

  // Aguarda o login anônimo ou real
  if (!user) return <LoadingScreen />;

  // Se for rota protegida, aguarda a verificação da role
  if (!supervisorRole) {
    if (loadingRole) return <LoadingScreen />;
    // Se não tiver role e não for login, o useEffect acima fará o redirect
    // Enquanto isso, mostramos o loading para não vazar conteúdo protegido
    return <LoadingScreen />;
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
