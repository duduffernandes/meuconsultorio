import { useState } from 'react'
import { supabase } from '../lib'
import { LogoUtero } from '../components/Arte'

export default function Login() {
  const [modo, setModo] = useState<'entrar' | 'cadastrar' | 'recuperar'>('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState('')
  const [msg, setMsg] = useState('')
  const [carregando, setCarregando] = useState(false)

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(''); setCarregando(true)
    try {
      if (modo === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
        if (error) setMsg('E-mail ou senha inválidos.')
      } else if (modo === 'cadastrar') {
        const { data, error } = await supabase.auth.signUp({ email, password: senha, options: { data: { nome }, emailRedirectTo: window.location.href.split('#')[0] } })
        if (error) setMsg(error.message)
        else if (!data.session) setMsg('Cadastro feito! Confirme pelo link enviado ao seu e-mail.')
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.href.split('#')[0] })
        setMsg(error ? error.message : 'Se o e-mail existir, você receberá um link para redefinir a senha.')
      }
    } finally { setCarregando(false) }
  }

  return (
    <div className="login-wrap">
      <form className="card login-card" onSubmit={enviar}>
        <div className="login-marca"><LogoUtero /><h1>MeuConsultório</h1><span>Ginecologia</span></div>
        {modo === 'cadastrar' && (
          <label>Nome completo<input value={nome} onChange={e => setNome(e.target.value)} placeholder="Dr(a). Nome Sobrenome" required /></label>
        )}
        <label>E-mail<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
        {modo !== 'recuperar' && (
          <label>Senha<input type="password" value={senha} onChange={e => setSenha(e.target.value)} minLength={6} required /></label>
        )}
        {msg && <p className="aviso">{msg}</p>}
        <button className="btn primario grande" disabled={carregando}>
          {modo === 'entrar' ? 'Entrar' : modo === 'cadastrar' ? 'Criar conta' : 'Enviar link'}
        </button>
        <div className="login-links">
          {modo !== 'entrar' && <a onClick={() => setModo('entrar')}>Já tenho conta</a>}
          {modo !== 'cadastrar' && <a onClick={() => setModo('cadastrar')}>Criar conta</a>}
          {modo !== 'recuperar' && <a onClick={() => setModo('recuperar')}>Esqueci a senha</a>}
        </div>
      </form>
    </div>
  )
}
