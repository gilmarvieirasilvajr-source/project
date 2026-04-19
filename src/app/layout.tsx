
'use client';

import './globals.css';
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { SidebarNav } from "@/components/sidebar-nav";
import { Toaster } from "@/components/ui/toaster";
import { FirebaseClientProvider } from "@/firebase/client-provider";
import { useUser, useAuth, initiateAnonymousSignIn, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
import { useEffect } from "react";
import { doc } from "firebase/firestore";
import { Loader2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

function AuthBarrier({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const pathname = usePathname();
  const router = useRouter();

  // Verifica se o UID do usuário logado está na coleção de supervisores
  const supervisorRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'roles_supervisor', user.uid);
  }, [db, user]);
  
  const { data: supervisorRole, isLoading: loadingRole } = useDoc(supervisorRef);

  const isProtectedPath = pathname === '/daily';
  const isLoginPage = pathname === '/login';

  useEffect(() => {
    // Se não estiver logado em nada, entra anonimamente (padrão do app)
    if (!isUserLoading && !user && !isLoginPage) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth, isLoginPage]);

  useEffect(() => {
    // Se estiver em rota protegida, logado anonimamente, mas SEM a role de supervisor -> vai para login
    if (!isUserLoading && !loadingRole && user && isProtectedPath && !supervisorRole) {
      router.push('/login');
    }
  }, [user, isUserLoading, loadingRole, supervisorRole, isProtectedPath, router]);

  // Mostra o loader apenas se estiver tentando acessar uma rota protegida e ainda estiver carregando
  // Isso evita que o app "trave" na tela de loading ao abrir a home em navegadores externos
  if (isProtectedPath && (isUserLoading || loadingRole)) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground">Validando acesso...</p>
      </div>
    );
  }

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
      <body className="font-body antialiased bg-background">
        <FirebaseClientProvider>
          <AuthBarrier>
            <SidebarProvider>
              <SidebarNav />
              <SidebarInset>
                <header className="flex h-14 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 print:hidden">
                  <SidebarTrigger />
                  <div className="flex-1 font-semibold text-lg text-header-dark">Gestão Operacional</div>
                </header>
                <main className="p-4 md:p-6 lg:p-8 flex-1">
                  {children}
                </main>
              </SidebarInset>
            </SidebarProvider>
          </AuthBarrier>
          <Toaster />
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
