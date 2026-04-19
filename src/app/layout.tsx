
'use client';

import './globals.css';
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { SidebarNav } from "@/components/sidebar-nav";
import { Toaster } from "@/components/ui/toaster";
import { FirebaseClientProvider } from "@/firebase/client-provider";
import { useUser, useAuth, initiateAnonymousSignIn, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
import { useEffect, useState } from "react";
import { doc } from "firebase/firestore";
import { Loader2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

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

  const supervisorRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'roles_supervisor', user.uid);
  }, [db, user]);
  
  const { data: supervisorRole, isLoading: loadingRole } = useDoc(supervisorRef);

  const isProtectedPath = pathname === '/daily';
  const isLoginPage = pathname === '/login';

  useEffect(() => {
    if (mounted && !isUserLoading && !user && !isLoginPage) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth, isLoginPage, mounted]);

  useEffect(() => {
    if (mounted && !isUserLoading && !loadingRole && user && isProtectedPath && !supervisorRole) {
      router.push('/login');
    }
  }, [user, isUserLoading, loadingRole, supervisorRole, isProtectedPath, router, mounted]);

  // Se estiver carregando uma rota protegida após a montagem, exibe o loader
  if (mounted && isProtectedPath && (isUserLoading || loadingRole)) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-white">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Validando acesso...</p>
      </div>
    );
  }

  // Sempre retorna os filhos para manter a consistência estrutural durante a hidratação.
  // Componentes internos (como SidebarNav) gerenciam seus próprios estados de carregamento.
  return <>{children}</>;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased bg-white">
        <FirebaseClientProvider>
          <AuthBarrier>
            <SidebarProvider>
              <SidebarNav />
              <SidebarInset>
                <header className="flex h-14 items-center gap-4 border-b bg-white px-4 print:hidden">
                  <SidebarTrigger />
                  <div className="flex-1 font-semibold text-lg text-header-dark uppercase tracking-tighter">
                    Gestão Operacional
                  </div>
                </header>
                <main className="p-4 md:p-6 lg:p-8 flex-1 bg-white">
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
