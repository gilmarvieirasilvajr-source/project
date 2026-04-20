
'use client';

import React from 'react';
import { useCollection, useFirestore, useUser, useDoc, useMemoFirebase } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Loader2, History, ShieldAlert } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function AuditLogsPage() {
  const db = useFirestore();
  const { user } = useUser();

  const supervisorRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'roles_supervisor', user.uid);
  }, [db, user]);
  
  const { data: supervisorRole, isLoading: loadingRole } = useDoc(supervisorRef);

  const isSuperAdmin = supervisorRole?.funcionarioId === 'ROOT_ADMIN';

  const logsQuery = useMemoFirebase(() => {
    // CRITICAL: Only query logs if the user is confirmed as SuperAdmin to avoid permission errors
    if (!db || !isSuperAdmin) return null;
    return collection(db, 'logs');
  }, [db, isSuperAdmin]);
  
  const { data: logs, isLoading: loadingLogs } = useCollection(logsQuery);

  if (loadingRole || (isSuperAdmin && loadingLogs)) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <ShieldAlert className="h-16 w-16 text-red-500" />
        <h1 className="text-2xl font-black uppercase">Acesso Negado</h1>
        <p className="text-muted-foreground">Esta área é restrita apenas para o Administrador Geral da plataforma.</p>
      </div>
    );
  }

  const sortedLogs = logs?.sort((a, b) => b.data.localeCompare(a.data)) || [];

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      <div className="space-y-1">
        <p className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase">Segurança</p>
        <h1 className="text-4xl font-bold text-header-dark flex items-center gap-3">
          <History className="h-9 w-9 text-amber-600" />
          Auditoria de Alterações
        </h1>
        <p className="text-sm text-muted-foreground">Rastreamento completo de todas as ações realizadas na plataforma.</p>
      </div>

      <div className="bg-white border-2 rounded-xl overflow-hidden shadow-sm">
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead className="font-black uppercase text-[10px]">Data / Hora</TableHead>
              <TableHead className="font-black uppercase text-[10px]">Usuário</TableHead>
              <TableHead className="font-black uppercase text-[10px]">Ação</TableHead>
              <TableHead className="font-black uppercase text-[10px]">Detalhes da Operação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedLogs.map((log) => (
              <TableRow key={log.id} className="hover:bg-slate-50 border-b">
                <TableCell className="font-bold text-[10px] text-slate-500 whitespace-nowrap">
                  {format(new Date(log.data), "dd/MM/yyyy HH:mm:ss", { locale: ptBR })}
                </TableCell>
                <TableCell className="font-black uppercase text-[10px] text-header-dark">
                  {log.usuario}
                </TableCell>
                <TableCell className="">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                    log.acao === 'LOGIN' ? 'bg-blue-100 text-blue-700' :
                    log.acao.includes('EXCLUIR') ? 'bg-red-100 text-red-700' :
                    log.acao.includes('ALTERAR') ? 'bg-amber-100 text-amber-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {log.acao}
                  </span>
                </TableCell>
                <TableCell className="text-[10px] font-medium text-slate-600">
                  {log.detalhes}
                </TableCell>
              </TableRow>
            ))}
            {sortedLogs.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="h-32 text-center text-muted-foreground italic uppercase text-[10px] font-bold">
                  Nenhum registro de auditoria encontrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
