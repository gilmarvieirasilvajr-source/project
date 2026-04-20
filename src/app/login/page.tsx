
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
import { logAction } from '@/firebase/logging';
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function LoginPage() {
  const { user } = useUser();
  const db = useFirestore();
  const router = useRouter();
  
  const [loading, setLoading] = useState(false);
  const [supervisorName, setSupervisorName] = useState('');
  const [password, setPassword] = useState('');

  const logo = PlaceHolderImages.find(img => img.id === 'app-logo');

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

    const nameUpper = supervisorName.trim().toUpperCase();
    const pwd = password.trim();

    if (!nameUpper) {
      toast({ variant: "destructive", title: "Erro", description: "Por favor, informe seu nome." });
      return;
    }

    setLoading(true);
    
    try {
      // 1. Verificação do Usuário Padrão (Override)
      if (nameUpper === 'ADMIN' && pwd === 'admin') {
        const supervisorRef = doc(db, 'roles_supervisor', user.uid);
        const adminRef = doc(db, 'roles_admin', user.uid);
        
        // Grava as roles primeiro para garantir a permissão
        await setDoc(supervisorRef, { 
          id: user.uid, 
          role: 'ADMINISTRACAO',
          name: 'ADMINISTRADOR PADRÃO',
          funcionarioId: 'ROOT_ADMIN',
          lastLogin: new Date().toISOString()
        }, { merge: true });

        await setDoc(adminRef, { id: user.uid }, { merge: true });

        logAction(db, 'ADMINISTRADOR PADRÃO', 'LOGIN', 'Acesso super-usuário realizado.');
        
        toast({ title: "Acesso Autorizado", description: "Bem-vindo, Administrador!" });
        router.push('/');
        return;
      }

      // 2. Busca todos os funcionários para validar o acesso normal
      const employeesSnap = await getDocs(collection(db, 'funcionarios'));
      const employees = employeesSnap.docs.map(d => d.data());
      
      const foundEmployee = employees.find(emp => 
        emp.nome.trim().toUpperCase() === nameUpper
      );

      if (employees.length > 0) {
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

        const expectedPassword = foundEmployee.senha || 'admin';
        if (pwd !== expectedPassword) {
          toast({ variant: "destructive", title: "Senha Incorreta", description: "A senha operacional informada está incorreta." });
          setLoading(false);
          return;
        }
      } else {
        toast({ 
          variant: "destructive", 
          title: "Banco Vazio", 
          description: "Utilize o usuário padrão 'admin' e senha 'admin' para o primeiro acesso." 
        });
        setLoading(false);
        return;
      }

      // 3. Cria a role de sessão para o funcionário encontrado
      const supervisorRef = doc(db, 'roles_supervisor', user.uid);
      await setDoc(supervisorRef, { 
        id: user.uid, 
        role: foundEmployee?.cargo,
        name: foundEmployee?.nome,
        funcionarioId: foundEmployee?.id,
        lastLogin: new Date().toISOString()
      }, { merge: true });

      logAction(db, foundEmployee?.nome, 'LOGIN', `Acesso realizado como ${foundEmployee?.cargo}.`);

      toast({
        title: "Acesso Autorizado",
        description: `Bem-vindo, ${foundEmployee?.nome}!`,
      });

      router.push('/');
    } catch (error: any) {
      console.error("Login Error:", error);
      toast({
        variant: "destructive",
        title: "Erro de Permissão",
        description: error.message || "Não foi possível validar seu acesso. Verifique sua conexão.",
      });
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 bg-white">
      <Card className="w-full max-w-md border-2 shadow-2xl">
        <CardHeader className="space-y-1 text-center border-b bg-slate-50/50 rounded-t-lg pb-8">
          <div className="flex justify-center mb-4">
            <div className="relative h-24 w-32">
              {logo ? (
                <Image 
                  src={logo.imageUrl} 
                  alt={logo.description} 
                  fill 
                  className="object-contain"
                  data-ai-hint={logo.imageHint}
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-header-dark text-white shadow-lg rotate-3">
                  <ShieldCheck className="h-10 w-10 -rotate-3" />
                </div>
              )}
            </div>
          </div>
          <CardTitle className="text-3xl font-black uppercase tracking-tighter text-header-dark">Portal de Acesso</CardTitle>
          <CardDescription className="font-bold text-slate-500 uppercase text-[10px] tracking-[0.2em]">
            Identificação de Gestão
          </CardDescription>
        </CardHeader>
        <CardContent className="py-8 space-y-6">
          <Alert variant="default" className="bg-blue-50 border-blue-200">
            <AlertCircle className="h-4 w-4 text-blue-600" />
            <AlertTitle className="text-[10px] font-black uppercase text-blue-700">Aviso de Segurança</AlertTitle>
            <AlertDescription className="text-[9px] font-bold text-blue-600 uppercase leading-tight">
              Apenas Supervisores, Administrativos e Diretores autorizados.
            </AlertDescription>
          </Alert>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-500">
                <UserCircle className="h-3 w-3" /> Identificação
              </Label>
              <Input 
                placeholder="DIGITE SEU NOME OU 'ADMIN'" 
                value={supervisorName}
                onChange={(e) => setSupervisorName(e.target.value)}
                className="h-14 border-2 font-bold focus:ring-header-dark uppercase"
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-500">
                <Lock className="h-3 w-3" /> Senha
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
                  Acessar Portal
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </div>
              )}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="bg-slate-50 border-t justify-center py-6 rounded-b-lg">
          <div className="text-center space-y-1">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
              Acesso Padrão: admin / admin
            </p>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
