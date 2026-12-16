import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowLeft, Calendar, CheckCircle2, ClipboardList, Edit3, FileText, FlaskConical, HeartPulse,
  Mail, MoreVertical, Paperclip, Phone, Plus, Printer, Save, Stethoscope, UserRound, Camera, FilePlus2, Check,
  NotebookPen, History, Pill,
} from 'lucide-react'
import { useApp } from '../App'
import {
  CONDUTAS_PADRAO, EXAMES_PADRAO, LABORATORIAIS, MOTIVOS, esc, fmtData, fmtTamanho, hoje, idade, imprimir, iniciais,
  supabase, urlAssinada, type Anexo, type Antecedentes as TAnt, type Consulta, type Evolucao, type Exame,
  type Paciente, type Prescricao,
} from '../lib'
import PacienteForm from '../components/PacienteForm'
import EmitirDocumento from '../components/EmitirDocumento'
import { Utero } from '../components/Arte'
import { AbaAntecedentes, AbaEvolucoes, AbaExames, AbaPrescricoes } from './ProntuarioAbas'

type Aba = 'consulta' | 'exames' | 'antecedentes' | 'prescricoes' | 'evolucoes'
const novaConsulta = (paciente_id: string): Partial<Consulta> => ({
  paciente_id, data: hoje(), motivo: 'Rotina / Prevenção', queixa: '', anamnese: '', pa: '', imc: '', exame_fisico: '',
  exames_solicitados: [], exames_outros: '', conduta: [], conduta_outros: '', status: 'rascunho',
})

export default function Prontuario() {
  const { id } = useParams()
  if (!id) return <EscolherPaciente />
  return <ProntuarioPaciente key={id} id={id} />
}

function EscolherPaciente() {
  const nav = useNavigate()
  const [lista, setLista] = useState<Paciente[]>([])
  useEffect(() => {
    supabase.from('pacientes').select('*').eq('ativo', true).order('created_at', { ascending: false }).limit(30)
      .then(({ data }) => setLista((data as Paciente[]) || []))
  }, [])
  return (
    <div className="pagina">
      <div className="pagina-cab"><h1>Prontuário</h1></div>
      <div className="card">
        <p className="sub">Selecione uma paciente (ou use a busca no topo):</p>
        <div className="lista-pac">
          {lista.map(p => (
            <button key={p.id} className="pac-item" onClick={() => nav(`/prontuario/${p.id}`)}>
              <span className="avatar">{iniciais(p.nome)}</span><span><b>{p.nome}</b><small>{p.cpf || ''}</small></span>
            </button>
          ))}
          {lista.length === 0 && <p className="vazio">Nenhuma paciente cadastrada ainda.</p>}
        </div>
      </div>
    </div>
  )
}

function ProntuarioPaciente({ id }: { id: string }) {
  const nav = useNavigate()
  const { medico, session } = useApp()
  const [aba, setAba] = useState<Aba>('consulta')
  const [pac, setPac] = useState<Paciente | null>(null)
  const [foto, setFoto] = useState<string | null>(null)
  const [consultas, setConsultas] = useState<Consulta[]>([])
  const [exames, setExames] = useState<Exame[]>([])
  const [prescricoes, setPrescricoes] = useState<Prescricao[]>([])
  const [evolucoes, setEvolucoes] = useState<Evolucao[]>([])
  const [anexos, setAnexos] = useState<Anexo[]>([])
  const [ant, setAnt] = useState<TAnt | null>(null)
  const [c, setC] = useState<Partial<Consulta>>(novaConsulta(id))
  const [editarPac, setEditarPac] = useState(false)
  const [doc, setDoc] = useState<'receita' | 'atestado' | null>(null)
  const [msg, setMsg] = useState('')
  const [salvando, setSalvando] = useState(false)

  const carregar = async () => {
    const [p, cs, ex, pr, ev, an, at] = await Promise.all([
      supabase.from('pacientes').select('*').eq('id', id).single(),
      supabase.from('consultas').select('*').eq('paciente_id', id).order('data', { ascending: false }).order('created_at', { ascending: false }),
      supabase.from('exames').select('*').eq('paciente_id', id).order('data_solicitacao', { ascending: false }),
      supabase.from('prescricoes').select('*').eq('paciente_id', id).order('created_at', { ascending: false }),
      supabase.from('evolucoes').select('*').eq('paciente_id', id).order('data', { ascending: false }),
      supabase.from('anexos').select('*').eq('paciente_id', id).order('created_at', { ascending: false }),
      supabase.from('antecedentes').select('*').eq('paciente_id', id).maybeSingle(),
    ])
    const paciente = p.data as Paciente
    setPac(paciente)
    setConsultas((cs.data as Consulta[]) || [])
    setExames((ex.data as Exame[]) || [])
    setPrescricoes((pr.data as Prescricao[]) || [])
    setEvolucoes((ev.data as Evolucao[]) || [])
    setAnexos((an.data as Anexo[]) || [])
    setAnt((at.data as TAnt) || null)
    if (paciente?.foto_path) setFoto(await urlAssinada(paciente.foto_path))
    return (cs.data as Consulta[]) || []
  }

  useEffect(() => {
    carregar().then(cs => {
      const rasc = cs.find(x => x.status === 'rascunho')
      if (rasc) setC(rasc)
    })
  }, [id]) // eslint-disable-line

  const aviso = (t: string) => { setMsg(t); setTimeout(() => setMsg(''), 3000) }
  const finalizada = c.status === 'finalizada'

  const salvar = async (status: 'rascunho' | 'finalizada') => {
    setSalvando(true)
    const { id: cid, created_at: _x, ...dados } = c as Consulta
    const payload = { ...dados, paciente_id: id, status, updated_at: new Date().toISOString() }
    const r = cid
      ? await supabase.from('consultas').update(payload).eq('id', cid).select().single()
      : await supabase.from('consultas').insert(payload).select().single()
    if (r.error) { setSalvando(false); aviso('Erro: ' + r.error.message); return }
    const salva = r.data as Consulta
    if (status === 'finalizada') {
      const ja = new Set(exames.filter(e => e.consulta_id === salva.id).map(e => e.nome))
      const novos = [...salva.exames_solicitados, ...(salva.exames_outros ? salva.exames_outros.split(/[,;\n]/).map(s => s.trim()).filter(Boolean) : [])]
        .filter(n => !ja.has(n))
        .map(nome => ({ paciente_id: id, consulta_id: salva.id, nome, data_solicitacao: salva.data }))
      if (novos.length) await supabase.from('exames').insert(novos)
    }
    await carregar()
    setSalvando(false)
    if (status === 'finalizada') { setC(salva); aviso('Consulta finalizada!') }
    else { setC(salva); aviso('Rascunho salvo.') }
  }

  const iniciarNova = () => {
    if (consultas.some(x => x.status === 'rascunho' && x.id !== c.id)) {
      setC(consultas.find(x => x.status === 'rascunho')!); setAba('consulta'); return
    }
    setC(novaConsulta(id)); setAba('consulta')
  }

  const abrirConsulta = (x: Consulta) => { setC(x); setAba('consulta') }

  // ---------- Foto ----------
  const inputFoto = useRef<HTMLInputElement>(null)
  const enviarFoto = async (file: File) => {
    const path = `${session.user.id}/${id}/foto-${Date.now()}.${file.name.split('.').pop()}`
    const { error } = await supabase.storage.from('anexos').upload(path, file)
    if (error) return aviso('Erro ao enviar foto: ' + error.message)
    if (pac?.foto_path) await supabase.storage.from('anexos').remove([pac.foto_path])
    await supabase.from('pacientes').update({ foto_path: path }).eq('id', id)
    carregar()
  }

  // ---------- Impressão do prontuário ----------
  const imprimirProntuario = () => {
    if (!pac) return
    const li = (k: string, v?: string | number | null) => v || v === 0 ? `<b>${k}:</b> ${esc(String(v))}<br>` : ''
    const consultaHtml = (x: Partial<Consulta>) => `
      <h3>Consulta de ${fmtData(x.data)} ${x.status === 'rascunho' ? '(rascunho)' : ''}</h3>
      ${li('Motivo', x.motivo)}${li('Queixa principal', x.queixa)}
      ${x.anamnese ? `<b>Anamnese:</b><pre>${esc(x.anamnese)}</pre>` : ''}
      ${li('PA', x.pa)}${li('IMC', x.imc)}
      ${x.exame_fisico ? `<b>Exame físico:</b><pre>${esc(x.exame_fisico)}</pre>` : ''}
      ${x.exames_solicitados?.length || x.exames_outros ? `<b>Exames solicitados:</b> ${esc([...(x.exames_solicitados || []), x.exames_outros].filter(Boolean).join(', '))}<br>` : ''}
      ${x.conduta?.length || x.conduta_outros ? `<b>Conduta:</b><ul>${[...(x.conduta || []), x.conduta_outros].filter(Boolean).map(t => `<li>${esc(String(t))}</li>`).join('')}</ul>` : ''}`
    const html = `<h2>PRONTUÁRIO</h2>
      <h3>Identificação</h3>${li('Paciente', pac.nome)}${li('Idade', idade(pac.data_nascimento))}${li('Nascimento', pac.data_nascimento ? fmtData(pac.data_nascimento) : '')}
      ${li('CPF', pac.cpf)}${li('Telefone', pac.telefone)}${li('E-mail', pac.email)}${li('Convênio', pac.convenio)}${li('Alergias', pac.alergias)}
      ${ant ? `<h3>Antecedentes</h3>${li('Menarca', ant.menarca)}${li('Ciclo', ant.ciclo)}${li('DUM', ant.dum ? fmtData(ant.dum) : '')}
        ${li('G/P/A', `G${ant.gestacoes ?? 0} P${ant.partos ?? 0} A${ant.abortos ?? 0}`)}${li('Método contraceptivo', ant.metodo_contraceptivo)}
        ${li('Comorbidades', ant.comorbidades)}${li('Cirurgias', ant.cirurgias)}${li('Medicamentos', ant.medicamentos)}
        ${li('Histórico familiar', ant.historico_familiar)}${li('Hábitos', ant.habitos)}` : ''}
      ${consultaHtml(c)}
      ${consultas.filter(x => x.id !== c.id && x.status === 'finalizada').map(consultaHtml).join('')}
      ${exames.length ? `<h3>Exames</h3><ul>${exames.map(e => `<li>${esc(e.nome)} — solicitado em ${fmtData(e.data_solicitacao)}${e.resultado ? ` — resultado: ${esc(e.resultado)}` : ''}</li>`).join('')}</ul>` : ''}
      ${evolucoes.length ? `<h3>Evoluções</h3>${evolucoes.map(e => `<p><b>${fmtData(e.data)}</b><br><pre>${esc(e.texto)}</pre></p>`).join('')}` : ''}
      <div class="rod">Impresso em ${new Date().toLocaleString('pt-BR')}</div>`
    imprimir(`Prontuário - ${pac.nome}`, html, medico)
  }

  if (!pac) return <div className="carregando">Carregando prontuário…</div>

  const ultimaConsulta = consultas.find(x => x.status === 'finalizada')
  const ultimoExame = exames[0]
  const setCampo = <K extends keyof Consulta>(k: K, v: Consulta[K]) => setC(prev => ({ ...prev, [k]: v }))
  const toggle = (k: 'exames_solicitados' | 'conduta', v: string) => {
    const atual = (c[k] || []) as string[]
    setCampo(k, atual.includes(v) ? atual.filter(x => x !== v) : [...atual, v])
  }

  return (
    <div className="prontuario">
      {/* ----- Coluna da paciente ----- */}
      <aside className="pac-card">
        <div className="foto" onClick={() => inputFoto.current?.click()} title="Alterar foto">
          {foto ? <img src={foto} alt="" /> : <UserRound size={90} strokeWidth={1.2} />}
          <span className="foto-cam"><Camera size={16} /></span>
          <input ref={inputFoto} type="file" accept="image/*" hidden onChange={e => e.target.files?.[0] && enviarFoto(e.target.files[0])} />
        </div>
        <h2>{pac.nome}</h2>
        <p className="sub">{idade(pac.data_nascimento) != null ? `${idade(pac.data_nascimento)} anos • ` : ''}CPF: {pac.cpf || '—'}</p>
        <span className={`pill ${pac.ativo ? 'verde' : 'cinza'}`}>{pac.ativo && <CheckCircle2 size={16} />} Paciente {pac.ativo ? 'Ativa' : 'Inativa'}</span>
        <div className="contato">
          <p><Phone size={18} /> {pac.telefone || '—'}</p>
          <p><Mail size={18} /> {pac.email || '—'}</p>
        </div>
        <button className="btn pequeno" onClick={() => setEditarPac(true)}><Edit3 size={14} /> Editar dados</button>
        <hr />
        <h3>Histórico Rápido</h3>
        <div className="hist">
          <Calendar size={22} className="azul" /><div><b>Última consulta</b><span>{fmtData(ultimaConsulta?.data)}</span></div>
          <FlaskConical size={22} className="azul" /><div><b>Último exame</b><span>{ultimoExame ? `${ultimoExame.nome.split(' (')[0]} – ${fmtData(ultimoExame.data_solicitacao).slice(3)}` : '—'}</span></div>
          <AlertTriangle size={22} className="vermelho" /><div><b>Alergias</b><span>{pac.alergias || 'Nega'}</span></div>
        </div>
      </aside>

      {/* ----- Abas ----- */}
      <section className="pront-centro">
        <div className="abas">
          {([
            ['consulta', 'Consulta', FileText], ['exames', 'Exames', FileText], ['antecedentes', 'Antecedentes', UserRound],
            ['prescricoes', 'Prescrições', ClipboardList], ['evolucoes', 'Evoluções', History],
          ] as const).map(([k, l, I]) => (
            <button key={k} className={aba === k ? 'ativa' : ''} onClick={() => setAba(k)}><I size={20} /> {l}</button>
          ))}
        </div>

        <div className="aba-corpo">
          {aba === 'consulta' && (
            <div className="consulta-grid">
              <div className="consulta-form">
                {finalizada && (
                  <div className="faixa">Consulta finalizada em {fmtData(c.data)} — somente leitura.
                    <button className="btn pequeno primario" onClick={iniciarNova}><Plus size={14} /> Nova consulta</button></div>
                )}
                {!finalizada && c.id && <div className="faixa leve">Rascunho salvo — continue editando e finalize quando terminar.</div>}

                <fieldset disabled={finalizada}>
                  <h3 className="sec"><Stethoscope size={24} /> Dados da Consulta</h3>
                  <div className="grade3">
                    <label>Data da Consulta<input type="date" value={c.data || ''} onChange={e => setCampo('data', e.target.value)} /></label>
                    <label>Motivo da Consulta
                      <select value={c.motivo || ''} onChange={e => setCampo('motivo', e.target.value)}>{MOTIVOS.map(m => <option key={m}>{m}</option>)}</select>
                    </label>
                    <label>Queixa Principal<input value={c.queixa || ''} onChange={e => setCampo('queixa', e.target.value)} placeholder="Check-up ginecológico" /></label>
                  </div>

                  <h3 className="sec"><NotebookPen size={22} /> Anamnese</h3>
                  <textarea rows={4} value={c.anamnese || ''} onChange={e => setCampo('anamnese', e.target.value)}
                    placeholder="Paciente refere menstruação regular, sem queixas atuais…" />

                  <h3 className="sec"><HeartPulse size={22} /> Exame Físico</h3>
                  <div className="caixa">
                    <div className="linha-pa">
                      <label>PA <input value={c.pa || ''} onChange={e => setCampo('pa', e.target.value)} placeholder="120/80" /> mmHg</label>
                      <label>IMC <input value={c.imc || ''} onChange={e => setCampo('imc', e.target.value)} placeholder="24,8" /> kg/m²</label>
                    </div>
                    <textarea rows={2} value={c.exame_fisico || ''} onChange={e => setCampo('exame_fisico', e.target.value)}
                      placeholder="Exame ginecológico: colo íntegro, sem lesões aparentes." />
                  </div>

                  <h3 className="sec"><FlaskConical size={22} /> Exames Solicitados</h3>
                  <div className="caixa exames-sol">
                    <div>
                      {EXAMES_PADRAO.map(e => (
                        <label key={e} className="check"><input type="checkbox" checked={c.exames_solicitados?.includes(e) || false} onChange={() => toggle('exames_solicitados', e)} /> {e}</label>
                      ))}
                    </div>
                    <div>
                      <SeletorLab selecionados={c.exames_solicitados || []} onToggle={v => toggle('exames_solicitados', v)} />
                      <input className="mt" value={c.exames_outros || ''} onChange={e => setCampo('exames_outros', e.target.value)} placeholder="Outros exames (separe por vírgula)" />
                    </div>
                  </div>

                  <h3 className="sec"><ClipboardList size={22} /> Conduta / Plano</h3>
                  <div className="caixa">
                    {CONDUTAS_PADRAO.map(e => (
                      <label key={e} className="check"><input type="checkbox" checked={c.conduta?.includes(e) || false} onChange={() => toggle('conduta', e)} /> {e}</label>
                    ))}
                    <textarea rows={2} className="mt" value={c.conduta_outros || ''} onChange={e => setCampo('conduta_outros', e.target.value)} placeholder="Outras orientações / plano terapêutico" />
                  </div>
                </fieldset>
              </div>

              <div className="consulta-lateral">
                <div className="card-arte"><Utero /><p>Cuidando da saúde<br />em todas as fases da vida</p><svg viewBox="0 0 160 20" width="150"><path d="M2 14 C40 4 80 22 120 12 L128 10" stroke="#9a2b4f" fill="none" /><path d="M134 6c3-4 9-1 6 4l-6 6-6-6c-3-5 3-8 6-4z" stroke="#9a2b4f" fill="none" /></svg></div>
                <Anexos pacienteId={id} consultaId={c.id} anexos={anexos} onMudou={carregar} />
                <div className="card lateral">
                  <h4><Pill size={22} /> Prescrições e Orientações</h4>
                  <button className="btn primario largo" onClick={() => setDoc('receita')}><Printer size={18} /> Emitir Receita</button>
                  <button className="btn largo" onClick={() => setDoc('atestado')}><FileText size={18} /> Emitir Atestado</button>
                </div>
              </div>
            </div>
          )}
          {aba === 'exames' && <AbaExames pacienteId={id} exames={exames} onMudou={carregar} />}
          {aba === 'antecedentes' && <AbaAntecedentes pacienteId={id} ant={ant} onSalvo={carregar} />}
          {aba === 'prescricoes' && <AbaPrescricoes paciente={pac} lista={prescricoes} onMudou={carregar} onNova={setDoc} />}
          {aba === 'evolucoes' && <AbaEvolucoes pacienteId={id} consultas={consultas} evolucoes={evolucoes} onAbrir={abrirConsulta} onMudou={carregar} onNovaConsulta={iniciarNova} />}
        </div>
      </section>

      {/* ----- Rodapé ----- */}
      <footer className="pront-rodape">
        <button className="btn" onClick={() => nav(-1)}><ArrowLeft size={20} /> Voltar</button>
        <div className="espaco" />
        {msg && <span className="toast">{msg}</span>}
        <button className="btn" disabled={salvando || finalizada} onClick={() => salvar('rascunho')}><Save size={18} /> Salvar Rascunho</button>
        <button className="btn" onClick={imprimirProntuario}><Printer size={18} /> Imprimir Prontuário</button>
        <button className="btn verde" disabled={salvando || finalizada} onClick={() => { if (confirm('Finalizar a consulta? Depois ela ficará somente para leitura.')) salvar('finalizada') }}>
          <Check size={20} /> Finalizar Consulta
        </button>
      </footer>

      {editarPac && <PacienteForm paciente={pac} onFechar={() => setEditarPac(false)} onSalvo={() => { setEditarPac(false); carregar() }} />}
      {doc && <EmitirDocumento tipo={doc} paciente={pac} consultaId={c.id ?? null} onFechar={() => setDoc(null)} onSalvo={() => { setDoc(null); carregar() }} />}
    </div>
  )
}

function SeletorLab({ selecionados, onToggle }: { selecionados: string[]; onToggle: (v: string) => void }) {
  const marcados = LABORATORIAIS.filter(l => selecionados.includes(l))
  const [aberto, setAberto] = useState(false)
  const [ativo, setAtivo] = useState(marcados.length > 0)
  return (
    <div className="rel">
      <label className="check"><input type="checkbox" checked={ativo || marcados.length > 0} onChange={e => { setAtivo(e.target.checked); if (!e.target.checked) marcados.forEach(onToggle) }} /> Exames laboratoriais</label>
      <button type="button" className="seletor" disabled={!(ativo || marcados.length > 0)} onClick={() => setAberto(!aberto)}>
        {marcados.length ? marcados.join(', ') : 'Selecionar exames…'}
      </button>
      {aberto && (
        <div className="dropdown pop" onMouseLeave={() => setAberto(false)}>
          {LABORATORIAIS.map(l => (
            <label key={l} className="check"><input type="checkbox" checked={selecionados.includes(l)} onChange={() => onToggle(l)} /> {l}</label>
          ))}
        </div>
      )}
    </div>
  )
}

function Anexos({ pacienteId, consultaId, anexos, onMudou }: { pacienteId: string; consultaId?: string; anexos: Anexo[]; onMudou: () => void }) {
  const { session } = useApp()
  const input = useRef<HTMLInputElement>(null)
  const [menu, setMenu] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [miniaturas, setMiniaturas] = useState<Record<string, string>>({})

  useEffect(() => {
    anexos.filter(a => a.mime?.startsWith('image/') && !miniaturas[a.id]).forEach(async a => {
      const u = await urlAssinada(a.path)
      if (u) setMiniaturas(m => ({ ...m, [a.id]: u }))
    })
  }, [anexos]) // eslint-disable-line

  const enviar = async (files: FileList) => {
    setEnviando(true)
    for (const file of Array.from(files)) {
      const limpo = file.name.normalize('NFD').replace(/[^\w.-]/g, '_')
      const path = `${session.user.id}/${pacienteId}/${Date.now()}-${limpo}`
      const { error } = await supabase.storage.from('anexos').upload(path, file)
      if (error) { alert('Erro ao enviar ' + file.name + ': ' + error.message); continue }
      await supabase.from('anexos').insert({ paciente_id: pacienteId, consulta_id: consultaId ?? null, nome: file.name, path, tamanho: file.size, mime: file.type })
    }
    setEnviando(false); onMudou()
  }
  const abrir = async (a: Anexo) => { const u = await urlAssinada(a.path); if (u) window.open(u, '_blank') }
  const excluir = async (a: Anexo) => {
    if (!confirm(`Excluir ${a.nome}?`)) return
    await supabase.storage.from('anexos').remove([a.path])
    await supabase.from('anexos').delete().eq('id', a.id)
    onMudou()
  }

  return (
    <div className="card lateral">
      <div className="anexos-cab">
        <h4><Paperclip size={20} /> Anexos</h4>
        <button className="btn primario pequeno" onClick={() => input.current?.click()} disabled={enviando}><Plus size={16} /> {enviando ? 'Enviando…' : 'Adicionar'}</button>
        <input ref={input} type="file" multiple hidden onChange={e => { if (e.target.files?.length) enviar(e.target.files); e.target.value = '' }} />
      </div>
      {anexos.length === 0 && <p className="vazio">Nenhum anexo.</p>}
      <ul className="anexos">
        {anexos.map(a => (
          <li key={a.id}>
            <span className="anexo-ico" onClick={() => abrir(a)}>{miniaturas[a.id] ? <img src={miniaturas[a.id]} alt="" /> : <FilePlus2 size={26} />}</span>
            <span className="anexo-nome" onClick={() => abrir(a)}>{a.nome}<small>({fmtTamanho(a.tamanho)})</small></span>
            <span className="rel">
              <button className="btn-icone" onClick={() => setMenu(menu === a.id ? null : a.id)}><MoreVertical size={18} /></button>
              {menu === a.id && (
                <ul className="dropdown dir" onMouseLeave={() => setMenu(null)}>
                  <li onClick={() => { setMenu(null); abrir(a) }}>Abrir / baixar</li>
                  <li className="perigo" onClick={() => { setMenu(null); excluir(a) }}>Excluir</li>
                </ul>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
