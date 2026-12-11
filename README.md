# O Dono do Banco

Primeira etapa do fantasy game: criar a conta do usuário e a identidade do time.

## Rodar localmente

```bash
npm install
npm run dev
```

Abra [http://localhost:3002](http://localhost:3002).

## Supabase

1. Copie `.env.example` para `.env.local`.
2. Preencha a URL e a chave publishable do projeto Supabase.
3. Execute o SQL de `supabase/schema.sql` no SQL Editor do Supabase.
4. Reinicie `npm run dev` após preencher as variáveis.
