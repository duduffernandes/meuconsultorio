import { useState } from 'react'
import { X, Printer } from 'lucide-react'
import { useApp } from '../App'
import { esc, fmtData, hoje, imprimir, mascaraCPF, supabase, type Paciente, type Prescricao } from '../lib'

const MODELO_RECEITA = `Uso oral

1. ______________________________
   Tomar ___ comprimido(s) de ___/___ horas por ___ dias.

`
const modeloAtestado = (nome: string) =>
  `Atesto, para os devidos fins, que a Sra. ${nome} esteve sob meus cuidados médicos nesta data, necessitando de afastamento de suas atividades por ___ dia(s), a partir de ${fmtData(hoje())}.

CID: _______`

type Props = { tipo: 'receita' | 'atestado'; paciente: Paciente; consultaId: string | null; onFechar: () => void; onSalvo: () => void }

export function imprimirDocumento(p: Prescricao, paciente: Paciente, medico: Parameters<typeof imprimir>[2]) {
  const titulo = p.tipo === 'receita' ? 'RECEITUÁRIO' : 'ATESTADO MÉDICO'
  const html = `<h2>${titulo}</h2>
    <p><b>Paciente:</b> ${esc(paciente.nome)}${paciente.cpf ? ` &nbsp; <b>CPF:</b> ${esc(mascaraCPF(paciente.cpf))}` : ''}</p>
    <pre style="margin-top:24px;font-size:15px">${esc(p.conteudo)}</pre>
    <p style="margin-top:40px">Data: ${fmtData(p.data)}</p>`
  imprimir(`${titulo} - ${paciente.nome}`, html, medico)
}

export default function EmitirDocumento({ tipo, paciente, consultaId, onFechar, onSalvo }: Props) {
  const { medico } = useApp()
  const [texto, setTexto] = useState(tipo === 'receita' ? MODELO_RECEITA : modeloAtestado(paciente.nome))
  const [data, setData] = useState(hoje())
  const [erro, setErro] = useState('')

  const emitir = async () => {
    const { data: salvo, error } = await supabase.from('prescricoes')
      .insert({ paciente_id: paciente.id, consulta_id: consultaId, tipo, conteudo: texto, data }).select().single()
    if (error) { setErro(error.message); return }
    imprimirDocumento(salvo as Prescricao, paciente, medico)
    onSalvo()
  }

  return (
    <div className="modal-fundo" onClick={onFechar}>
      <div className="modal card" onClick={e => e.stopPropagation()}>
        <div className="modal-cab"><h2>{tipo === 'receita' ? 'Emitir Receita' : 'Emitir Atestado'}</h2><button className="btn-icone" onClick={onFechar}><X /></button></div>
        <p className="sub">Paciente: <b>{paciente.nome}</b></p>
        <label>Data<input type="date" value={data} onChange={e => setData(e.target.value)} /></label>
        <label>{tipo === 'receita' ? 'Prescrição' : 'Texto do atestado'}
          <textarea rows={12} value={texto} onChange={e => setTexto(e.target.value)} className="mono" />
        </label>
        {erro && <p className="aviso erro">{erro}</p>}
        <div className="modal-rodape">
          <button className="btn" onClick={onFechar}>Cancelar</button>
          <button className="btn primario" onClick={emitir}><Printer size={18} /> Salvar e imprimir</button>
        </div>
      </div>
    </div>
  )
}
