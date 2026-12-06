# Fichário

App de estudos: pomodoro, temas e subtemas com metas semanais, agenda de provas e aulas, e relatórios.

- Abre no navegador e pode ser instalado no celular (Compartilhar → Adicionar à Tela de Início).
- Login com a mesma conta dos outros apps (Supabase), dados na tabela `fichario_state` com RLS por usuário.
- Publicado pelo GitHub Pages (branch `main`, pasta raiz): https://ventinjadi.github.io/Fichario/

## Configuração
- Supabase → Authentication → URL Configuration → Redirect URLs: incluir `https://ventinjadi.github.io/Fichario/` (necessário para o login com Google e para o link de "Esqueci a senha").

## Observações
- O timer continua contando se o app for fechado: ao reabrir, o pomodoro concluído é registrado.
- No celular, o aviso de fim do pomodoro só toca com o app aberto (o navegador suspende apps em segundo plano).
