
'use client';

import React, { useState } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, writeBatch, deleteDoc, setDoc } from 'firebase/firestore';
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
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Users, UserPlus, Pencil, Trash2, Loader2, Search, Database, UserCheck } from "lucide-react";
import { toast } from "@/hooks/use-toast";

export default function EmployeesPage() {
  const db = useFirestore();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [isLoadingBatch, setIsLoadingBatch] = useState(false);
  
  const [name, setName] = useState('');
  const [role, setRole] = useState('VIGILANTE');

  const funcionariosQuery = useMemoFirebase(() => collection(db, 'funcionarios'), [db]);
  const { data: employees, isLoading } = useCollection(funcionariosQuery);

  const filteredEmployees = employees?.filter(emp => 
    emp.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.cargo.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => a.nome.localeCompare(b.nome));

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const id = name.toLowerCase().replace(/\s/g, '_') + '_' + Date.now();
    const docRef = doc(db, 'funcionarios', id);

    setDoc(docRef, {
      id,
      nome: name,
      cargo: role,
      dataAdmissao: new Date().toISOString().split('T')[0]
    });
    
    toast({ title: "Sucesso", description: "Funcionário cadastrado com sucesso." });
    setIsAddDialogOpen(false);
    setName('');
    setRole('VIGILANTE');
  };

  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee || !name.trim()) return;

    const docRef = doc(db, 'funcionarios', selectedEmployee.id);

    setDoc(docRef, {
      ...selectedEmployee,
      nome: name,
      cargo: role
    }, { merge: true });
    
    toast({ title: "Sucesso", description: "Dados atualizados." });
    setIsEditDialogOpen(false);
  };

  const handleDeleteEmployee = async (id: string) => {
    if (!confirm("Deseja realmente excluir este funcionário?")) return;

    deleteDoc(doc(db, 'funcionarios', id));
    toast({ title: "Excluído", description: "Funcionário removido." });
  };

  const loadDefaultEmployees = async () => {
    if (!confirm(`Isso irá cadastrar os ${INITIAL_EMPLOYEES_DATA.length} funcionários da lista como VIGILANTES. Continuar?`)) return;
    
    setIsLoadingBatch(true);
    const batch = writeBatch(db);
    
    try {
      INITIAL_EMPLOYEES_DATA.forEach((empData, index) => {
        const id = `${empData.nome.toLowerCase().replace(/\s/g, '_')}_${index}`;
        const docRef = doc(db, 'funcionarios', id);
        batch.set(docRef, {
          id,
          nome: empData.nome,
          cargo: "VIGILANTE",
          dataAdmissao: new Date().toISOString().split('T')[0]
        }, { merge: true });
      });

      await batch.commit();
      toast({ title: "Atualização Concluída", description: "Todos os funcionários foram cadastrados." });
    } catch (error) {
      toast({ variant: "destructive", title: "Erro", description: "Erro ao realizar carga em massa." });
    } finally {
      setIsLoadingBatch(false);
    }
  };

  const openEditDialog = (emp: any) => {
    setSelectedEmployee(emp);
    setName(emp.nome);
    setRole(emp.cargo);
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
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-header-dark flex items-center gap-2">
            <Users className="h-8 w-8" />
            Funcionários ({employees?.length || 0})
          </h1>
          <p className="text-muted-foreground">Gestão da equipe de vigilância patrimonial</p>
        </div>

        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={loadDefaultEmployees} 
            disabled={isLoadingBatch}
            className="border-header-dark text-header-dark hover:bg-header-dark/10"
          >
            {isLoadingBatch ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Database className="h-4 w-4 mr-2" />}
            Carregar Lista (VIGILANTES)
          </Button>

          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-header-dark hover:bg-header-dark/90">
                <UserPlus className="h-4 w-4 mr-2" />
                Novo Funcionário
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo Colaborador</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddEmployee} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome Completo</Label>
                  <Input 
                    id="name" 
                    placeholder="Ex: Adriano Bomb" 
                    value={name} 
                    onChange={(e) => setName(e.target.value)} 
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Função</Label>
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger id="role">
                      <SelectValue placeholder="Selecione a função" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="VIGILANTE">VIGILANTE</SelectItem>
                      <SelectItem value="SUPERVISOR">SUPERVISOR</SelectItem>
                      <SelectItem value="COORDENADOR">COORDENADOR</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <DialogFooter>
                  <Button type="submit" className="bg-header-dark">Salvar</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="border-2 shadow-sm">
        <CardHeader className="pb-3 border-b bg-muted/20">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Buscar funcionário por nome ou função..." 
              className="pl-10 max-w-md border-2"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="font-bold text-header-dark uppercase text-[10px] tracking-wider">Nome do Colaborador</TableHead>
                <TableHead className="font-bold text-header-dark uppercase text-[10px] tracking-wider">Cargo / Função</TableHead>
                <TableHead className="text-right font-bold text-header-dark uppercase text-[10px] tracking-wider">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEmployees?.map((emp) => (
                <TableRow key={emp.id} className="hover:bg-muted/20">
                  <TableCell className="font-medium flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-muted-foreground" />
                    {emp.nome}
                  </TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center rounded-md px-2 py-1 text-[10px] font-bold ring-1 ring-inset ${
                      emp.cargo === 'SUPERVISOR' ? 'bg-purple-50 text-purple-700 ring-purple-700/10' : 'bg-blue-50 text-blue-700 ring-blue-700/10'
                    }`}>
                      {emp.cargo}
                    </span>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="ghost" size="icon" onClick={() => openEditDialog(emp)} className="hover:bg-blue-50">
                      <Pencil className="h-4 w-4 text-blue-600" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteEmployee(emp.id)} className="hover:bg-red-50">
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {filteredEmployees?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-20 text-muted-foreground italic">
                    Nenhum funcionário encontrado. Clique em "Carregar Lista" para importar a equipe.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Funcionário</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateEmployee} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Nome Completo</Label>
              <Input 
                id="edit-name" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-role">Função</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger id="edit-role">
                  <SelectValue placeholder="Selecione a função" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="VIGILANTE">VIGILANTE</SelectItem>
                  <SelectItem value="SUPERVISOR">SUPERVISOR</SelectItem>
                  <SelectItem value="COORDENADOR">COORDENADOR</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="submit" className="bg-header-dark">Atualizar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
