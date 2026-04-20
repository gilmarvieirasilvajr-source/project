
'use client';

import React, { useState } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, doc, writeBatch, setDoc, deleteDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { INITIAL_POSTOS_DATA } from '@/lib/mock-data';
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2, Loader2, Search, Database, MapPin } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { logAction } from '@/firebase/logging';

export default function PostsPage() {
  const db = useFirestore();
  const { user } = useUser();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<any>(null);
  const [postToDelete, setPostToDelete] = useState<string | null>(null);
  const [isLoadingBatch, setIsLoadingBatch] = useState(false);
  
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const supervisorRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'roles_supervisor', user.uid);
  }, [db, user]);
  const { data: supervisorRole } = useDoc(supervisorRef);

  const postosQuery = useMemoFirebase(() => collection(db, 'postos'), [db]);
  const { data: postos, isLoading } = useCollection(postosQuery);

  const sortedPostos = postos?.sort((a, b) => a.nome.localeCompare(b.nome)) || [];
  const filteredPostos = sortedPostos.filter(p => 
    p.nome.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !db) return;

    const id = name.toLowerCase().replace(/\s/g, '_') + '_' + Date.now();
    const docRef = doc(db, 'postos', id);
    const data = {
      id,
      nome: name,
      descricao: description || ''
    };

    setDoc(docRef, data)
      .then(() => {
        logAction(db, supervisorRole?.name || 'Sistema', 'CADASTRAR POSTO', `Cadastrou o posto: ${name}`);
        toast({ title: "Sucesso", description: "Posto cadastrado com sucesso." });
        setIsAddDialogOpen(false);
        setName('');
        setDescription('');
      })
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'create',
          requestResourceData: data
        }));
      });
  };

  const handleUpdatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPost || !name.trim() || !db) return;

    const docRef = doc(db, 'postos', selectedPost.id);
    const data = {
      ...selectedPost,
      nome: name,
      descricao: description
    };

    setDoc(docRef, data, { merge: true })
      .then(() => {
        logAction(db, supervisorRole?.name || 'Sistema', 'ALTERAR POSTO', `Alterou o posto: ${name}`);
        toast({ title: "Sucesso", description: "Posto atualizado." });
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

  const confirmDeletePost = (id: string) => {
    setPostToDelete(id);
    setIsDeleteDialogOpen(true);
  };

  const handleDeletePost = () => {
    if (!db || !postToDelete) return;
    
    const docRef = doc(db, 'postos', postToDelete);
    const postName = postos?.find(p => p.id === postToDelete)?.nome;
    
    deleteDoc(docRef)
      .then(() => {
        logAction(db, supervisorRole?.name || 'Sistema', 'EXCLUIR POSTO', `Removeu o posto: ${postName || postToDelete}`);
        toast({ 
          variant: "destructive",
          title: "Posto Excluído", 
          description: "O registro foi removido com sucesso." 
        });
      })
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete'
        }));
      });
    
    setIsDeleteDialogOpen(false);
    setPostToDelete(null);
  };

  const loadDefaultPosts = async () => {
    if (!db) return;
    setIsLoadingBatch(true);
    const batch = writeBatch(db);
    try {
      INITIAL_POSTOS_DATA.forEach((p) => {
        batch.set(doc(db, 'postos', p.id), {
          ...p,
          descricao: p.descricao || ''
        }, { merge: true });
      });
      await batch.commit();
      logAction(db, supervisorRole?.name || 'Sistema', 'CARGA PADRÃO POSTOS', `Realizou a carga inicial de postos.`);
      toast({ title: "Importação Concluída", description: "Postos carregados com sucesso." });
    } catch (e) {
      toast({ variant: "destructive", title: "Erro na Importação", description: "Não foi possível carregar a lista." });
    } finally {
      setIsLoadingBatch(false);
    }
  };

  const openEditDialog = (p: any) => {
    setSelectedPost(p);
    setName(p.nome);
    setDescription(p.descricao || '');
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
          <h1 className="text-4xl font-bold text-[#111827]">Postos de Serviço</h1>
          <p className="text-sm text-muted-foreground">Gerencie os locais e postos de vigilância.</p>
        </div>

        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={loadDefaultPosts} 
            disabled={isLoadingBatch}
            className="h-12 px-6"
          >
            {isLoadingBatch ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Database className="h-4 w-4 mr-2" />}
            Carregar Padrão
          </Button>

          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="h-12 px-6 bg-[#111827] hover:bg-[#1f2937]">
                <Plus className="h-4 w-4 mr-2" />
                Novo posto
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Novo Posto de Serviço</DialogTitle></DialogHeader>
              <form onSubmit={handleAddPost} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Nome do Posto</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: GRAMAME" required />
                </div>
                <div className="space-y-2">
                  <Label>Descrição (Opcional)</Label>
                  <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex: Canteiro de obras sul" />
                </div>
                <DialogFooter><Button type="submit" className="bg-[#111827]">Salvar Posto</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="space-y-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar posto..." 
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
                <TableHead className="text-[#64748b] font-bold text-xs uppercase p-4">Nome do Posto</TableHead>
                <TableHead className="text-[#64748b] font-bold text-xs uppercase p-4">Descrição</TableHead>
                <TableHead className="text-right text-[#64748b] font-bold text-xs uppercase p-4">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPostos.map((p, index) => (
                <TableRow key={p.id} className="group hover:bg-slate-50 border-b last:border-0">
                  <TableCell className="p-4 text-muted-foreground font-medium">{index + 1}</TableCell>
                  <TableCell className="p-4 font-semibold text-[#111827] uppercase">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3 w-3 text-slate-400" />
                      {p.nome}
                    </div>
                  </TableCell>
                  <TableCell className="p-4 text-muted-foreground font-medium text-xs">
                    {p.description || p.descricao || "---"}
                  </TableCell>
                  <TableCell className="p-4 text-right">
                    <div className="flex justify-end gap-2">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => openEditDialog(p)} 
                        className="h-8 w-8 hover:bg-slate-200"
                      >
                        <Pencil className="h-4 w-4 text-slate-600" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => confirmDeletePost(p.id)} 
                        className="h-8 w-8 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4 text-red-400" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredPostos.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="h-32 text-center text-muted-foreground italic">
                    Nenhum posto cadastrado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Editar Posto</DialogTitle></DialogHeader>
          <form onSubmit={handleUpdatePost} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nome do Posto</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Descrição</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <DialogFooter><Button type="submit" className="bg-[#111827]">Atualizar Posto</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Posto de Serviço?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover este posto? Funcionários escalados aqui perderão a referência do local na planilha.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPostToDelete(null)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeletePost} className="bg-red-600 hover:bg-red-700">Confirmar Exclusão</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
