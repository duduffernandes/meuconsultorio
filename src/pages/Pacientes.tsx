import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { idade, supabase, type Paciente } from '../lib'
import PacienteForm from '../components/PacienteForm'

export default function Pacientes() {
  const nav = useNavigate()
  const [lista, setLista] = useState<Paciente[]>([])
  const [filtro, setFiltro] = useState('')
  const [soAtivas, setSoAtivas] = useState(true)
  const [form, setForm] = useState(false)

  const carregar = async () => {
    let q = supabase.from('pacientes').select('*').order('nome')
    if (soAtivas) q = q.eq('ativo', true)
    const { data } = await q
    setLista((data as Paciente[]) || [])
  }
  useEffect(() => { carregar() }, [soAtivas]) // eslint-disable-line

  const f = filtro.toLowerCase()
  const visiveis = lista.filter(p => !f || p.nome.toLowerCase().includes(f) || (p.cpf || '').includes(f))

  return (
    <div className="pagina">
      <div className="pagina-cab">
        <h1>Pacientes</h1>
        <button className="btn primario" onClick={() => setForm(true)}><Plus size={18} /> Nova paciente</button>
      </div>
      <div className="card">
        <div className="filtros">
          <div className="busca pequena"><Search size={18} /><input placeholder="Filtrar por nome ou CPF" value={filtro} onChange={e => setFiltro(e.target.value)} /></div>
          <label className="check"><input type="checkbox" checked={soAtivas} onChange={e => setSoAtivas(e.target.checked)} /> Somente ativas</label>
        </div>
        <table className="tabela">
          <thead><tr><th>Nome</th><th>Idade</th><th>CPF</th><th>Telefone</th><th>Convênio</th><th>Status</th></tr></thead>
          <tbody>
            {visiveis.map(p => (
              <tr key={p.id} onClick={() => nav(`/prontuario/${p.id}`)}>
                <td><b>{p.nome}</b></td><td>{idade(p.data_nascimento) ?? '—'}</td><td>{p.cpf || '—'}</td>
                <td>{p.telefone || '—'}</td><td>{p.convenio || 'Particular'}</td>
                <td><span className={`pill ${p.ativo ? 'verde' : 'cinza'}`}>{p.ativo ? 'Ativa' : 'Inativa'}</span></td>
              </tr>
            ))}
            {visiveis.length === 0 && <tr><td colSpan={6} className="vazio">Nenhuma paciente encontrada.</td></tr>}
          </tbody>
        </table>
      </div>
      {form && <PacienteForm onFechar={() => setForm(false)} onSalvo={p => { setForm(false); nav(`/prontuario/${p.id}`) }} />}
    </div>
  )
}
