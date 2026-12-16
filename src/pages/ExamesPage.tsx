import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fmtData, supabase, type Exame } from '../lib'

type Linha = Exame & { pacientes: { nome: string } | null }

export default function ExamesPage() {
  const nav = useNavigate()
  const [status, setStatus] = useState<'solicitado' | 'realizado' | 'todos'>('solicitado')
  const [lista, setLista] = useState<Linha[]>([])
  useEffect(() => {
    let q = supabase.from('exames').select('*, pacientes(nome)').order('data_solicitacao', { ascending: false }).limit(300)
    if (status !== 'todos') q = q.eq('status', status)
    q.then(({ data }) => setLista((data as Linha[]) || []))
  }, [status])

  return (
    <div className="pagina">
      <div className="pagina-cab"><h1>Exames</h1></div>
      <div className="card">
        <div className="filtros">
          {(['solicitado', 'realizado', 'todos'] as const).map(s => (
            <button key={s} className={`btn pequeno ${status === s ? 'primario' : ''}`} onClick={() => setStatus(s)}>
              {s === 'solicitado' ? 'Aguardando resultado' : s === 'realizado' ? 'Com resultado' : 'Todos'}
            </button>
          ))}
        </div>
        <table className="tabela">
          <thead><tr><th>Paciente</th><th>Exame</th><th>Solicitado</th><th>Resultado</th></tr></thead>
          <tbody>
            {lista.map(e => (
              <tr key={e.id} onClick={() => nav(`/prontuario/${e.paciente_id}`)}>
                <td><b>{e.pacientes?.nome}</b></td><td>{e.nome}</td><td>{fmtData(e.data_solicitacao)}</td>
                <td className="quebra">{e.resultado ? `${fmtData(e.data_resultado)} — ${e.resultado}` : <span className="pill amarelo">Aguardando</span>}</td>
              </tr>
            ))}
            {lista.length === 0 && <tr><td colSpan={4} className="vazio">Nenhum exame.</td></tr>}
          </tbody>
        </table>
        <p className="sub">Para lançar o resultado, abra o prontuário da paciente na aba <b>Exames</b>.</p>
      </div>
    </div>
  )
}
