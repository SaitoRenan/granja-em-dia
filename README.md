# Granja em dia

Sistema web para o dia a dia de uma granja de ovos: lançamento por galinheiro, avisos, tratamentos com carência, estoque, relatório, Excel e foto para compartilhar. Instala no celular e funciona sem sinal.

## Como é feito
- `public/`: as telas, em JavaScript puro, sem etapa de montagem.
  - `logica.js`: as contas. `dados.js`: gravação, fila sem internet e login. `telas.js`: desenha. `app.js`: botões e formulários. `foto.js` e `planilha.js`: PNG e Excel. `sw.js`: abre sem internet.
- `src/servidor.mjs`: API no Cloudflare Workers, com banco D1 (SQLite).

## Contas
- **Dono:** vê e muda tudo, cria as pessoas.
- **Funcionário:** lança e anota. O servidor não envia a ele preços, cargas nem compras.
- A senha não sai do aparelho: ele envia uma chave derivada (PBKDF2, 310 mil voltas) e o servidor guarda só o resumo dela.
- Toda mudança fica no histórico, com quem fez e o que era antes.

## Rodar no computador
```
npm install
npm run dev
```
Abra http://localhost:8787. A primeira conta criada é a do dono.

## Testar
```
npm test                              # contas
node --test teste/servidor.test.js    # API, com o "npm run dev" ligado e o banco vazio
node teste/telas.js                   # telas, precisa do Playwright e do banco vazio
```
Para esvaziar o banco local, apague a pasta `.wrangler`.

## Publicar
No Cloudflare: Workers & Pages, Create application, GitHub, escolher este repositório, Save and Deploy. O nome do Worker precisa ser `granja-em-dia`. O banco é criado sozinho na primeira vez.

**Logo depois de publicar, abra o endereço e crie a conta do dono**, porque a primeira pessoa que abrir é quem vira dona.

## Se o único dono esquecer a senha
No Cloudflare, abra o banco D1, aba Console, e rode `DELETE FROM usuarios`. Os dados da granja ficam. Abra o endereço e crie a conta de dono de novo.
