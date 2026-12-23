# Granja em dia

**Sistema web para uma granja de ovos com cerca de 70 mil galinhas.** Feito para uma granja de família de verdade, em Rondônia, onde o controle ainda é bem manual.

[Read in English](README.md)

![Tela inicial no computador](docs/computador.png)

*As imagens usam dados inventados. A logo é da granja. A primeira versão, com outro visual, está guardada na branch [`versao-1`](https://github.com/SaitoRenan/granja-em-dia/tree/versao-1).*

## O que faz
- **Lançamento do dia** por galinheiro, ou todos de uma vez, com folha para imprimir igual à tela.
- **Avisos** de queda na produção, mortes, ração, água e calor, com a lista do que conferir primeiro.
- **Carência:** depois de um tratamento, avisa quais ovos não podem ser vendidos e até quando.
- **Análise:** compara cada galinheiro com a semana anterior, com o guia da linhagem e com os outros. Diz o que saiu do comum, com quais números e o que fazer. Mostra também quanto cada caixa custa de ração.
- **Chamados:** qualquer pessoa abre, alguém assume e, ao fechar, escreve o que resolveu. No próximo chamado igual, essa resposta aparece.
- **Estoque** de ovos e ração, e cargas com nota fiscal, vencimento e preço médio por cliente.
- **Fiscalização:** documentos com aviso antes de vencer, quem fiscaliza o quê em Rondônia e um Excel com os registros que o fiscal pede.
- **Foto** com o resumo para o WhatsApp e **Excel** com todos os dados.
- **Funciona sem sinal** e instala no celular.

## Contas
- **Dono:** vê e muda tudo, cria as pessoas.
- **Funcionário:** lança e anota. O servidor não envia a ele preços, cargas, ração nem documentos.
- Toda mudança fica no histórico, com quem fez e o que era antes.

## Rodar no computador
```
npm install
npm run dev      # http://localhost:8787, a primeira conta é a do dono
```

## Testar
```
npm test                              # contas
node --test teste/servidor.test.js    # API, com "npm run dev" ligado e o banco vazio
node teste/telas.js                   # telas, precisa do Playwright e do banco vazio
```
Para esvaziar o banco local, apague a pasta `.wrangler`.

## Publicar
No Cloudflare: Workers & Pages, Create application, GitHub, escolher o repositório, Save and Deploy. O nome precisa ser `granja-em-dia`. O banco é criado sozinho na primeira vez. **Logo depois, abra o endereço e crie a conta do dono**, porque a primeira pessoa que abrir é quem vira dona. Cada mudança no GitHub vai ao ar sozinha.

## Se o único dono esquecer a senha
No Cloudflare, abra o banco D1, aba Console, e rode `DELETE FROM usuarios`. Os dados da granja ficam. Abra o endereço na mesma hora e crie a conta de dono de novo.

## Como foi feito
Pensado por [Renan Saito](https://github.com/SaitoRenan), que trabalha na granja: o problema, as regras, o jeito de usar e o que entra ou sai. O código foi escrito com o Claude, uma inteligência artificial, em várias rodadas de uso e correção.
