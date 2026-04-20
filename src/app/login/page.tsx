
'use client';

import React, { useState } from 'react';
import { useAuth, useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, ShieldCheck, Lock, UserCircle, ArrowRight } from "lucide-react";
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

      // Redireciona para a Dashboard inicial após o login
      setTimeout(() => {
        router.push('/');
      }, 500);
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
      <Card className="w-full max-w-md border-2 shadow-2xl">
        <CardHeader className="space-y-1 text-center border-b bg-slate-50/50 rounded-t-lg pb-8">
          <div className="flex justify-center mb-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-header-dark text-white shadow-lg rotate-3">
              <ShieldCheck className="h-10 w-10 -rotate-3" />
            </div>
          </div>
          <CardTitle className="text-3xl font-black uppercase tracking-tighter text-header-dark">Portal de Acesso</CardTitle>
          <CardDescription className="font-bold text-slate-500 uppercase text-[10px] tracking-[0.2em]">
            Identificação de Segurança
          </CardDescription>
        </CardHeader>
        <CardContent className="py-8">
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-500">
                <UserCircle className="h-3 w-3" /> Selecione seu Nome
              </Label>
              <Select 
                value={selectedSupervisorId} 
                onValueChange={setSelectedSupervisorId}
                disabled={loadingSupervisors || loading}
              >
                <SelectTrigger className="h-14 border-2 font-bold focus:ring-header-dark">
                  <SelectValue placeholder={loadingSupervisors ? "Carregando..." : "Escolher supervisor..."} />
                </SelectTrigger>
                <SelectContent>
                  {supervisors?.map((sup) => (
                    <SelectItem key={sup.id} value={sup.id} className="font-bold uppercase text-xs">
                      {sup.nome}
                    </SelectItem>
                  ))}
                  {supervisors?.length === 0 && !loadingSupervisors && (
                    <div className="p-4 text-[10px] italic text-center text-muted-foreground uppercase font-black">
                      Nenhum supervisor cadastrado no sistema.
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-500">
                <Lock className="h-3 w-3" /> Senha Operacional
              </Label>
              <Input 
                type="password" 
                placeholder="••••••••" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-14 border-2 font-bold focus:ring-header-dark"
                disabled={loading}
              />
            </div>

            <Button 
              type="submit"
              className="w-full bg-header-dark hover:bg-slate-800 h-16 text-sm font-black uppercase tracking-widest mt-4 shadow-lg group"
              disabled={loading || loadingSupervisors}
            >
              {loading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                <div className="flex items-center gap-2">
                  Entrar no Sistema
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </div>
              )}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="bg-slate-50 border-t justify-center py-6 rounded-b-lg">
          <div className="text-center space-y-1">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
              Senha Padrão: <span className="text-header-dark underline">admin</span>
            </p>
            <p className="text-[8px] font-bold text-slate-300 uppercase">
              Vigilância Patrimonial • Gestão v2.0
            </p>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
