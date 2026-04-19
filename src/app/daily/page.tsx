"use client"

import { useState } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Calendar as CalendarIcon, Wand2, Plus, Info } from "lucide-react"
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
import { INITIAL_EMPLOYEES, FIXED_POSTS } from "@/lib/mock-data"
import { cn } from "@/lib/utils"
import { generateDailyScheduleSuggestion } from "@/ai/flows/generate-daily-schedule-suggestion"
import { useToast } from "@/hooks/use-toast"

export default function DailySchedule() {
  const [date, setDate] = useState<Date>(new Date())
  const [loadingAI, setLoadingAI] = useState(false)
  const { toast } = useToast()
  const [assignments, setAssignments] = useState<Record<string, string>>({})

  const handleAIAutoFill = async () => {
    setLoadingAI(true)
    try {
      const result = await generateDailyScheduleSuggestion({
        date: format(date, 'yyyy-MM-dd'),
        availableEmployees: INITIAL_EMPLOYEES,
        fixedPosts: FIXED_POSTS.map(p => ({
          name: p.name,
          shiftStartTime: p.startTime,
          shiftEndTime: p.endTime,
          requiredRoles: p.requiredRoles
        })),
        schedulingRules: "Distribuir funcionários conforme habilidades e carga horária."
      })

      const newAssignments: Record<string, string> = {}
      result.suggestedSchedule.forEach(item => {
        const post = FIXED_POSTS.find(p => p.name === item.postName)
        if (post) {
          newAssignments[post.id] = item.employeeId
        }
      })
      
      setAssignments(newAssignments)
      toast({
        title: "Escala Sugerida",
        description: "A IA gerou uma sugestão de escala baseada nas regras.",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao gerar escala",
        description: "Não foi possível conectar com a IA agora.",
      })
    } finally {
      setLoadingAI(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Lançamento Diário</h1>
          <p className="text-muted-foreground">Alocação de funcionários em postos fixos por turno.</p>
        </div>
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-[240px] justify-start text-left font-normal",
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
            className="gap-2 bg-yellow-500 hover:bg-yellow-600 text-black font-semibold"
          >
            <Wand2 className="h-4 w-4" />
            {loadingAI ? "Gerando..." : "Sugerir com IA"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {FIXED_POSTS.map((post) => (
          <Card key={post.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{post.name}</CardTitle>
                <Badge variant="outline">{post.startTime} - {post.endTime}</Badge>
              </div>
              <CardDescription>Requer: {post.requiredRoles?.join(", ")}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Funcionário Designado</label>
                  <Select 
                    value={assignments[post.id] || "none"}
                    onValueChange={(val) => setAssignments(prev => ({ ...prev, [post.id]: val }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um funcionário" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum</SelectItem>
                      {INITIAL_EMPLOYEES.map((emp) => (
                        <SelectItem key={emp.id} value={emp.id}>{emp.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {assignments[post.id] && assignments[post.id] !== "none" && (
                  <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted p-2 rounded">
                    <Info className="h-3 w-3 mt-0.5 shrink-0" />
                    <p>Funcionário disponível para este turno e posto.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        
        <Card className="border-dashed flex items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors">
          <CardContent className="pt-6 flex flex-col items-center gap-2">
            <Plus className="h-8 w-8 text-muted-foreground" />
            <span className="text-muted-foreground font-medium">Novo Posto Fixo</span>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline">Cancelar</Button>
        <Button>Salvar Escala Diária</Button>
      </div>
    </div>
  )
}