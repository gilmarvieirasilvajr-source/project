
'use client';

import React, { useState, useMemo } from 'react';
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
import { Plus, Pencil, Trash2, Loader2, Search, Database, Lock, Briefcase, Tags, DollarSign } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { logAction } from '@/firebase/logging';

const AUTHORIZED_ROLES = ['SUPERVISOR', 'COORDENADOR', 'ADMINISTRACAO', 'DIRETOR'];

export default function EmployeesPage() {
  const db = useFirestore();
  const { user } = useUser();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isContratoDialogOpen, setIsContratoDialogOpen] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(false);
  
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [employeeToDelete, setEmployeeToDelete] = useState<string | null>(null);
  
  // Estados do formulário de funcionário
  const [name, setName] = useState('');
  const [role, setRole] = useState('VIGILANTE');
  const [password, setPassword] = useState('');
  const [contratoId, setContratoId] = useState('NONE');
  const [salary, setSalary] = useState('');

  // Estados do formulário de contrato
  const [newContratoName, setNewContratoName] = useState('');
  const [isSavingContrato, setIsSavingContrato] = useState(false);

  const supervisorRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'roles_supervisor', user.uid);
  }, [db, user]);
  const { data: supervisorRole } = useDoc(supervisorRef);

  const funcionariosQuery = useMemoFirebase(() => collection(db, 'funcionarios'), [db]);
  const { data: employees, isLoading } = useCollection(funcionariosQuery);

  const contratosQuery = useMemoFirebase(() => collection(db, 'contratos'), [db]);
  const { data: contratos, isLoading: isLoadingContratos } = useCollection(contratosQuery);

  const filteredEmployees = useMemo(() => {
    if (!employees) return [];
    return [...employees]
      .sort((a, b) => a.nome.localeCompare(b.nome))
      .filter(emp => 
        emp.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.cargo.toLowerCase().includes(searchTerm.toLowerCase())
      );
  }, [employees, searchTerm]);

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !db) return;

    const id = name.toLowerCase().replace(/\s/g, '_') + '_' + Date.now();
    const docRef = doc(db, 'funcionarios', id);
    const data: any = {
      id,
      nome: name,
      cargo: role,
      contratoId: contratoId === 'NONE' ? null : contratoId,
      dataAdmissao: new Date().toISOString().split('T')[0]
    };

    if (AUTHORIZED_ROLES.includes(role)) {
      data.senha = password || 'admin';
      data.salario = salary ? Number(salary) : 0;
    }

    setDoc(docRef, data)
      .then(() => {
        logAction(db, supervisorRole?.name || 'Sistema', 'CADASTRAR FUNCIONARIO', `Cadastrou ${name} (${role})`);
        toast({ title: "Sucesso", description: "Funcionário cadastrado." });
        setIsAddDialogOpen(false);
        resetForm();
      })
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'create',
          requestResourceData: data
        }));
      });
  };

  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee || !name.trim() || !db) return;

    const docRef = doc(db, 'funcionarios', selectedEmployee.id);
    const data: any = {
      ...selectedEmployee,
      nome: name,
      cargo: role,
      contratoId: contratoId === 'NONE' ? null : contratoId
    };

    if (AUTHORIZED_ROLES.includes(role)) {
      data.senha = password;
      data.salario = salary ? Number(salary) : 0;
    } else {
      delete data.senha;
      delete data.salario;
    }

    setDoc(docRef, data, { merge: true })
      .then(() => {
        logAction(db, supervisorRole?.name || 'Sistema', 'ALTERAR FUNCIONARIO', `Alterou dados de ${name}`);
        toast({ title: "Sucesso", description: "Dados atualizados." });
        setIsEditDialogOpen(false);
      })
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'update',
          requestResourceData: data
        }));
      });
  };

  const handleDeleteEmployee = () => {
    if (!db || !employeeToDelete) return;
    const docRef = doc(db, 'funcionarios', employeeToDelete);
    deleteDoc(docRef)
      .then(() => {
        logAction(db, supervisorRole?.name || 'Sistema', 'EXCLUIR FUNCIONARIO', `Removeu um funcionário do banco de dados.`);
        toast({ variant: "destructive", title: "Funcionário Excluído" });
      })
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: docRef.path, operation: 'delete' }));
      });
    setIsDeleteDialogOpen(false);
    setEmployeeToDelete(null);
  };

  const handleAddContrato = async () => {
    if (!newContratoName.trim() || !db) return;
    setIsSavingContrato(true);
    const id = `CONTRATO_${Date.now()}`;
    const docRef = doc(db, 'contratos', id);
    const data = { id, nome: newContratoName.toUpperCase() };

    setDoc(docRef, data)
      .then(() => {
        logAction(db, supervisorRole?.name || 'Sistema', 'CADASTRAR CONTRATO', `Criou contrato ${newContratoName}`);
        toast({ title: "Divisão Criada" });
        setNewContratoName('');
        setIsContratoDialogOpen(false);
      })
      .finally(() => setIsSavingContrato(false));
  };

  const bootstrapEmployees = async () => {
    if (!db) return;
    setIsBootstrapping(true);
    const batch = writeBatch(db);
    try {
      INITIAL_EMPLOYEES_DATA.forEach(emp => {
        const id = emp.nome.toLowerCase().replace(/\s/g, '_') + '_' + Math.random().toString(36).substr(2, 4);
        const docRef = doc(db, 'funcionarios', id);
        batch.set(docRef, {
          ...emp,
          id,
          dataAdmissao: new Date().toISOString().split('T')[0]
        });
      });
      await batch.commit();
      toast({ title: "Importação Finalizada", description: "Base de dados populada para testes." });
    } catch (e) {
      toast({ variant: "destructive", title: "Erro na Carga" });
    } finally {
      setIsBootstrapping(false);
    }
  };

  const resetForm = () => {
    setName('');
    setRole('VIGILANTE');
    setPassword('');
    setContratoId('NONE');
    setSalary('');
  };

  const openEditDialog = (emp: any) => {
    setSelectedEmployee(emp);
    setName(emp.nome);
    setRole(emp.cargo);
    setPassword(emp.senha || '');
    setContratoId(emp.contratoId || 'NONE');
    setSalary(emp.salario?.toString() || '');
    setIsEditDialogOpen(true);
  };

  if (isLoading || isLoadingContratos) {
    return <div className="flex h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex justify-between items-end">
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase">Gestão de Equipe</p>
          <h1 className="text-4xl font-bold text-[#111827]">Funcionários</h1>
          <p className="text-sm text-muted-foreground">Cadastre colaboradores e organize-os por divisões de contrato.</p>
        </div>

        <div className="flex gap-3">
          <Button 
            variant="ghost" 
            onClick={bootstrapEmployees} 
            disabled={isBootstrapping}
            className="text-[10px] uppercase font-bold border-2 border-dashed"
          >
            {isBootstrapping ? <Loader2 className="animate-spin mr-2" /> : <Database className="h-4 w-4 mr-2" />}
            Carga de Teste
          </Button>

          <Dialog open={isContratoDialogOpen} onOpenChange={setIsContratoDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="h-12 px-6 border-2 font-bold">
                <Tags className="h-4 w-4 mr-2" /> Gerenciar Contratos
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Divisões / Contratos</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div className="flex gap-2">
                  <Input 
                    placeholder="Nome da nova divisão..." 
                    value={newContratoName} 
                    onChange={e => setNewContratoName(e.target.value)} 
                    className="uppercase font-bold"
                  />
                  <Button onClick={handleAddContrato} disabled={isSavingContrato}>
                    {isSavingContrato ? <Loader2 className="animate-spin" /> : <Plus />}
                  </Button>
                </div>
                <div className="border rounded-md max-h-40 overflow-auto">
                  {contratos?.map(c => (
                    <div key={c.id} className="flex justify-between items-center p-3 border-b last:border-0 hover:bg-slate-50">
                      <span className="text-xs font-black uppercase">{c.nome}</span>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-6 w-6 text-red-500"
                        onClick={() => deleteDoc(doc(db, 'contratos', c.id))}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                  {contratos?.length === 0 && <p className="p-4 text-center text-[10px] text-muted-foreground uppercase italic font-bold">Nenhum contrato criado.</p>}
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isAddDialogOpen} onOpenChange={(open) => { setIsAddDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="h-12 px-6 bg-[#111827] hover:bg-[#1f2937] font-bold">
                <Plus className="h-4 w-4 mr-2" /> Novo funcionário
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Novo Funcionário</DialogTitle></DialogHeader>
              <form onSubmit={handleAddEmployee} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Nome Completo</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Adriano Bomb" required />
                </div>
                <div className="grid grid-cols-2 gap-4">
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
                  <div className="space-y-2">
                    <Label>Contrato / Divisão</Label>
                    <Select value={contratoId} onValueChange={setContratoId}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">SEM CONTRATO</SelectItem>
                        {contratos?.map(c => (
                          <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                {AUTHORIZED_ROLES.includes(role) && (
                  <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-lg border-2 border-dashed">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2 text-[10px] font-black uppercase text-header-dark">
                        <Lock className="h-3 w-3" /> Senha Operacional
                      </Label>
                      <Input type="password" placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2 text-[10px] font-black uppercase text-header-dark">
                        <DollarSign className="h-3 w-3" /> Salário Mensal
                      </Label>
                      <Input type="number" placeholder="0.00" value={salary} onChange={(e) => setSalary(e.target.value)} />
                    </div>
                  </div>
                )}
                <DialogFooter><Button type="submit" className="w-full bg-[#111827] font-bold">SALVAR REGISTRO</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div className="relative max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Buscar por nome ou cargo..." 
              className="pl-10 h-10 bg-white border-slate-200"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="bg-white border-2 rounded-xl overflow-hidden shadow-sm">
          <Table>
            <TableHeader className="bg-[#f9fafb]">
              <TableRow className="border-b">
                <TableHead className="text-[#64748b] font-bold text-[10px] uppercase p-4">Nome</TableHead>
                <TableHead className="text-[#64748b] font-bold text-[10px] uppercase p-4">Cargo</TableHead>
                <TableHead className="text-[#64748b] font-bold text-[10px] uppercase p-4">Contrato / Divisão</TableHead>
                <TableHead className="text-right text-[#64748b] font-bold text-[10px] uppercase p-4">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEmployees.map((emp) => {
                const contrato = contratos?.find(c => c.id === emp.contratoId);
                return (
                  <TableRow key={emp.id} className="group hover:bg-slate-50 border-b last:border-0">
                    <TableCell className="p-4 font-black text-[#111827] uppercase text-[11px]">{emp.nome}</TableCell>
                    <TableCell className="p-4">
                      <span className="text-muted-foreground font-bold uppercase text-[10px] tracking-wider">{emp.cargo}</span>
                    </TableCell>
                    <TableCell className="p-4">
                      {contrato ? (
                        <div className="inline-flex items-center gap-2 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[9px] font-black uppercase border border-blue-100">
                          <Briefcase className="h-3 w-3" /> {contrato.nome}
                        </div>
                      ) : (
                        <span className="text-[9px] text-slate-300 font-bold uppercase italic">NÃO DEFINIDO</span>
                      )}
                    </TableCell>
                    <TableCell className="p-4 text-right">
                      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(emp)} className="h-8 w-8 hover:bg-slate-200">
                          <Pencil className="h-4 w-4 text-slate-600" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => { setEmployeeToDelete(emp.id); setSelectedEmployee(emp); setIsDeleteDialogOpen(true); }} className="h-8 w-8 hover:bg-red-50">
                          <Trash2 className="h-4 w-4 text-red-400" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredEmployees.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="h-32 text-center text-muted-foreground italic uppercase text-[10px] font-bold">Nenhum registro encontrado.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={isEditDialogOpen} onOpenChange={(open) => { setIsEditDialogOpen(open); if (!open) resetForm(); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Editar Funcionário</DialogTitle></DialogHeader>
          <form onSubmit={handleUpdateEmployee} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nome Completo</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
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
              <div className="space-y-2">
                <Label>Contrato / Divisão</Label>
                <Select value={contratoId} onValueChange={setContratoId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">SEM CONTRATO</SelectItem>
                    {contratos?.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {AUTHORIZED_ROLES.includes(role) && (
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-lg border-2 border-dashed">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2 text-[10px] font-black uppercase text-header-dark">
                    <Lock className="h-3 w-3" /> Senha Operacional
                  </Label>
                  <Input type="password" placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2 text-[10px] font-black uppercase text-header-dark">
                    <DollarSign className="h-3 w-3" /> Salário Mensal
                  </Label>
                  <Input type="number" placeholder="0.00" value={salary} onChange={(e) => setSalary(e.target.value)} />
                </div>
              </div>
            )}
            <DialogFooter><Button type="submit" className="w-full bg-[#111827] font-bold uppercase">Atualizar Dados</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Registro?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita. O funcionário será removido permanentemente.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setEmployeeToDelete(null)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteEmployee} className="bg-red-600 hover:bg-red-700">Excluir Permanentemente</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
