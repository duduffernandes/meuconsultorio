import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { configurado, supabase, type Medico } from './lib'
import Layout from './components/Layout'
import Login from './pages/Login'
import Inicio from './pages/Inicio'
import Pacientes from './pages/Pacientes'
import Agenda from './pages/Agenda'
import Prontuario from './pages/Prontuario'
import ExamesPage from './pages/ExamesPage'
import Documentos from './pages/Documentos'
import Relatorios from './pages/Relatorios'
import Configuracoes from './pages/Configuracoes'

type Ctx = { session: Session; medico: Medico | null; recarregarMedico: () => Promise<void> }
const AppCtx = createContext<Ctx>(null as unknown as Ctx)
export const useApp = () => useContext(AppCtx)

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [medico, setMedico] = useState<Medico | null>(null)

  useEffect(() => {
    if (!configurado) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const recarregarMedico = async () => {
    if (!session) return
    const { data } = await supabase.from('medicos').select('*').eq('id', session.user.id).maybeSingle()
    if (data) setMedico(data as Medico)
    else {
      const { data: novo } = await supabase.from('medicos').insert({ id: session.user.id, nome: session.user.user_metadata?.nome ?? '' }).select().single()
      setMedico(novo as Medico)
    }
  }
  useEffect(() => { recarregarMedico() }, [session?.user.id]) // eslint-disable-line

  if (!configurado) return <SemConfig />
  if (session === undefined) return <div className="carregando">Carregando…</div>
  if (!session) return <Login />

  return (
    <AppCtx.Provider value={{ session, medico, recarregarMedico }}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          <Route path="pacientes" element={<Pacientes />} />
          <Route path="agenda" element={<Agenda />} />
          <Route path="prontuario" element={<Prontuario />} />
          <Route path="prontuario/:id" element={<Prontuario />} />
          <Route path="exames" element={<ExamesPage />} />
          <Route path="receitas" element={<Documentos tipo="receita" />} />
          <Route path="atestados" element={<Documentos tipo="atestado" />} />
          <Route path="relatorios" element={<Relatorios />} />
          <Route path="configuracoes" element={<Configuracoes />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Route>
      </Routes>
    </AppCtx.Provider>
  )
}

function SemConfig() {
  return (
    <div className="login-wrap">
      <div className="card login-card">
        <h2>Configuração necessária</h2>
        <p>Defina as variáveis <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> (arquivo <code>.env</code> localmente ou nos <em>Secrets</em> do GitHub). Veja o README.</p>
      </div>
    </div>
  )
}
