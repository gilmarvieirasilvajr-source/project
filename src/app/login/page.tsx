
'use client';

import React, { useState } from 'react';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ShieldCheck, Lock, UserCircle, ArrowRight, AlertCircle } from "lucide-react";
import { useRouter } from 'next/navigation';
import { doc, setDoc, getDocs, collection } from 'firebase/firestore';
import { toast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function LoginPage() {
  const { user } = useUser();
  const db = useFirestore();
  const router = useRouter();
  
  const [loading, setLoading] = useState(false);
  const [supervisorName, setSupervisorName] = useState('');
  const [password, setPassword] = useState('');

  const AUTHORIZED_ROLES = ['SUPERVISOR', 'ADMINISTRACAO', 'DIRETOR'];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || !db) {
      toast({ 
        variant: "destructive", 
        title: "Aguarde", 
        description: "O sistema de segurança está sendo inicializado. Tente novamente em instantes." 
      });
      return;
    }

    if (!supervisorName.trim()) {
      toast({ variant: "destructive", title: "Erro", description: "Por favor, informe seu nome." });
      return;
    }

    setLoading(true);
    
    try {
      // 1. Busca todos os funcionários para validar o nome e o cargo
      const employeesSnap = await getDocs(collection(db, 'funcionarios'));
      const employees = employeesSnap.docs.map(d => d.data());
      
      const foundEmployee = employees.find(emp => 
        emp.nome.trim().toUpperCase() === supervisorName.trim().toUpperCase()
      );

      // Se não houver funcionários no banco, permitimos o primeiro acesso para bootstrap com a senha 'admin'
      const isEmptyDB = employees.length === 0;

      if (!isEmptyDB) {
        if (!foundEmployee) {
          toast({ 
            variant: "destructive", 
            title: "Acesso Negado", 
            description: "Nome não encontrado no cadastro de funcionários." 
          });
          setLoading(false);
          return;
        }

        if (!AUTHORIZED_ROLES.includes(foundEmployee.cargo)) {
          toast({ 
            variant: "destructive", 
            title: "Acesso Restrito", 
            description: `O cargo de ${foundEmployee.cargo} não possui permissão de acesso à plataforma.` 
          });
          setLoading(false);
          return;
        }

        // Validação da senha individual (fallback para 'admin' se não houver senha definida)
        const expectedPassword = foundEmployee.senha || 'admin';
        if (password !== expectedPassword) {
          toast({ variant: "destructive", title: "Senha Incorreta", description: "A senha operacional informada está incorreta." });
          setLoading(false);
          return;
        }
      } else {
        // Se o banco estiver vazio, permitimos entrar com qualquer nome e senha 'admin' para configurar
        if (password !== 'admin') {
          toast({ variant: "destructive", title: "Senha Incorreta", description: "Para o primeiro acesso, utilize a senha 'admin'." });
          setLoading(false);
          return;
        }
      }

      // 2. Se validado ou se for o primeiro acesso, cria a role de sessão
      const supervisorRef = doc(db, 'roles_supervisor', user.uid);
      await setDoc(supervisorRef, { 
        id: user.uid, 
        role: foundEmployee?.cargo || 'ADMINISTRACAO',
        name: foundEmployee?.nome || supervisorName.trim().toUpperCase(),
        funcionarioId: foundEmployee?.id || 'ROOT',
        lastLogin: new Date().toISOString()
      }, { merge: true });

      toast({
        title: "Acesso Autorizado",
        description: `Bem-vindo, ${foundEmployee?.nome || supervisorName}!`,
      });

      setTimeout(() => {
        router.push('/');
      }, 500);
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Erro de Conexão",
        description: "Não foi possível validar seu acesso. Verifique sua conexão.",
      });
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 bg-white">
      <Card className="w-full max-w-md border-2 shadow-2xl">
        <CardHeader className="space-y-1 text-center border-b bg-slate-50/50 rounded-t-lg pb-8">
          <div className="flex justify-center mb-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-header-dark text-white shadow-lg rotate-3">
              <ShieldCheck className="h-10 w-10 -rotate-3" />
            </div>
          </div>
          <CardTitle className="text-3xl font-black uppercase tracking-tighter text-header-dark">Portal de Acesso</CardTitle>
          <CardDescription className="font-bold text-slate-500 uppercase text-[10px] tracking-[0.2em]">
            Restrito: Supervisão, Adm e Direção
          </CardDescription>
        </CardHeader>
        <CardContent className="py-8 space-y-6">
          <Alert variant="default" className="bg-blue-50 border-blue-200">
            <AlertCircle className="h-4 w-4 text-blue-600" />
            <AlertTitle className="text-[10px] font-black uppercase text-blue-700">Aviso de Segurança</AlertTitle>
            <AlertDescription className="text-[9px] font-bold text-blue-600 uppercase leading-tight">
              Apenas usuários com cargos de gestão cadastrados podem acessar.
            </AlertDescription>
          </Alert>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-500">
                <UserCircle className="h-3 w-3" /> Nome Completo
              </Label>
              <Input 
                placeholder="DIGITE SEU NOME CONFORME O CADASTRO" 
                value={supervisorName}
                onChange={(e) => setSupervisorName(e.target.value)}
                className="h-14 border-2 font-bold focus:ring-header-dark uppercase"
                disabled={loading}
              />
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
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                <div className="flex items-center gap-2">
                  Validar Acesso
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </div>
              )}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="bg-slate-50 border-t justify-center py-6 rounded-b-lg">
          <div className="text-center space-y-1">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
              Identifique-se para liberar as funcionalidades
            </p>
            <p className="text-[8px] font-bold text-slate-300 uppercase">
              Vigilância Patrimonial • Gestão v2.2
            </p>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
