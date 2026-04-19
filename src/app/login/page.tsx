
'use client';

import React, { useState } from 'react';
import { useAuth, useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, ShieldCheck, Lock, UserCircle } from "lucide-react";
import { useRouter } from 'next/navigation';
import { doc, setDoc, collection, query, where } from 'firebase/firestore';
import { toast } from '@/hooks/use-toast';

export default function LoginPage() {
  const { user } = useUser();
  const db = useFirestore();
  const router = useRouter();
  
  const [loading, setLoading] = useState(false);
  const [selectedSupervisorId, setSelectedSupervisorId] = useState('');
  const [password, setPassword] = useState('');

  // Busca apenas funcionários com cargo de SUPERVISOR
  const supervisorsQuery = useMemoFirebase(() => {
    if (!db) return null;
    return query(collection(db, 'funcionarios'), where('cargo', '==', 'SUPERVISOR'));
  }, [db]);
  
  const { data: supervisors, isLoading: loadingSupervisors } = useCollection(supervisorsQuery);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || !db) return;
    if (!selectedSupervisorId) {
      toast({ variant: "destructive", title: "Erro", description: "Selecione um supervisor." });
      return;
    }

    if (password !== 'admin') {
      toast({ variant: "destructive", title: "Senha Incorreta", description: "A senha padrão para supervisores é 'admin'." });
      return;
    }
    
    setLoading(true);
    
    try {
      const supervisor = supervisors?.find(s => s.id === selectedSupervisorId);
      
      // Registra o UID atual como supervisor autorizado no Firestore
      const supervisorRef = doc(db, 'roles_supervisor', user.uid);
      await setDoc(supervisorRef, { 
        id: user.uid, 
        funcionarioId: supervisor?.id,
        role: 'supervisor',
        name: supervisor?.nome,
        lastLogin: new Date().toISOString()
      }, { merge: true });

      toast({
        title: "Acesso Autorizado",
        description: `Bem-vindo, ${supervisor?.nome}!`,
      });

      // Pequeno delay para garantir sincronia do Firestore
      setTimeout(() => {
        router.push('/daily');
      }, 800);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro de Acesso",
        description: "Não foi possível validar seu acesso.",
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
          <CardTitle className="text-2xl font-bold uppercase tracking-tighter text-header-dark">Identificação</CardTitle>
          <CardDescription className="font-medium">
            Área restrita para supervisores cadastrados.
          </CardDescription>
        </CardHeader>
        <CardContent className="py-4">
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <UserCircle className="h-4 w-4" /> Supervisor
              </Label>
              <Select 
                value={selectedSupervisorId} 
                onValueChange={setSelectedSupervisorId}
                disabled={loadingSupervisors || loading}
              >
                <SelectTrigger className="h-12 border-2">
                  <SelectValue placeholder={loadingSupervisors ? "Carregando..." : "Selecione seu nome..."} />
                </SelectTrigger>
                <SelectContent>
                  {supervisors?.map((sup) => (
                    <SelectItem key={sup.id} value={sup.id}>
                      {sup.nome.toUpperCase()}
                    </SelectItem>
                  ))}
                  {supervisors?.length === 0 && !loadingSupervisors && (
                    <div className="p-2 text-xs italic text-center text-muted-foreground">
                      Nenhum supervisor cadastrado na aba Equipe.
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Lock className="h-4 w-4" /> Senha de Acesso
              </Label>
              <Input 
                type="password" 
                placeholder="Digite a senha..." 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 border-2"
                disabled={loading}
              />
            </div>

            <Button 
              type="submit"
              className="w-full bg-header-dark hover:bg-slate-800 h-14 text-lg font-bold uppercase mt-4"
              disabled={loading || loadingSupervisors}
            >
              {loading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                "Entrar no Sistema"
              )}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="bg-slate-50 border-t justify-center py-4">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest text-center">
            A senha padrão é 'admin'<br/>
            Gerencie supervisores na aba Funcionários
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
