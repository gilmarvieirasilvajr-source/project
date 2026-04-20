
'use client';

import React, { useState } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, doc, writeBatch, setDoc, deleteDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { INITIAL_EMPLOYEES_DATA } from '@/lib/mock-data';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2, Loader2, Search, Database, Lock } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { logAction } from '@/firebase/logging';

const AUTHORIZED_ROLES = ['SUPERVISOR', 'ADMINISTRACAO', 'DIRETOR'];

export default function EmployeesPage() {
  const db = useFirestore();
  const { user } = useUser();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [employeeToDelete, setEmployeeToDelete] = useState<string | null>(null);
  const [isLoadingBatch, setIsLoadingBatch] = useState(false);
  
  const [name, setName] = useState('');
  const [role, setRole] = useState('VIGILANTE');
  const [password, setPassword] = useState('');

  const supervisorRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'roles_supervisor', user.uid);
  }, [db, user]);
  const { data: supervisorRole } = useDoc(supervisorRef);

  const funcionariosQuery = useMemoFirebase(() => collection(db, 'funcionarios'), [db]);
  const { data: employees, isLoading } = useCollection(funcionariosQuery);

  const sortedEmployees = employees?.sort((a, b) => a.nome.localeCompare(b.nome)) || [];
  const filteredEmployees = sortedEmployees.filter(emp => 
    emp.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.cargo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !db) return;

    const id = name.toLowerCase().replace(/\s/g, '_') + '_' + Date.now();
    const docRef = doc(db, 'funcionarios', id);
    const data: any = {
      id,
      nome: name,
      cargo: role,
      dataAdmissao: new Date().toISOString().split('T')[0]
    };

    if (AUTHORIZED_ROLES.includes(role)) {
      data.senha = password || 'admin';
    }

    setDoc(docRef, data)
      .then(() => {
        logAction(db, supervisorRole?.name || 'Sistema', 'CADASTRAR FUNCIONARIO', `Cadastrou ${name} (${role})`);
      })
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'create',
          requestResourceData: data
        }));
      });
    
    toast({ title: "Sucesso", description: "Funcionário cadastrado." });
    setIsAddDialogOpen(false);
    resetForm();
  };

  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee || !name.trim() || !db) return;

    const docRef = doc(db, 'funcionarios', selectedEmployee.id);
    const data: any = {
      ...selectedEmployee,
      nome: name,
      cargo: role
    };

    if (AUTHORIZED_ROLES.includes(role)) {
      data.senha = password;
    } else {
      delete data.senha;
    }

    setDoc(docRef, data, { merge: true })
      .then(() => {
        logAction(db, supervisorRole?.name || 'Sistema', 'ALTERAR FUNCIONARIO', `Alterou dados de ${name}`);
      })
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'update',
          requestResourceData: data
        }));
      });
    
    toast({ title: "Sucesso", description: "Dados atualizados." });
    setIsEditDialogOpen(false);
  };

  const confirmDeleteEmployee = (emp: any) => {
    setEmployeeToDelete(emp.id);
    setSelectedEmployee(emp);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteEmployee = () => {
    if (!db || !employeeToDelete) return;
    
    const docRef = doc(db, 'funcionarios', employeeToDelete);
    
    deleteDoc(docRef)
      .then(() => {
        logAction(db, supervisorRole?.name || 'Sistema', 'EXCLUIR FUNCIONARIO', `Removeu ${selectedEmployee?.nome} do banco de dados.`);
      })
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete'
        }));
      });
    
    toast({ 
      variant: "destructive",
      title: "Funcionário Excluído", 
      description: "O registro foi removido do banco de dados." 
    });
    
    setIsDeleteDialogOpen(false);
    setEmployeeToDelete(null);
  };

  const loadDefaultEmployees = async () => {
    if (!db) return;
    setIsLoadingBatch(true);
    const batch = writeBatch(db);
    try {
      INITIAL_EMPLOYEES_DATA.forEach((empData, index) => {
        const id = `${empData.nome.toLowerCase().replace(/\s/g, '_')}_${index}`;
        batch.set(doc(db, 'funcionarios', id), {
          id,
          nome: empData.nome,
          cargo: empData.cargo || "VIGILANTE",
          dataAdmissao: new Date().toISOString().split('T')[0]
        }, { merge: true });
      });
      await batch.commit();
      logAction(db, supervisorRole?.name || 'Sistema', 'IMPORTAR FUNCIONARIOS', `Carregou lista padrão de vigilantes.`);
      toast({ title: "Importação Concluída", description: "A lista de vigilantes foi carregada com sucesso." });
    } catch (e) {
      toast({ variant: "destructive", title: "Erro na Importação", description: "Não foi possível carregar a lista." });
    } finally {
      setIsLoadingBatch(false);
    }
  };

  const resetForm = () => {
    setName('');
    setRole('VIGILANTE');
    setPassword('');
  };

  const openEditDialog = (emp: any) => {
    setSelectedEmployee(emp);
    setName(emp.nome);
    setRole(emp.cargo);
    setPassword(emp.senha || '');
    setIsEditDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex justify-between items-end">
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase">Cadastro</p>
          <h1 className="text-4xl font-bold text-[#111827]">Funcionários</h1>
          <p className="text-sm text-muted-foreground">Gerencie a base de dados dos colaboradores da unidade.</p>
        </div>

        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={loadDefaultEmployees} 
            disabled={isLoadingBatch}
            className="h-12 px-6"
          >
            {isLoadingBatch ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Database className="h-4 w-4 mr-2" />}
            Carregar Lista (VIGILANTES)
          </Button>

          <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
            setIsAddDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button className="h-12 px-6 bg-[#111827] hover:bg-[#1f2937]">
                <Plus className="h-4 w-4 mr-2" />
                Novo funcionário
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Novo Funcionário</DialogTitle></DialogHeader>
              <form onSubmit={handleAddEmployee} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Nome Completo</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Adriano Bomb" required />
                </div>
                <div className="space-y-2">
                  <Label>Função</Label>
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="VIGILANTE">VIGILANTE</SelectItem>
                      <SelectItem value="SUPERVISOR">SUPERVISOR</SelectItem>
                      <SelectItem value="COORDENADOR">COORDENADOR</SelectItem>
                      <SelectItem value="ADMINISTRACAO">ADMINISTRAÇÃO</SelectItem>
                      <SelectItem value="DIRETOR">DIRETOR</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {AUTHORIZED_ROLES.includes(role) && (
                  <div className="space-y-2 bg-slate-50 p-3 rounded-lg border-2 border-dashed">
                    <Label className="flex items-center gap-2 text-[10px] font-black uppercase text-header-dark">
                      <Lock className="h-3 w-3" /> Senha Operacional
                    </Label>
                    <Input 
                      type="password" 
                      placeholder="Defina a senha para acesso ao portal" 
                      value={password} 
                      onChange={(e) => setPassword(e.target.value)} 
                    />
                    <p className="text-[9px] text-muted-foreground italic">Cargos de gestão requerem senha para login.</p>
                  </div>
                )}

                <DialogFooter><Button type="submit" className="bg-[#111827]">Salvar Registro</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="space-y-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar por nome ou cargo..." 
            className="pl-10 h-10 bg-[#f9fafb] border-slate-200"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
          <Table>
            <TableHeader className="bg-[#f9fafb]">
              <TableRow className="hover:bg-transparent border-b">
                <TableHead className="w-16 text-[#64748b] font-bold text-xs uppercase p-4">#</TableHead>
                <TableHead className="text-[#64748b] font-bold text-xs uppercase p-4">Nome</TableHead>
                <TableHead className="text-[#64748b] font-bold text-xs uppercase p-4">Cargo</TableHead>
                <TableHead className="text-right text-[#64748b] font-bold text-xs uppercase p-4">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEmployees.map((emp, index) => (
                <TableRow key={emp.id} className="group hover:bg-slate-50 border-b last:border-0">
                  <TableCell className="p-4 text-muted-foreground font-medium">{index + 1}</TableCell>
                  <TableCell className="p-4 font-semibold text-[#111827]">{emp.nome}</TableCell>
                  <TableCell className="p-4">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground font-medium uppercase text-[11px] tracking-wider">{emp.cargo}</span>
                      {AUTHORIZED_ROLES.includes(emp.cargo) && <Lock className="h-3 w-3 text-slate-400" />}
                    </div>
                  </TableCell>
                  <TableCell className="p-4 text-right">
                    <div className="flex justify-end gap-2">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => openEditDialog(emp)} 
                        className="h-8 w-8 hover:bg-slate-200"
                        title="Editar"
                      >
                        <Pencil className="h-4 w-4 text-slate-600" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => confirmDeleteEmployee(emp)} 
                        className="h-8 w-8 hover:bg-red-50"
                        title="Excluir"
                      >
                        <Trash2 className="h-4 w-4 text-red-400" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredEmployees.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="h-32 text-center text-muted-foreground italic">
                    Nenhum funcionário encontrado na base.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
        setIsEditDialogOpen(open);
        if (!open) resetForm();
      }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Editar Funcionário</DialogTitle></DialogHeader>
          <form onSubmit={handleUpdateEmployee} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nome Completo</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Função</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="VIGILANTE">VIGILANTE</SelectItem>
                  <SelectItem value="SUPERVISOR">SUPERVISOR</SelectItem>
                  <SelectItem value="COORDENADOR">COORDENADOR</SelectItem>
                  <SelectItem value="ADMINISTRACAO">ADMINISTRAÇÃO</SelectItem>
                  <SelectItem value="DIRETOR">DIRETOR</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {AUTHORIZED_ROLES.includes(role) && (
              <div className="space-y-2 bg-slate-50 p-3 rounded-lg border-2 border-dashed">
                <Label className="flex items-center gap-2 text-[10px] font-black uppercase text-header-dark">
                  <Lock className="h-3 w-3" /> Senha Operacional
                </Label>
                <Input 
                  type="password" 
                  placeholder="Defina a nova senha" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                />
              </div>
            )}

            <DialogFooter><Button type="submit" className="bg-[#111827]">Atualizar Dados</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. Isso excluirá permanentemente o funcionário e removerá seus dados de nossos servidores.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setEmployeeToDelete(null)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteEmployee} className="bg-red-600 hover:bg-red-700">Confirmar Exclusão</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
