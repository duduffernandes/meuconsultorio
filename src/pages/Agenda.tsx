import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus, Stethoscope, Trash2, X } from 'lucide-react'
import { fmtHora, hoje, supabase, type Agendamento, type Paciente } from '../lib'

const STATUS: Agendamento['status'][] = ['agendado', 'confirmado', 'atendido', 'faltou', 'cancelado']
const COR: Record<string, string> = { agendado: 'azul', confirmado: 'verde', atendido: 'cinza', faltou: 'vermelho', cancelado: 'cinza' }

const somaDias = (iso: string, n: number) => {
  const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10)
}

export default function Agenda() {
  const nav = useNavigate()
  const [dia, setDia] = useState(hoje())
  const [lista, setLista] = useState<Agendamento[]>([])
  const [form, setForm] = useState(false)

  const carregar = async () => {
    const ini = new Date(dia + 'T00:00:00'), fim = new Date(dia + 'T23:59:59')
    const { data } = await supabase.from('agendamentos').select('*, pacientes(nome)')
      .gte('data_hora', ini.toISOString()).lte('data_hora', fim.toISOString()).order('data_hora')
    setLista((data as Agendamento[]) || [])
  }
  useEffect(() => { carregar() }, [dia]) // eslint-disable-line

  const mudarStatus = async (a: Agendamento, status: string) => { await supabase.from('agendamentos').update({ status }).eq('id', a.id); carregar() }
  const excluir = async (a: Agendamento) => { if (confirm('Excluir agendamento?')) { await supabase.from('agendamentos').delete().eq('id', a.id); carregar() } }
  const atender = async (a: Agendamento) => {
    await supabase.from('agendamentos').update({ status: 'atendido' }).eq('id', a.id)
    if (a.paciente_id) nav(`/prontuario/${a.paciente_id}`)
  }

  const titulo = new Date(dia + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })

  return (
    <div className="pagina">
      <div className="pagina-cab">
        <h1>Agenda</h1>
        <button className="btn primario" onClick={() => setForm(true)}><Plus size={18} /> Novo agendamento</button>
      </div>
      <div className="card">
        <div className="agenda-nav">
          <button className="btn-icone" onClick={() => setDia(somaDias(dia, -1))}><ChevronLeft /></button>
          <input type="date" value={dia} onChange={e => setDia(e.target.value)} />
          <button className="btn-icone" onClick={() => setDia(somaDias(dia, 1))}><ChevronRight /></button>
          <button className="btn pequeno" onClick={() => setDia(hoje())}>Hoje</button>
          <h3 className="cap">{titulo}</h3>
        </div>
        <table className="tabela">
          <thead><tr><th>Horário</th><th>Paciente</th><th>Tipo</th><th>Observação</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {lista.map(a => (
              <tr key={a.id}>
                <td><b>{fmtHora(a.data_hora)}</b></td>
                <td>{a.pacientes?.nome ?? '—'}</td>
                <td>{a.tipo}</td>
                <td>{a.observacao}</td>
                <td>
                  <select className={`sel-status ${COR[a.status]}`} value={a.status} onChange={e => mudarStatus(a, e.target.value)}>
                    {STATUS.map(s => <option key={s}>{s}</option>)}
                  </select>
                </td>
                <td className="acoes">
                  {a.paciente_id && <button className="btn primario pequeno" onClick={() => atender(a)}><Stethoscope size={14} /> Atender</button>}
                  <button className="btn-icone" onClick={() => excluir(a)}><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
            {lista.length === 0 && <tr><td colSpan={6} className="vazio">Nenhum agendamento neste dia.</td></tr>}
          </tbody>
        </table>
      </div>
      {form && <NovoAgendamento dia={dia} onFechar={() => setForm(false)} onSalvo={() => { setForm(false); carregar() }} />}
    </div>
  )
}

function NovoAgendamento({ dia, onFechar, onSalvo }: { dia: string; onFechar: () => void; onSalvo: () => void }) {
  const [pacientes, setPacientes] = useState<Paciente[]>([])
  const [f, setF] = useState({ paciente_id: '', data: dia, hora: '08:00', duracao_min: 30, tipo: 'Consulta', observacao: '' })
  const [erro, setErro] = useState('')
  useEffect(() => { supabase.from('pacientes').select('id,nome').eq('ativo', true).order('nome').then(({ data }) => setPacientes((data as Paciente[]) || [])) }, [])

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.from('agendamentos').insert({
      paciente_id: f.paciente_id || null, data_hora: new Date(`${f.data}T${f.hora}:00`).toISOString(),
      duracao_min: f.duracao_min, tipo: f.tipo, observacao: f.observacao,
    })
    if (error) setErro(error.message); else onSalvo()
  }
  return (
    <div className="modal-fundo" onClick={onFechar}>
      <form className="modal card" onClick={e => e.stopPropagation()} onSubmit={salvar}>
        <div className="modal-cab"><h2>Novo agendamento</h2><button type="button" className="btn-icone" onClick={onFechar}><X /></button></div>
        <div className="grade2">
          <label className="col2">Paciente
            <select value={f.paciente_id} onChange={e => setF({ ...f, paciente_id: e.target.value })} required>
              <option value="">Selecione…</option>{pacientes.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </label>
          <label>Data<input type="date" value={f.data} onChange={e => setF({ ...f, data: e.target.value })} required /></label>
          <label>Horário<input type="time" value={f.hora} onChange={e => setF({ ...f, hora: e.target.value })} required /></label>
          <label>Tipo
            <select value={f.tipo} onChange={e => setF({ ...f, tipo: e.target.value })}>
              {['Consulta', 'Retorno', 'Pré-natal', 'Procedimento', 'Inserção de DIU', 'Colposcopia'].map(t => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label>Duração (min)<input type="number" min={5} step={5} value={f.duracao_min} onChange={e => setF({ ...f, duracao_min: Number(e.target.value) })} /></label>
          <label className="col2">Observação<input value={f.observacao} onChange={e => setF({ ...f, observacao: e.target.value })} /></label>
        </div>
        {erro && <p className="aviso erro">{erro}</p>}
        <div className="modal-rodape"><button type="button" className="btn" onClick={onFechar}>Cancelar</button><button className="btn primario">Agendar</button></div>
      </form>
    </div>
  )
}
