
'use client';

import React, { useState } from 'react';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Loader2, ShieldCheck, UserCog } from "lucide-react";
import { useRouter } from 'next/navigation';
import { doc, setDoc } from 'firebase/firestore';
import { toast } from '@/hooks/use-toast';

export default function LoginPage() {
  const { user } = useUser();
  const db = useFirestore();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleSupervisorAccess = async () => {
    if (!user || !db) return;
    
    setLoading(true);
    
    try {
      // Registra o UID atual como supervisor no Firestore
      const supervisorRef = doc(db, 'roles_supervisor', user.uid);
      await setDoc(supervisorRef, { 
        id: user.uid, 
        role: 'supervisor',
        name: 'Supervisor Ativo',
        lastLogin: new Date().toISOString()
      }, { merge: true });

      toast({
        title: "Acesso Autorizado",
        description: "Você agora possui permissões de supervisor.",
      });

      // Pequeno delay para garantir que o Firestore processou e o AuthBarrier reconheça
      setTimeout(() => {
        router.push('/daily');
      }, 800);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro de Acesso",
        description: "Não foi possível validar seu acesso de supervisor.",
      });
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <Card className="w-full max-w-md border-2 shadow-xl">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-header-dark text-white">
              <ShieldCheck className="h-8 w-8" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold uppercase tracking-tighter text-header-dark">Acesso Restrito</CardTitle>
          <CardDescription className="font-medium">
            Área exclusiva para supervisores de campo.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center py-6">
          <p className="text-sm text-muted-foreground mb-6">
            Clique no botão abaixo para habilitar as funções de lançamento de escala e gerenciamento da unidade.
          </p>
          <Button 
            onClick={handleSupervisorAccess}
            className="w-full bg-header-dark hover:bg-slate-800 h-16 text-lg font-bold uppercase flex items-center justify-center gap-3"
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <>
                <UserCog className="h-6 w-6" />
                Entrar como Supervisor
              </>
            )}
          </Button>
        </CardContent>
        <CardFooter className="bg-slate-50 border-t justify-center py-4">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
            Sistema de Identificação Operacional
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
