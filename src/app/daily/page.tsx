
"use client"

import { useState, useEffect } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Calendar as CalendarIcon, Wand2, Trash2, CheckCircle2, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { generateDailyScheduleSuggestion } from "@/ai/flows/generate-daily-schedule-suggestion"
import { useToast } from "@/hooks/use-toast"
import { useFirestore, useCollection, useMemoFirebase, setDocumentNonBlocking, deleteDocumentNonBlocking, useUser } from "@/firebase"
import { collection, doc } from "firebase/firestore"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

export default function DailySchedule() {
  const [date, setDate] = useState<Date>(new Date())
  const [loadingAI, setLoadingAI] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()
  const { user } = useUser()
  const db = useFirestore()
  const [assignments, setAssignments] = useState<Record<string, string>>({})

  const funcionariosRef = useMemoFirebase(() => {
    if (!user) return null;
    return collection(db, "funcionarios");
  }, [db, user])

  const postosRef = useMemoFirebase(() => {
    if (!user) return null;
    return collection(db, "postos");
  }, [db, user])

  const tiposTurnoRef = useMemoFirebase(() => {
    if (!user) return null;
    return collection(db, "tiposTurno");
  }, [db, user])

  const escalasRef = useMemoFirebase(() => {
    if (!user) return null;
    return collection(db, "escalasDiarias");
  }, [db, user])

  const { data: funcionarios, isLoading: loadingFuncs } = useCollection(funcionariosRef)
  const { data: postos, isLoading: loadingPostos } = useCollection(postosRef)
  const { data: tiposTurno } = useCollection(tiposTurnoRef)
  const { data: escalas } = useCollection(escalasRef)

  // Carrega atribuições existentes para a data selecionada
  useEffect(() => {
    if (escalas && postos) {
      const dateStr = format(date, 'yyyy-MM-dd')
      const currentAssignments: Record<string, string> = {}
      
      escalas.filter(e => e.data === dateStr).forEach(e => {
        if (e.postoId) {
          currentAssignments[e.postoId] = e.funcionarioId
        }
      })
      setAssignments(currentAssignments)
    }
  }, [escalas, date, postos])

  const handleAIAutoFill = async () => {
    if (!funcionarios || !postos) return
    
    setLoadingAI(true)
    try {
      const result = await generateDailyScheduleSuggestion({
        date: format(date, 'yyyy-MM-dd'),
        availableEmployees: funcionarios.map(f => ({ id: f.id, name: f.nome })),
        fixedPosts: postos.map(p => ({
          name: p.nome,
          shiftStartTime: "08:00",
          shiftEndTime: "18:00",
        })),
        schedulingRules: "Distribuir funcionários conforme disponibilidade e evitar sobrecarga."
      })

      const newAssignments: Record<string, string> = { ...assignments }
      result.suggestedSchedule.forEach(item => {
        const post = postos.find(p => p.nome === item.postName)
        if (post) {
          newAssignments[post.id] = item.employeeId
        }
      })
      
      setAssignments(newAssignments)
      toast({
        title: "Sugestão Gerada",
        description: "A IA propôs uma alocação para os postos ativos.",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro na IA",
        description: "Não foi possível gerar sugestões no momento.",
      })
    } finally {
      setLoadingAI(false)
    }
  }

  const handleSaveSchedule = () => {
    if (!user) return;
    setIsSaving(true)
    const dateStr = format(date, 'yyyy-MM-dd')
    
    // Processa todos os postos
    postos?.forEach(post => {
      const funcId = assignments[post.id]
      const escalaId = `${dateStr}-${post.id}` // Usando postoId na chave para gerenciar por posto
      const escalaRef = doc(db, "escalasDiarias", escalaId)

      if (!funcId || funcId === "none") {
        // Se estiver vago, remove o lançamento se existir
        deleteDocumentNonBlocking(escalaRef)
      } else {
        const tipoTurnoId = tiposTurno?.find(t => t.nome === "ORDIN")?.id || "ORDIN"
        setDocumentNonBlocking(escalaRef, {
          id: escalaId,
          data: dateStr,
          funcionarioId: funcId,
          postoId: post.id,
          tipoTurnoId: tipoTurnoId,
          observacoes: "Lançado via Portal do Supervisor"
        }, { merge: true })
      }
    })

    toast({
      title: "Escala Salva",
      description: `Lançamentos para ${format(date, "dd/MM/yyyy")} atualizados.`,
    })
    setIsSaving(false)
  }

  const handleClearDay = () => {
    if (!user || !postos) return
    const dateStr = format(date, 'yyyy-MM-dd')
    
    postos.forEach(post => {
      const escalaId = `${dateStr}-${post.id}`
      const escalaRef = doc(db, "escalasDiarias", escalaId)
      deleteDocumentNonBlocking(escalaRef)
    })

    setAssignments({})
    toast({
      title: "Lançamentos Excluídos",
      description: `Toda a escala de ${format(date, "dd/MM/yyyy")} foi removida.`,
    })
  }

  if (loadingFuncs || loadingPostos) {
    return <div className="flex h-[50vh] items-center justify-center">Sincronizando portal do supervisor...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Portal do Supervisor</h1>
          <p className="text-muted-foreground">Lançamento diário de postos e turnos.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-[240px] justify-start text-left font-normal border-muted-foreground/20",
                  !date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date ? format(date, "PPP", { locale: ptBR }) : <span>Selecione a data</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                selected={date}
                onSelect={(d) => d && setDate(d)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="gap-2 text-destructive border-destructive/20 hover:bg-destructive/10">
                <Trash2 className="h-4 w-4" />
                Limpar Dia
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir todos os lançamentos?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta ação irá remover permanentemente todos os funcionários escalados para o dia {format(date, "dd/MM/yyyy")}.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleClearDay} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Confirmar Exclusão
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Button 
            onClick={handleAIAutoFill} 
            disabled={loadingAI}
            variant="secondary"
            className="gap-2 bg-yellow-500 hover:bg-yellow-600 text-black font-semibold"
          >
            <Wand2 className="h-4 w-4" />
            {loadingAI ? "Analisando..." : "Sugerir com IA"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {postos?.map((post) => (
          <Card key={post.id} className="border-muted-foreground/10 shadow-md">
            <CardHeader className="pb-3 bg-muted/30">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-bold">{post.nome}</CardTitle>
                <Badge variant="outline" className="bg-white">Ativo</Badge>
              </div>
              <CardDescription>{post.descricao || "Sem descrição disponível"}</CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-muted-foreground">Funcionário Alocado</label>
                  <div className="flex gap-2">
                    <Select 
                      value={assignments[post.id] || "none"}
                      onValueChange={(val) => setAssignments(prev => ({ ...prev, [post.id]: val }))}
                    >
                      <SelectTrigger className="bg-white flex-1">
                        <SelectValue placeholder="Selecione um funcionário" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Vago / Folga</SelectItem>
                        {funcionarios?.map((emp) => (
                          <SelectItem key={emp.id} value={emp.id}>{emp.nome}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {assignments[post.id] && assignments[post.id] !== "none" ? (
                  <div className="flex items-start gap-2 text-xs text-green-600 bg-green-50 p-2 rounded border border-green-100">
                    <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    <p>Funcionário pronto para o posto.</p>
                  </div>
                ) : (
                  <div className="flex items-start gap-2 text-xs text-amber-600 bg-amber-50 p-2 rounded border border-amber-100">
                    <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    <p>Posto vago. Necessário alocação.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        
        {(!postos || postos.length === 0) && (
          <div className="col-span-full py-12 text-center text-muted-foreground">
            Use o botão de "Configurar Dados de Teste" no Painel Geral para começar.
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3 pt-6 border-t">
        <Button variant="outline" className="px-8" onClick={() => setAssignments({})}>Descartar Alterações</Button>
        <Button 
          onClick={handleSaveSchedule} 
          disabled={isSaving}
          className="bg-[#1e293b] hover:bg-[#1e293b]/90 px-8 font-bold"
        >
          {isSaving ? "Salvando..." : "Confirmar Lançamento do Dia"}
        </Button>
      </div>
    </div>
  )
}
