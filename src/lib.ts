import { createClient } from '@supabase/supabase-js'

// Dados públicos do projeto Supabase (a chave "publishable" pode ficar no site:
// a proteção dos dados vem do login + Row Level Security).
// Podem ser trocados pelas variáveis VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://xyjbwdwaeeiletnirxki.supabase.co'
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || 'sb_publishable_0_bGyaq3zG2Yj7Q9gvblKA_Wn2_twbv'

export const configurado = Boolean(url && key)
export const supabase = createClient(url || 'https://exemplo.supabase.co', key || 'chave')

// ---------- Tipos ----------
export type Medico = { id: string; nome: string; crm: string; especialidade: string; endereco: string | null; telefone: string | null }
export type Paciente = {
  id: string; nome: string; cpf: string | null; data_nascimento: string | null; telefone: string | null
  email: string | null; endereco: string | null; convenio: string | null; alergias: string | null; ativo: boolean
  foto_path: string | null; created_at: string
}
export type Consulta = {
  id: string; paciente_id: string; data: string; motivo: string | null; queixa: string | null; anamnese: string | null
  pa: string | null; imc: string | null; exame_fisico: string | null; exames_solicitados: string[]; exames_outros: string | null
  conduta: string[]; conduta_outros: string | null; status: 'rascunho' | 'finalizada'; created_at: string
}
export type Exame = {
  id: string; paciente_id: string; consulta_id: string | null; nome: string; data_solicitacao: string
  data_resultado: string | null; resultado: string | null; status: 'solicitado' | 'realizado'
}
export type Prescricao = { id: string; paciente_id: string; consulta_id: string | null; tipo: 'receita' | 'atestado'; conteudo: string; data: string }
export type Evolucao = { id: string; paciente_id: string; data: string; texto: string }
export type Anexo = { id: string; paciente_id: string; nome: string; path: string; tamanho: number | null; mime: string | null; created_at: string }
export type Antecedentes = {
  paciente_id: string; menarca: string | null; ciclo: string | null; dum: string | null; gestacoes: number | null
  partos: number | null; abortos: number | null; metodo_contraceptivo: string | null; comorbidades: string | null
  cirurgias: string | null; medicamentos: string | null; historico_familiar: string | null; habitos: string | null
}
export type Agendamento = {
  id: string; paciente_id: string | null; data_hora: string; duracao_min: number; tipo: string | null
  status: 'agendado' | 'confirmado' | 'atendido' | 'faltou' | 'cancelado'; observacao: string | null
  pacientes?: { nome: string } | null
}

// ---------- Utilidades ----------
export const hoje = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
export const fmtData = (s?: string | null) => {
  if (!s) return '—'
  const [y, m, d] = s.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}
export const fmtHora = (s: string) => new Date(s).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
export const idade = (nasc?: string | null) => {
  if (!nasc) return null
  const n = new Date(nasc + 'T00:00:00'), h = new Date()
  let a = h.getFullYear() - n.getFullYear()
  if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) a--
  return a
}
export const fmtTamanho = (b?: number | null) => {
  if (!b) return ''
  if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`
  return `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
}
export const mascaraCPF = (v: string) =>
  v.replace(/\D/g, '').slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
export const mascaraTel = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 10) return d.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2')
  return d.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2')
}
export const iniciais = (nome: string) =>
  nome.split(' ').filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('')

export const EXAMES_PADRAO = ['Papanicolau (colpocitologia)', 'USG transvaginal', 'Mamografia', 'USG de mamas', 'Colposcopia']
export const LABORATORIAIS = ['Hemograma completo', 'Glicemia de jejum', 'TSH / T4 livre', 'Beta-HCG', 'Sorologias (HIV, sífilis, hepatites)', 'Perfil lipídico', 'Vitamina D', 'Ferritina', 'Urina tipo 1 / urocultura', 'FSH / LH / Estradiol']
export const CONDUTAS_PADRAO = ['Orientações sobre saúde íntima e prevenção', 'Manter rastreamento ginecológico anual', 'Retorno em 12 meses ou antes, se necessário']
export const MOTIVOS = ['Rotina / Prevenção', 'Pré-natal', 'Queixa ginecológica', 'Planejamento familiar', 'Climatério / Menopausa', 'Retorno / Resultado de exames', 'Outro']

export async function urlAssinada(path: string) {
  const { data } = await supabase.storage.from('anexos').createSignedUrl(path, 60 * 10)
  return data?.signedUrl ?? null
}

// ---------- Impressão (receita, atestado, prontuário) ----------
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

export function imprimir(titulo: string, corpoHtml: string, medico: Medico | null) {
  const w = window.open('', '_blank')
  if (!w) { alert('Permita pop-ups para imprimir.'); return }
  const cab = medico
    ? `<div class="cab"><h1>${esc(medico.nome || 'Médico(a)')}</h1><p>${esc(medico.especialidade || '')} · CRM ${esc(medico.crm || '')}</p>${medico.endereco ? `<p>${esc(medico.endereco)}${medico.telefone ? ' · ' + esc(medico.telefone) : ''}</p>` : ''}</div>`
    : ''
  w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
  <style>
    body{font-family:Segoe UI,Arial,sans-serif;color:#1d2b44;max-width:760px;margin:30px auto;padding:0 24px;line-height:1.5}
    .cab{text-align:center;border-bottom:2px solid #0f2a52;padding-bottom:10px;margin-bottom:24px}
    .cab h1{margin:0;font-size:22px;color:#0f2a52}.cab p{margin:2px 0;font-size:13px;color:#555}
    h2{color:#0f2a52;font-size:18px;text-align:center;letter-spacing:1px}
    h3{color:#0f2a52;font-size:14px;margin:18px 0 4px;border-bottom:1px solid #dde3ee}
    pre{white-space:pre-wrap;font-family:inherit;margin:0}
    .ass{margin-top:80px;text-align:center}.ass div{border-top:1px solid #333;width:300px;margin:0 auto;padding-top:4px}
    .rod{margin-top:40px;font-size:12px;color:#777;text-align:center}
    @media print{body{margin:0}}
  </style></head><body>${cab}${corpoHtml}
  <div class="ass"><div>${esc(medico?.nome || '')}<br>CRM ${esc(medico?.crm || '')}</div></div>
  <script>window.onload=()=>{window.print()}</script></body></html>`)
  w.document.close()
}
export { esc }
