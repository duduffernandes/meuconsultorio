import { useState } from 'react'
import { X } from 'lucide-react'
import { mascaraCPF, mascaraTel, supabase, type Paciente } from '../lib'

type Props = { paciente?: Paciente | null; onFechar: () => void; onSalvo: (p: Paciente) => void }

export default function PacienteForm({ paciente, onFechar, onSalvo }: Props) {
  const [f, setF] = useState({
    nome: paciente?.nome ?? '', cpf: paciente?.cpf ?? '', data_nascimento: paciente?.data_nascimento ?? '',
    telefone: paciente?.telefone ?? '', email: paciente?.email ?? '', endereco: paciente?.endereco ?? '',
    convenio: paciente?.convenio ?? '', alergias: paciente?.alergias ?? 'Nega', ativo: paciente?.ativo ?? true,
  })
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const set = (k: keyof typeof f, v: string | boolean) => setF({ ...f, [k]: v })

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault(); setSalvando(true); setErro('')
    const dados = { ...f, data_nascimento: f.data_nascimento || null }
    const q = paciente
      ? supabase.from('pacientes').update(dados).eq('id', paciente.id).select().single()
      : supabase.from('pacientes').insert(dados).select().single()
    const { data, error } = await q
    setSalvando(false)
    if (error) setErro(error.message)
    else onSalvo(data as Paciente)
  }

  return (
    <div className="modal-fundo" onClick={onFechar}>
      <form className="modal card" onClick={e => e.stopPropagation()} onSubmit={salvar}>
        <div className="modal-cab"><h2>{paciente ? 'Editar paciente' : 'Nova paciente'}</h2><button type="button" className="btn-icone" onClick={onFechar}><X /></button></div>
        <div className="grade2">
          <label className="col2">Nome completo *<input value={f.nome} onChange={e => set('nome', e.target.value)} required /></label>
          <label>CPF<input value={f.cpf} onChange={e => set('cpf', mascaraCPF(e.target.value))} placeholder="000.000.000-00" /></label>
          <label>Data de nascimento<input type="date" value={f.data_nascimento} onChange={e => set('data_nascimento', e.target.value)} /></label>
          <label>Telefone<input value={f.telefone} onChange={e => set('telefone', mascaraTel(e.target.value))} placeholder="(00) 00000-0000" /></label>
          <label>E-mail<input type="email" value={f.email} onChange={e => set('email', e.target.value)} /></label>
          <label className="col2">Endereço<input value={f.endereco} onChange={e => set('endereco', e.target.value)} /></label>
          <label>Convênio<input value={f.convenio} onChange={e => set('convenio', e.target.value)} placeholder="Particular" /></label>
          <label>Alergias<input value={f.alergias} onChange={e => set('alergias', e.target.value)} /></label>
          <label className="check col2"><input type="checkbox" checked={f.ativo} onChange={e => set('ativo', e.target.checked)} /> Paciente ativa</label>
        </div>
        {erro && <p className="aviso erro">{erro}</p>}
        <div className="modal-rodape">
          <button type="button" className="btn" onClick={onFechar}>Cancelar</button>
          <button className="btn primario" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </div>
  )
}
