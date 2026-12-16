import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Calendar, FlaskConical, Users, FileText, Plus } from 'lucide-react'
import { useApp } from '../App'
import { fmtData, fmtHora, supabase, type Agendamento, type Consulta } from '../lib'

export default function Inicio() {
  const { medico } = useApp()
  const nav = useNavigate()
  const [hojeAg, setHojeAg] = useState<Agendamento[]>([])
  const [n, setN] = useState({ pacientes: 0, mes: 0, exames: 0, rascunhos: 0 })
  const [recentes, setRecentes] = useState<(Consulta & { pacientes: { nome: string } })[]>([])

  useEffect(() => {
    (async () => {
      const ini = new Date(); ini.setHours(0, 0, 0, 0)
      const fim = new Date(); fim.setHours(23, 59, 59, 999)
      const m = new Date(); const iniMes = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-01`
      const [ag, p, cm, ex, ra, rc] = await Promise.all([
        supabase.from('agendamentos').select('*, pacientes(nome)').gte('data_hora', ini.toISOString()).lte('data_hora', fim.toISOString()).order('data_hora'),
        supabase.from('pacientes').select('id', { count: 'exact', head: true }).eq('ativo', true),
        supabase.from('consultas').select('id', { count: 'exact', head: true }).eq('status', 'finalizada').gte('data', iniMes),
        supabase.from('exames').select('id', { count: 'exact', head: true }).eq('status', 'solicitado'),
        supabase.from('consultas').select('id', { count: 'exact', head: true }).eq('status', 'rascunho'),
        supabase.from('consultas').select('*, pacientes(nome)').order('updated_at', { ascending: false }).limit(6),
      ])
      setHojeAg((ag.data as Agendamento[]) || [])
      setN({ pacientes: p.count || 0, mes: cm.count || 0, exames: ex.count || 0, rascunhos: ra.count || 0 })
      setRecentes((rc.data as never) || [])
    })()
  }, [])

  const saud = new Date().getHours() < 12 ? 'Bom dia' : new Date().getHours() < 18 ? 'Boa tarde' : 'Boa noite'
  return (
    <div className="pagina">
      <div className="pagina-cab">
        <div><h1>{saud}{medico?.nome ? `, ${medico.nome.split(' ').slice(0, 2).join(' ')}` : ''}!</h1>
          <p className="sub">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</p></div>
        <button className="btn primario" onClick={() => nav('/pacientes')}><Plus size={18} /> Nova paciente</button>
      </div>
      <div className="kpis">
        <div className="kpi card" onClick={() => nav('/pacientes')}><Users /><b>{n.pacientes}</b><span>Pacientes ativas</span></div>
        <div className="kpi card" onClick={() => nav('/agenda')}><Calendar /><b>{hojeAg.length}</b><span>Agendamentos hoje</span></div>
        <div className="kpi card" onClick={() => nav('/relatorios')}><FileText /><b>{n.mes}</b><span>Consultas no mês</span></div>
        <div className="kpi card" onClick={() => nav('/exames')}><FlaskConical /><b>{n.exames}</b><span>Exames pendentes</span></div>
      </div>
      <div className="duas">
        <div className="card">
          <h3>Agenda de hoje</h3>
          <ul className="lista">
            {hojeAg.map(a => (
              <li key={a.id} onClick={() => a.paciente_id && nav(`/prontuario/${a.paciente_id}`)}>
                <b>{fmtHora(a.data_hora)}</b><span>{a.pacientes?.nome}</span><small>{a.tipo} · {a.status}</small>
              </li>
            ))}
            {hojeAg.length === 0 && <li className="vazio">Sem agendamentos para hoje.</li>}
          </ul>
        </div>
        <div className="card">
          <h3>Atendimentos recentes {n.rascunhos > 0 && <span className="pill amarelo">{n.rascunhos} rascunho(s)</span>}</h3>
          <ul className="lista">
            {recentes.map(c => (
              <li key={c.id} onClick={() => nav(`/prontuario/${c.paciente_id}`)}>
                <b>{fmtData(c.data)}</b><span>{c.pacientes?.nome}</span><small className={c.status === 'rascunho' ? 'txt-amarelo' : ''}>{c.motivo} · {c.status}</small>
              </li>
            ))}
            {recentes.length === 0 && <li className="vazio">Nenhum atendimento ainda.</li>}
          </ul>
        </div>
      </div>
    </div>
  )
}
