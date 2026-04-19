
"use client"

import { useState } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Calendar as CalendarIcon, Wand2, Plus, Info, CheckCircle2 } from "lucide-react"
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
import { useFirestore, useCollection, useMemoFirebase, setDocumentNonBlocking } from "@/firebase"
import { collection, doc } from "firebase/firestore"

export default function DailySchedule() {
  const [date, setDate] = useState<Date>(new Date())
  const [loadingAI, setLoadingAI] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()
  const db = useFirestore()
  const [assignments, setAssignments] = useState<Record<string, string>>({})

  // Fetch real data from Firestore
  const funcionariosRef = useMemoFirebase(() => collection(db, "funcionarios"), [db])
  const postosRef = useMemoFirebase(() => collection(db, "postos"), [db])
  const tiposTurnoRef = useMemoFirebase(() => collection(db, "tiposTurno"), [db])

  const { data: funcionarios, isLoading: loadingFuncs } = useCollection(funcionariosRef)
  const { data: postos, isLoading: loadingPostos } = useCollection(postosRef)
  const { data: tiposTurno } = useCollection(tiposTurnoRef)

  const handleAIAutoFill = async () => {
    if (!funcionarios || !postos) return
    
    setLoadingAI(true)
    try {
      const result = await generateDailyScheduleSuggestion({
        date: format(date, 'yyyy-MM-dd'),
        availableEmployees: funcionarios.map(f => ({ id: f.id, name: f.nome })),
        fixedPosts: postos.map(p => ({
          name: p.nome,
          shiftStartTime: "08:00", // Default
          shiftEndTime: "18:00",   // Default
        })),
        schedulingRules: "Distribuir funcionários conforme disponibilidade e evitar sobrecarga."
      })

      const newAssignments: Record<string, string> = {}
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
    setIsSaving(true)
    const dateStr = format(date, 'yyyy-MM-dd')
    
    // Save each assignment to scales collection
    Object.entries(assignments).forEach(([postId, funcId]) => {
      if (!funcId || funcId === "none") return

      const escalaId = `${dateStr}-${funcId}`
      const escalaRef = doc(db, "escalasDiarias", escalaId)
      
      // Defaulting to 'ORDIN' shift for standard daily launch
      const tipoTurnoId = tiposTurno?.find(t => t.nome === "ORDIN")?.id || "ORDIN"

      setDocumentNonBlocking(escalaRef, {
        id: escalaId,
        data: dateStr,
        funcionarioId: funcId,
        postoId: postId,
        tipoTurnoId: tipoTurnoId,
        observacoes: "Lançado via Portal do Supervisor"
      }, { merge: true })
    })

    toast({
      title: "Escala Salva",
      description: `Lançamentos para ${format(date, "dd/MM/yyyy")} concluídos com sucesso.`,
    })
    setIsSaving(false)
  }

  if (loadingFuncs || loadingPostos) {
    return <div className="flex h-[50vh] items-center justify-center">Carregando dados do portal...</div>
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
                  <Select 
                    value={assignments[post.id] || "none"}
                    onValueChange={(val) => setAssignments(prev => ({ ...prev, [post.id]: val }))}
                  >
                    <SelectTrigger className="bg-white">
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
                {assignments[post.id] && assignments[post.id] !== "none" && (
                  <div className="flex items-start gap-2 text-xs text-green-600 bg-green-50 p-2 rounded border border-green-100">
                    <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    <p>Funcionário confirmado para este posto.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        
        <Card className="border-dashed border-2 flex items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors h-[200px]">
          <CardContent className="pt-6 flex flex-col items-center gap-2">
            <Plus className="h-8 w-8 text-muted-foreground" />
            <span className="text-muted-foreground font-medium">Novo Posto Fixo</span>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end gap-3 pt-6 border-t">
        <Button variant="outline" className="px-8">Cancelar</Button>
        <Button 
          onClick={handleSaveSchedule} 
          disabled={isSaving || Object.keys(assignments).length === 0}
          className="bg-[#1e293b] hover:bg-[#1e293b]/90 px-8 font-bold"
        >
          {isSaving ? "Salvando..." : "Confirmar Lançamento do Dia"}
        </Button>
      </div>
    </div>
  )
}
