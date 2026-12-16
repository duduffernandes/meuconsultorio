import { useEffect, useState } from 'react'
import { supabase } from '../lib'

type C = { data: string; motivo: string | null; status: string }
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export default function Relatorios() {
  const [ano, setAno] = useState(new Date().getFullYear())
  const [cs, setCs] = useState<C[]>([])
  const [faltas, setFaltas] = useState(0)
  const [novas, setNovas] = useState(0)

  useEffect(() => {
    (async () => {
      const [c, f, p] = await Promise.all([
        supabase.from('consultas').select('data,motivo,status').eq('status', 'finalizada').gte('data', `${ano}-01-01`).lte('data', `${ano}-12-31`),
        supabase.from('agendamentos').select('id', { count: 'exact', head: true }).eq('status', 'faltou').gte('data_hora', `${ano}-01-01`).lt('data_hora', `${ano + 1}-01-01`),
        supabase.from('pacientes').select('id', { count: 'exact', head: true }).gte('created_at', `${ano}-01-01`).lt('created_at', `${ano + 1}-01-01`),
      ])
      setCs((c.data as C[]) || []); setFaltas(f.count || 0); setNovas(p.count || 0)
    })()
  }, [ano])

  const porMes = MESES.map((_, i) => cs.filter(c => Number(c.data.slice(5, 7)) === i + 1).length)
  const max = Math.max(1, ...porMes)
  const porMotivo = Object.entries(cs.reduce<Record<string, number>>((a, c) => { const k = c.motivo || 'Outro'; a[k] = (a[k] || 0) + 1; return a }, {}))
    .sort((a, b) => b[1] - a[1])

  return (
    <div className="pagina">
      <div className="pagina-cab">
        <h1>Relatórios</h1>
        <select value={ano} onChange={e => setAno(Number(e.target.value))} style={{ maxWidth: 120 }}>
          {Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i).map(a => <option key={a}>{a}</option>)}
        </select>
      </div>
      <div className="kpis">
        <div className="kpi card"><b>{cs.length}</b><span>Consultas finalizadas</span></div>
        <div className="kpi card"><b>{novas}</b><span>Novas pacientes</span></div>
        <div className="kpi card"><b>{faltas}</b><span>Faltas</span></div>
      </div>
      <div className="duas">
        <div className="card">
          <h3>Consultas por mês</h3>
          <div className="barras">
            {porMes.map((v, i) => (
              <div key={i} className="barra"><span className="valor">{v || ''}</span><div style={{ height: `${(v / max) * 160}px` }} /><small>{MESES[i]}</small></div>
            ))}
          </div>
        </div>
        <div className="card">
          <h3>Por motivo</h3>
          <ul className="lista">
            {porMotivo.map(([m, v]) => (
              <li key={m}><span>{m}</span><span className="hbarra"><span style={{ width: `${(v / cs.length) * 100}%` }} /></span><b>{v}</b></li>
            ))}
            {porMotivo.length === 0 && <li className="vazio">Sem dados.</li>}
          </ul>
        </div>
      </div>
    </div>
  )
}
