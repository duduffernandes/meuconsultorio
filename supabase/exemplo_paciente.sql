-- =========================================================
-- Paciente de EXEMPLO (fictícia) para servir de modelo
-- Supabase > SQL Editor > New query > cole tudo > Run
-- Pode rodar de novo: o exemplo anterior é apagado e recriado.
-- Para remover depois:  delete from public.pacientes where nome = 'Maria Exemplo da Silva';
-- =========================================================
do $$
declare
  dono uuid;
  pac  uuid;
  c1   uuid;  -- consulta de rotina (dez/2025)
  c2   uuid;  -- consulta por queixa (jun/2026)
  c3   uuid;  -- consulta de hoje (rascunho)
begin
  -- usa a primeira conta cadastrada (a sua)
  select id into dono from auth.users order by created_at limit 1;
  if dono is null then raise exception 'Nenhum usuário cadastrado. Crie sua conta no site primeiro.'; end if;

  delete from public.pacientes where owner_id = dono and nome = 'Maria Exemplo da Silva';

  -- ---------- Paciente ----------
  insert into public.pacientes (owner_id, nome, cpf, data_nascimento, telefone, email, endereco, convenio, alergias, ativo)
  values (dono, 'Maria Exemplo da Silva', '111.222.333-44', '1991-04-22', '(83) 99999-0000', 'maria.exemplo@email.com',
          'Rua das Flores, 100 - Centro, João Pessoa/PB', 'Particular', 'Dipirona', true)
  returning id into pac;

  -- ---------- Antecedentes ----------
  insert into public.antecedentes (paciente_id, owner_id, menarca, ciclo, dum, gestacoes, partos, abortos, metodo_contraceptivo,
                                   comorbidades, cirurgias, medicamentos, historico_familiar, habitos)
  values (pac, dono, '12 anos', 'Regular, 28/5 dias, fluxo moderado', '2026-12-02', 2, 1, 1,
          'DIU de cobre (inserido em 03/2023)',
          'Hipotireoidismo subclínico', 'Cesárea (2019)', 'Levotiroxina 25 mcg/dia',
          'Mãe: câncer de mama aos 58 anos. Pai: hipertensão e diabetes tipo 2.',
          'Não tabagista, etilismo social, caminhada 3x/semana');

  -- ---------- Consulta 1: rotina (finalizada) ----------
  insert into public.consultas (owner_id, paciente_id, data, motivo, queixa, anamnese, pa, imc, exame_fisico,
                                exames_solicitados, exames_outros, conduta, conduta_outros, status, created_at, updated_at)
  values (dono, pac, '2025-12-10', 'Rotina / Prevenção', 'Check-up ginecológico anual',
          E'Paciente refere menstruação regular, sem queixas atuais.\nRelacionamento sexual ativo, parceiro fixo, uso de DIU de cobre sem intercorrências.\nNega sangramentos anormais, dispareunia ou corrimento.',
          '118/76', '24,1',
          E'Bom estado geral, corada, hidratada.\nMamas simétricas, sem nódulos palpáveis, sem descarga papilar.\nEspecular: colo epitelizado, fios do DIU visíveis, conteúdo vaginal fisiológico.\nToque: útero AVF, móvel, indolor; anexos não palpáveis.',
          array['Papanicolau (colpocitologia)', 'USG transvaginal', 'Hemograma completo', 'TSH / T4 livre'], null,
          array['Orientações sobre saúde íntima e prevenção', 'Manter rastreamento ginecológico anual', 'Retorno em 12 meses ou antes, se necessário'],
          'Considerar USG de mamas a partir dos 40 anos pela história familiar (mãe com câncer de mama).',
          'finalizada', '2025-12-10 09:40-03', '2025-12-10 10:15-03')
  returning id into c1;

  -- ---------- Consulta 2: queixa (finalizada) ----------
  insert into public.consultas (owner_id, paciente_id, data, motivo, queixa, anamnese, pa, imc, exame_fisico,
                                exames_solicitados, exames_outros, conduta, conduta_outros, status, created_at, updated_at)
  values (dono, pac, '2026-06-15', 'Queixa ginecológica', 'Corrimento com odor há 10 dias',
          E'Refere corrimento acinzentado, com odor fétido que piora após relação sexual, há 10 dias.\nNega prurido, ardência miccional ou febre. Não fez uso de medicação.',
          '120/80', '24,5',
          E'Especular: conteúdo vaginal acinzentado, homogêneo, bolhoso, em moderada quantidade. Colo sem lesões.\nTeste das aminas (Whiff) positivo. pH vaginal 5,0.',
          array[]::text[], 'Cultura de secreção vaginal',
          array['Orientações sobre saúde íntima e prevenção'],
          E'Hipótese: vaginose bacteriana.\nPrescrito metronidazol por 7 dias; evitar álcool durante o tratamento.\nRetorno se persistirem os sintomas.',
          'finalizada', '2026-06-15 14:10-03', '2026-06-15 14:40-03')
  returning id into c2;

  -- ---------- Consulta 3: hoje (rascunho, para você finalizar e testar) ----------
  insert into public.consultas (owner_id, paciente_id, data, motivo, queixa, anamnese, pa, imc, exame_fisico,
                                exames_solicitados, exames_outros, conduta, conduta_outros, status)
  values (dono, pac, current_date, 'Rotina / Prevenção', 'Check-up ginecológico',
          E'Paciente refere menstruação regular, sem queixas atuais.\nRelacionamento sexual ativo, uso de DIU.\nSem sangramentos anormais. Vaginose de junho resolvida após tratamento.',
          '120/80', '24,8',
          E'Exame ginecológico: colo íntegro, sem lesões aparentes. Fios do DIU visíveis.\nMamas sem alterações à palpação.',
          array['Papanicolau (colpocitologia)', 'USG transvaginal', 'Hemograma completo', 'Vitamina D'], null,
          array['Orientações sobre saúde íntima e prevenção', 'Manter rastreamento ginecológico anual', 'Retorno em 12 meses ou antes, se necessário'],
          'DIU de cobre com validade até 03/2033.',
          'rascunho');

  -- ---------- Exames (com resultados) ----------
  insert into public.exames (owner_id, paciente_id, consulta_id, nome, data_solicitacao, data_resultado, resultado, status) values
    (dono, pac, c1, 'Papanicolau (colpocitologia)', '2025-12-10', '2026-01-08',
       'Negativo para lesão intraepitelial ou malignidade (NILM). Amostra satisfatória, com representação da JEC.', 'realizado'),
    (dono, pac, c1, 'USG transvaginal', '2025-12-10', '2025-12-18',
       'Útero em AVF, volume 68 cm³, miométrio homogêneo. Endométrio 7 mm. DIU normoposicionado. Ovários de aspecto normal.', 'realizado'),
    (dono, pac, c1, 'Hemograma completo', '2025-12-10', '2025-12-15', 'Hb 13,2 g/dL, leucócitos 6.800, plaquetas 245.000. Sem alterações.', 'realizado'),
    (dono, pac, c1, 'TSH / T4 livre', '2025-12-10', '2025-12-15', 'TSH 4,8 mUI/L (discretamente elevado), T4 livre 1,1 ng/dL (normal).', 'realizado'),
    (dono, pac, c2, 'Cultura de secreção vaginal', '2026-06-15', '2026-06-20', 'Presença de Gardnerella vaginalis. Ausência de fungos e Trichomonas.', 'realizado');

  -- ---------- Receita e atestado ----------
  insert into public.prescricoes (owner_id, paciente_id, consulta_id, tipo, conteudo, data) values
    (dono, pac, c2, 'receita',
     E'Uso oral\n\n1. Metronidazol 500 mg ———————— 14 comprimidos\n   Tomar 1 comprimido de 12/12 horas por 7 dias.\n   Não ingerir bebida alcoólica durante o tratamento e até 48 h após.\n\nUso tópico\n\n2. Sabonete íntimo de pH ácido ———————— 1 frasco\n   Usar na higiene íntima externa 1 vez ao dia.', '2026-06-15'),
    (dono, pac, c2, 'atestado',
     E'Atesto, para os devidos fins, que a Sra. Maria Exemplo da Silva esteve sob meus cuidados médicos nesta data, no período das 14h00 às 15h00, necessitando de afastamento de suas atividades pelo restante do dia.', '2026-06-15');

  -- ---------- Evoluções ----------
  insert into public.evolucoes (owner_id, paciente_id, data, texto) values
    (dono, pac, '2026-01-08', E'Resultado do Papanicolau recebido: NILM. Paciente comunicada por telefone. Manter rastreamento anual.'),
    (dono, pac, '2026-06-29', E'Contato telefônico: paciente refere melhora completa do corrimento após o tratamento. Sem efeitos colaterais.');

  -- ---------- Agenda ----------
  insert into public.agendamentos (owner_id, paciente_id, data_hora, duracao_min, tipo, status, observacao) values
    (dono, pac, '2025-12-10 09:30-03', 30, 'Consulta', 'atendido', 'Primeira consulta'),
    (dono, pac, '2026-06-15 14:00-03', 30, 'Consulta', 'atendido', 'Queixa de corrimento'),
    (dono, pac, (current_date + time '09:00') at time zone 'America/Fortaleza', 30, 'Consulta', 'confirmado', 'Check-up anual'),
    (dono, pac, ((current_date + interval '30 days')::date + time '10:00') at time zone 'America/Fortaleza', 20, 'Retorno', 'agendado', 'Trazer resultados dos exames');
end $$;
