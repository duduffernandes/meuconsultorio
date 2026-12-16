import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import { useApp } from '../App'
import { mascaraTel, supabase } from '../lib'

export default function Configuracoes() {
  const { medico, recarregarMedico, session } = useApp()
  const [f, setF] = useState({ nome: '', crm: '', especialidade: '', endereco: '', telefone: '' })
  const [msg, setMsg] = useState('')
  const [senha, setSenha] = useState('')

  useEffect(() => {
    if (medico) setF({ nome: medico.nome || '', crm: medico.crm || '', especialidade: medico.especialidade || '', endereco: medico.endereco || '', telefone: medico.telefone || '' })
  }, [medico])

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.from('medicos').upsert({ id: session.user.id, ...f })
    setMsg(error ? 'Erro: ' + error.message : 'Perfil atualizado.')
    if (!error) recarregarMedico()
  }
  const trocarSenha = async () => {
    if (senha.length < 6) return setMsg('A senha precisa ter ao menos 6 caracteres.')
    const { error } = await supabase.auth.updateUser({ password: senha })
    setMsg(error ? 'Erro: ' + error.message : 'Senha alterada.'); setSenha('')
  }

  return (
    <div className="pagina">
      <div className="pagina-cab"><h1>Configurações</h1></div>
      <form className="card" onSubmit={salvar}>
        <h3>Perfil profissional (aparece nas receitas, atestados e prontuários impressos)</h3>
        <div className="grade2">
          <label>Nome<input value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} placeholder="Dr(a). Nome Sobrenome" /></label>
          <label>CRM<input value={f.crm} onChange={e => setF({ ...f, crm: e.target.value })} placeholder="00000/UF" /></label>
          <label>Especialidade<input value={f.especialidade} onChange={e => setF({ ...f, especialidade: e.target.value })} /></label>
          <label>Telefone do consultório<input value={f.telefone} onChange={e => setF({ ...f, telefone: mascaraTel(e.target.value) })} /></label>
          <label className="col2">Endereço do consultório<input value={f.endereco} onChange={e => setF({ ...f, endereco: e.target.value })} /></label>
        </div>
        <div className="linha-fim"><button className="btn primario"><Save size={18} /> Salvar perfil</button></div>
      </form>
      <div className="card">
        <h3>Segurança</h3>
        <p className="sub">Conectado como {session.user.email}</p>
        <div className="linha-add">
          <input type="password" value={senha} onChange={e => setSenha(e.target.value)} placeholder="Nova senha" />
          <button className="btn" onClick={trocarSenha}>Alterar senha</button>
        </div>
      </div>
      {msg && <p className="toast fixo">{msg}</p>}
    </div>
  )
}
