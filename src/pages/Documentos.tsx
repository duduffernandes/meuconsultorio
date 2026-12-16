import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Printer } from 'lucide-react'
import { useApp } from '../App'
import { fmtData, supabase, type Paciente, type Prescricao } from '../lib'
import { imprimirDocumento } from '../components/EmitirDocumento'

type Linha = Prescricao & { pacientes: Paciente }

export default function Documentos({ tipo }: { tipo: 'receita' | 'atestado' }) {
  const { medico } = useApp()
  const nav = useNavigate()
  const [lista, setLista] = useState<Linha[]>([])
  useEffect(() => {
    supabase.from('prescricoes').select('*, pacientes(*)').eq('tipo', tipo).order('created_at', { ascending: false }).limit(200)
      .then(({ data }) => setLista((data as Linha[]) || []))
  }, [tipo])
  return (
    <div className="pagina">
      <div className="pagina-cab"><h1>{tipo === 'receita' ? 'Receitas' : 'Atestados'}</h1></div>
      <div className="card">
        <p className="sub">Para emitir um novo documento, abra o prontuário da paciente e use “Emitir {tipo === 'receita' ? 'Receita' : 'Atestado'}”.</p>
        <table className="tabela">
          <thead><tr><th>Data</th><th>Paciente</th><th>Conteúdo</th><th></th></tr></thead>
          <tbody>
            {lista.map(p => (
              <tr key={p.id}>
                <td>{fmtData(p.data)}</td>
                <td className="link" onClick={() => nav(`/prontuario/${p.paciente_id}`)}><b>{p.pacientes?.nome}</b></td>
                <td className="quebra">{p.conteudo.slice(0, 140)}{p.conteudo.length > 140 ? '…' : ''}</td>
                <td><button className="btn pequeno" onClick={() => imprimirDocumento(p, p.pacientes, medico)}><Printer size={14} /> Imprimir</button></td>
              </tr>
            ))}
            {lista.length === 0 && <tr><td colSpan={4} className="vazio">Nenhum documento emitido.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
