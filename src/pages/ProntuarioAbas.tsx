import { useState } from 'react'
import { Plus, Printer, Trash2, Save, Stethoscope, NotebookPen } from 'lucide-react'
import { useApp } from '../App'
import { fmtData, hoje, supabase, type Antecedentes, type Consulta, type Evolucao, type Exame, type Paciente, type Prescricao } from '../lib'
import { imprimirDocumento } from '../components/EmitirDocumento'

// ---------------- Exames ----------------
export function AbaExames({ pacienteId, exames, onMudou }: { pacienteId: string; exames: Exame[]; onMudou: () => void }) {
  const [novo, setNovo] = useState('')
  const [editando, setEditando] = useState<Exame | null>(null)

  const adicionar = async () => {
    if (!novo.trim()) return
    await supabase.from('exames').insert({ paciente_id: pacienteId, nome: novo.trim() })
    setNovo(''); onMudou()
  }
  const salvarResultado = async () => {
    if (!editando) return
    await supabase.from('exames').update({
      resultado: editando.resultado, data_resultado: editando.data_resultado || hoje(),
      status: editando.resultado ? 'realizado' : 'solicitado',
    }).eq('id', editando.id)
    setEditando(null); onMudou()
  }
  const excluir = async (e: Exame) => { if (confirm(`Excluir o exame ${e.nome}?`)) { await supabase.from('exames').delete().eq('id', e.id); onMudou() } }

  return (
    <div className="aba-simples">
      <div className="linha-add">
        <input value={novo} onChange={e => setNovo(e.target.value)} placeholder="Solicitar novo exame…" onKeyDown={e => e.key === 'Enter' && adicionar()} />
        <button className="btn primario" onClick={adicionar}><Plus size={18} /> Adicionar</button>
      </div>
      <table className="tabela">
        <thead><tr><th>Exame</th><th>Solicitado</th><th>Status</th><th>Resultado</th><th></th></tr></thead>
        <tbody>
          {exames.map(e => editando?.id === e.id ? (
            <tr key={e.id} className="editando">
              <td>{e.nome}</td><td>{fmtData(e.data_solicitacao)}</td>
              <td><input type="date" value={editando.data_resultado || hoje()} onChange={x => setEditando({ ...editando, data_resultado: x.target.value })} /></td>
              <td><textarea rows={2} value={editando.resultado || ''} onChange={x => setEditando({ ...editando, resultado: x.target.value })} placeholder="Descreva o resultado" /></td>
              <td className="acoes"><button className="btn primario pequeno" onClick={salvarResultado}><Save size={14} /></button><button className="btn pequeno" onClick={() => setEditando(null)}>×</button></td>
            </tr>
          ) : (
            <tr key={e.id}>
              <td><b>{e.nome}</b></td><td>{fmtData(e.data_solicitacao)}</td>
              <td><span className={`pill ${e.status === 'realizado' ? 'verde' : 'amarelo'}`}>{e.status === 'realizado' ? `Realizado ${fmtData(e.data_resultado)}` : 'Aguardando'}</span></td>
              <td className="quebra">{e.resultado || '—'}</td>
              <td className="acoes"><button className="btn pequeno" onClick={() => setEditando(e)}>Resultado</button><button className="btn-icone" onClick={() => excluir(e)}><Trash2 size={16} /></button></td>
            </tr>
          ))}
          {exames.length === 0 && <tr><td colSpan={5} className="vazio">Nenhum exame registrado.</td></tr>}
        </tbody>
      </table>
    </div>
  )
}

// ---------------- Antecedentes ----------------
export function AbaAntecedentes({ pacienteId, ant, onSalvo }: { pacienteId: string; ant: Antecedentes | null; onSalvo: () => void }) {
  const [f, setF] = useState<Partial<Antecedentes>>(ant ?? { gestacoes: 0, partos: 0, abortos: 0 })
  const [msg, setMsg] = useState('')
  const s = (k: keyof Antecedentes) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.type === 'number' ? Number(e.target.value) : e.target.value })
  const salvar = async () => {
    const { error } = await supabase.from('antecedentes').upsert({ ...f, dum: f.dum || null, paciente_id: pacienteId, updated_at: new Date().toISOString() })
    setMsg(error ? 'Erro: ' + error.message : 'Antecedentes salvos.')
    if (!error) onSalvo()
    setTimeout(() => setMsg(''), 3000)
  }
  return (
    <div className="aba-simples">
      <h3 className="sec">Antecedentes ginecológicos e obstétricos</h3>
      <div className="grade3">
        <label>Menarca (idade)<input value={f.menarca || ''} onChange={s('menarca')} /></label>
        <label>Ciclo menstrual<input value={f.ciclo || ''} onChange={s('ciclo')} placeholder="Regular, 28/5 dias" /></label>
        <label>DUM<input type="date" value={f.dum || ''} onChange={s('dum')} /></label>
        <label>Gestações (G)<input type="number" min={0} value={f.gestacoes ?? 0} onChange={s('gestacoes')} /></label>
        <label>Partos (P)<input type="number" min={0} value={f.partos ?? 0} onChange={s('partos')} /></label>
        <label>Abortos (A)<input type="number" min={0} value={f.abortos ?? 0} onChange={s('abortos')} /></label>
        <label className="col3">Método contraceptivo<input value={f.metodo_contraceptivo || ''} onChange={s('metodo_contraceptivo')} placeholder="DIU, ACO, preservativo…" /></label>
      </div>
      <h3 className="sec">Antecedentes pessoais e familiares</h3>
      <div className="grade2">
        <label>Comorbidades<textarea rows={2} value={f.comorbidades || ''} onChange={s('comorbidades')} /></label>
        <label>Cirurgias prévias<textarea rows={2} value={f.cirurgias || ''} onChange={s('cirurgias')} /></label>
        <label>Medicamentos em uso<textarea rows={2} value={f.medicamentos || ''} onChange={s('medicamentos')} /></label>
        <label>Histórico familiar<textarea rows={2} value={f.historico_familiar || ''} onChange={s('historico_familiar')} placeholder="Câncer de mama/ovário, diabetes…" /></label>
        <label className="col2">Hábitos de vida<textarea rows={2} value={f.habitos || ''} onChange={s('habitos')} placeholder="Tabagismo, etilismo, atividade física…" /></label>
      </div>
      <div className="linha-fim">{msg && <span className="toast">{msg}</span>}<button className="btn primario" onClick={salvar}><Save size={18} /> Salvar antecedentes</button></div>
    </div>
  )
}

// ---------------- Prescrições ----------------
export function AbaPrescricoes({ paciente, lista, onMudou, onNova }: {
  paciente: Paciente; lista: Prescricao[]; onMudou: () => void; onNova: (t: 'receita' | 'atestado') => void
}) {
  const { medico } = useApp()
  const excluir = async (p: Prescricao) => { if (confirm('Excluir este documento?')) { await supabase.from('prescricoes').delete().eq('id', p.id); onMudou() } }
  return (
    <div className="aba-simples">
      <div className="linha-fim inicio">
        <button className="btn primario" onClick={() => onNova('receita')}><Plus size={18} /> Nova receita</button>
        <button className="btn" onClick={() => onNova('atestado')}><Plus size={18} /> Novo atestado</button>
      </div>
      <ul className="docs">
        {lista.map(p => (
          <li key={p.id} className="card">
            <div className="doc-cab">
              <span className={`pill ${p.tipo === 'receita' ? 'azul' : 'rosa'}`}>{p.tipo === 'receita' ? 'Receita' : 'Atestado'}</span>
              <b>{fmtData(p.data)}</b><span className="espaco" />
              <button className="btn pequeno" onClick={() => imprimirDocumento(p, paciente, medico)}><Printer size={14} /> Reimprimir</button>
              <button className="btn-icone" onClick={() => excluir(p)}><Trash2 size={16} /></button>
            </div>
            <pre>{p.conteudo}</pre>
          </li>
        ))}
        {lista.length === 0 && <p className="vazio">Nenhuma receita ou atestado emitido.</p>}
      </ul>
    </div>
  )
}

// ---------------- Evoluções ----------------
export function AbaEvolucoes({ pacienteId, consultas, evolucoes, onAbrir, onMudou, onNovaConsulta }: {
  pacienteId: string; consultas: Consulta[]; evolucoes: Evolucao[]; onAbrir: (c: Consulta) => void; onMudou: () => void; onNovaConsulta: () => void
}) {
  const [texto, setTexto] = useState('')
  const [data, setData] = useState(hoje())
  const add = async () => {
    if (!texto.trim()) return
    await supabase.from('evolucoes').insert({ paciente_id: pacienteId, texto, data })
    setTexto(''); onMudou()
  }
  const excluir = async (e: Evolucao) => { if (confirm('Excluir esta evolução?')) { await supabase.from('evolucoes').delete().eq('id', e.id); onMudou() } }

  type Item = { tipo: 'c'; data: string; c: Consulta } | { tipo: 'e'; data: string; e: Evolucao }
  const itens: Item[] = [
    ...consultas.map(c => ({ tipo: 'c' as const, data: c.data, c })),
    ...evolucoes.map(e => ({ tipo: 'e' as const, data: e.data, e })),
  ].sort((a, b) => b.data.localeCompare(a.data))

  return (
    <div className="aba-simples">
      <div className="caixa">
        <div className="linha-add">
          <input type="date" value={data} onChange={e => setData(e.target.value)} style={{ maxWidth: 170 }} />
          <span className="espaco" />
          <button className="btn" onClick={onNovaConsulta}><Stethoscope size={16} /> Nova consulta</button>
        </div>
        <textarea rows={3} value={texto} onChange={e => setTexto(e.target.value)} placeholder="Registrar evolução / nota clínica (retorno, contato telefônico, intercorrência…)" />
        <div className="linha-fim"><button className="btn primario" onClick={add}><Plus size={18} /> Registrar evolução</button></div>
      </div>
      <ul className="timeline">
        {itens.map(i => i.tipo === 'c' ? (
          <li key={'c' + i.c.id} onClick={() => onAbrir(i.c)} className="clicavel">
            <span className="tl-data">{fmtData(i.data)}</span>
            <div><b><Stethoscope size={16} /> Consulta — {i.c.motivo}</b> <span className={`pill ${i.c.status === 'finalizada' ? 'verde' : 'amarelo'}`}>{i.c.status}</span>
              <p>{i.c.queixa}{i.c.anamnese ? ' · ' + i.c.anamnese.slice(0, 160) : ''}</p></div>
          </li>
        ) : (
          <li key={'e' + i.e.id}>
            <span className="tl-data">{fmtData(i.data)}</span>
            <div><b><NotebookPen size={16} /> Evolução</b> <button className="btn-icone" onClick={() => excluir(i.e)}><Trash2 size={14} /></button><pre>{i.e.texto}</pre></div>
          </li>
        ))}
        {itens.length === 0 && <p className="vazio">Nenhum registro ainda.</p>}
      </ul>
    </div>
  )
}
