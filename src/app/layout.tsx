'use client';

import './globals.css';
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { SidebarNav } from "@/components/sidebar-nav";
import { Toaster } from "@/components/ui/toaster";
import { FirebaseClientProvider } from "@/firebase/client-provider";
import { useUser, useAuth, useFirestore, initiateAnonymousSignIn, setDocumentNonBlocking } from "@/firebase";
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { Loader2 } from "lucide-react";

function AuthBarrier({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const [isAuthorizing, setIsAuthorizing] = useState(true);

  useEffect(() => {
    if (!isUserLoading && !user) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth]);

  useEffect(() => {
    async function ensureSupervisorRole() {
      if (user) {
        const roleRef = doc(db, "roles_supervisor", user.uid);
        const roleSnap = await getDoc(roleRef);
        
        if (!roleSnap.exists()) {
          // Registra o usuário atual como supervisor para o protótipo
          setDocumentNonBlocking(roleRef, {
            id: user.uid,
            email: user.email || "anonimo@sistema.com",
            role: "supervisor"
          }, { merge: true });
        }
        setIsAuthorizing(false);
      }
    }
    
    if (user) {
      ensureSupervisorRole();
    } else if (!isUserLoading) {
      // Se não há usuário e parou de carregar, o efeito de login anônimo vai disparar
      setIsAuthorizing(true);
    }
  }, [user, db, isUserLoading]);

  if (isUserLoading || (user && isAuthorizing)) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground">Autenticando supervisor...</p>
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
                <header className="flex h-14 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                  <SidebarTrigger />
                  <div className="flex-1 font-semibold text-lg">Gerenciador de Escalas</div>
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