'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Calendar, ClipboardCheck, AlertCircle, Database } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useFirestore, setDocumentNonBlocking } from "@/firebase"
import { doc } from "firebase/firestore"
import { INITIAL_EMPLOYEES, FIXED_POSTS } from "@/lib/mock-data"
import { useToast } from "@/hooks/use-toast"

export default function Home() {
  const db = useFirestore()
  const { toast } = useToast()

  const handleBootstrap = () => {
    // Populate Tipos de Turno
    const turnos = [
      { id: 'ORDIN', nome: 'ORDIN', descricao: 'Turno Ordinário', cor: 'laranja' },
      { id: 'FOLGA', nome: 'FOLGA', descricao: 'Folga', cor: 'verde' },
      { id: 'EXTRA', nome: 'EXTRA', descricao: 'Turno Extra', cor: 'vermelho' },
    ]

    turnos.forEach(t => {
      setDocumentNonBlocking(doc(db, "tiposTurno", t.id), t, { merge: true })
    })

    // Populate Funcionários
    INITIAL_EMPLOYEES.forEach(emp => {
      setDocumentNonBlocking(doc(db, "funcionarios", emp.id), {
        id: emp.id,
        nome: emp.name,
        cargo: emp.role,
        dataAdmissao: new Date().toISOString().split('T')[0]
      }, { merge: true })
    })

    // Populate Postos
    FIXED_POSTS.forEach(post => {
      setDocumentNonBlocking(doc(db, "postos", post.id), {
        id: post.id,
        nome: post.name,
        descricao: "Posto de serviço padrão"
      }, { merge: true })
    })

    toast({
      title: "Ambiente Configurado",
      description: "Dados iniciais de teste foram carregados com sucesso.",
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Painel Geral</h1>
        <Button onClick={handleBootstrap} variant="outline" className="gap-2">
          <Database className="h-4 w-4" />
          Configurar Dados de Teste
        </Button>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Funcionários Ativos</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">7</div>
            <p className="text-xs text-muted-foreground">Cadastrados no banco</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Escalas de Hoje</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12 / 12</div>
            <p className="text-xs text-green-600 font-medium">100% preenchido</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Turnos Extras (Mês)</CardTitle>
            <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">15</div>
            <p className="text-xs text-muted-foreground">Dentro da meta prevista</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pendências</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">0</div>
            <p className="text-xs text-muted-foreground">Tudo em dia para amanhã</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Próximos Turnos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center">
                  <div className="space-y-1">
                    <p className="text-sm font-medium leading-none">João Silva</p>
                    <p className="text-sm text-muted-foreground">Portaria Principal - 06:00 às 18:00</p>
                  </div>
                  <div className="ml-auto font-medium">Hoje</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Resumo por Tipo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-shift-ordin" />
                  Ordinários
                </span>
                <span className="font-bold">245</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-shift-extra" />
                  Extras
                </span>
                <span className="font-bold">15</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-shift-folga" />
                  Folgas
                </span>
                <span className="font-bold">62</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}