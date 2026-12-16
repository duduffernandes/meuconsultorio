import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Bell, Calendar, ChevronDown, FileText, FlaskConical, FolderPlus, Home, LogOut, BarChart3,
  Search, Settings, Users, ClipboardList, Menu,
} from 'lucide-react'
import { useApp } from '../App'
import { fmtHora, iniciais, mascaraCPF, supabase, type Paciente } from '../lib'
import { LogoUtero, SilhuetaMulher } from './Arte'

const MENU = [
  { to: '/', label: 'Início', icon: Home, end: true },
  { to: '/pacientes', label: 'Pacientes', icon: Users },
  { to: '/agenda', label: 'Agenda', icon: Calendar },
  { to: '/prontuario', label: 'Prontuário', icon: FolderPlus },
  { to: '/exames', label: 'Exames', icon: FlaskConical },
  { to: '/receitas', label: 'Receitas', icon: FileText },
  { to: '/atestados', label: 'Atestados', icon: ClipboardList },
  { to: '/relatorios', label: 'Relatórios', icon: BarChart3 },
  { to: '/configuracoes', label: 'Configurações', icon: Settings },
]

export default function Layout() {
  const [aberto, setAberto] = useState(false)
  return (
    <div className="app">
      <aside className={`sidebar ${aberto ? 'aberto' : ''}`}>
        <div className="marca">
          <LogoUtero />
          <strong>MeuConsultório</strong>
          <span>Ginecologia</span>
        </div>
        <nav>
          {MENU.map(m => (
            <NavLink key={m.to} to={m.to} end={m.end} onClick={() => setAberto(false)}>
              <m.icon size={20} /> {m.label}
            </NavLink>
          ))}
        </nav>
        <div className="silhueta"><SilhuetaMulher /></div>
      </aside>
      {aberto && <div className="sombra" onClick={() => setAberto(false)} />}
      <div className="principal">
        <Topbar onMenu={() => setAberto(true)} />
        <main><Outlet /></main>
      </div>
    </div>
  )
}

function Topbar({ onMenu }: { onMenu: () => void }) {
  const { medico, session } = useApp()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [res, setRes] = useState<Paciente[]>([])
  const [menu, setMenu] = useState(false)
  const [notif, setNotif] = useState(false)
  const [avisos, setAvisos] = useState<{ texto: string; link: string }[]>([])
  const caixa = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const t = setTimeout(async () => {
      const termo = q.trim()
      if (termo.length < 2) { setRes([]); return }
      const digitos = termo.replace(/\D/g, '')
      let qb = supabase.from('pacientes').select('*').limit(8)
      qb = digitos.length >= 3 && !/[a-z]/i.test(termo)
        ? qb.ilike('cpf', `%${mascaraCPF(digitos)}%`)
        : qb.ilike('nome', `%${termo}%`)
      const { data } = await qb
      setRes((data as Paciente[]) || [])
    }, 250)
    return () => clearTimeout(t)
  }, [q])

  useEffect(() => {
    (async () => {
      const ini = new Date(); ini.setHours(0, 0, 0, 0)
      const fim = new Date(); fim.setHours(23, 59, 59, 999)
      const [ag, ex] = await Promise.all([
        supabase.from('agendamentos').select('*, pacientes(nome)').gte('data_hora', ini.toISOString()).lte('data_hora', fim.toISOString())
          .in('status', ['agendado', 'confirmado']).order('data_hora'),
        supabase.from('exames').select('id', { count: 'exact', head: true }).eq('status', 'solicitado'),
      ])
      const l: { texto: string; link: string }[] = []
      for (const a of ag.data || []) l.push({ texto: `${fmtHora(a.data_hora)} — ${a.pacientes?.nome ?? 'Sem paciente'} (${a.tipo})`, link: a.paciente_id ? `/prontuario/${a.paciente_id}` : '/agenda' })
      if (ex.count) l.push({ texto: `${ex.count} exame(s) aguardando resultado`, link: '/exames' })
      setAvisos(l)
    })()
  }, [])

  useEffect(() => {
    const f = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) { setRes([]); } }
    document.addEventListener('click', f); return () => document.removeEventListener('click', f)
  }, [])

  const nome = medico?.nome || session.user.email || ''
  return (
    <header className="topbar">
      <button className="btn-icone so-mobile" onClick={onMenu}><Menu /></button>
      <div className="busca" ref={caixa}>
        <Search size={20} />
        <input placeholder="Buscar paciente…" value={q} onChange={e => setQ(e.target.value)} />
        {res.length > 0 && (
          <ul className="dropdown">
            {res.map(p => (
              <li key={p.id} onClick={() => { setQ(''); setRes([]); nav(`/prontuario/${p.id}`) }}>
                <b>{p.nome}</b><small>{p.cpf || 'sem CPF'}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="top-dir">
        <div className="rel">
          <button className="btn-icone sino" onClick={() => setNotif(!notif)}>
            <Bell size={24} />{avisos.length > 0 && <span className="badge">{avisos.length}</span>}
          </button>
          {notif && (
            <ul className="dropdown dir">
              {avisos.length === 0 && <li className="vazio">Nenhuma notificação</li>}
              {avisos.map((a, i) => <li key={i} onClick={() => { setNotif(false); nav(a.link) }}>{a.texto}</li>)}
            </ul>
          )}
        </div>
        <div className="rel">
          <button className="medico" onClick={() => setMenu(!menu)}>
            <span className="avatar">{iniciais(nome || 'M')}</span>
            <span className="medico-txt"><b>{medico?.nome || 'Complete seu perfil'}</b><small>{medico?.crm ? `CRM ${medico.crm}` : session.user.email}</small></span>
            <ChevronDown size={18} />
          </button>
          {menu && (
            <ul className="dropdown dir">
              <li onClick={() => { setMenu(false); nav('/configuracoes') }}><Settings size={16} /> Meu perfil</li>
              <li onClick={() => supabase.auth.signOut()}><LogOut size={16} /> Sair</li>
            </ul>
          )}
        </div>
      </div>
    </header>
  )
}
