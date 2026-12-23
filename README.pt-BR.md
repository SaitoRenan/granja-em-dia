# Granja em dia

**Sistema web para uma granja de ovos com cerca de 70 mil galinhas.** Feito para uma granja de família de verdade, em Rondônia, onde o controle ainda é bem manual.

[Read in English](README.md)

![Tela inicial no computador](docs/computador.png)

*As imagens usam dados inventados.*

## O que faz
- **Lançamento do dia** por galinheiro, ou todos de uma vez, com folha para imprimir igual à tela.
- **Avisos** de queda na postura, mortes, ração, água e calor, com a lista do que conferir primeiro.
- **Carência:** depois de um tratamento, avisa quais ovos não podem ser vendidos e até quando.
- **Estoque** de ovos e ração, cargas, tarefas e visitas.
- **Relatório** que compara os galinheiros e mostra quanto sobra depois da ração.
- **Foto** com o resumo para o WhatsApp e **Excel** com todos os dados.
- **Funciona sem sinal** e instala no celular.

## Contas
- **Dono:** vê e muda tudo, cria as pessoas.
- **Funcionário:** lança e anota. O servidor não envia a ele preços, cargas nem ração.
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
