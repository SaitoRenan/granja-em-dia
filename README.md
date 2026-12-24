# Granja em dia

**Farm management web app for an egg farm with about 70,000 hens.** Built for a real family farm in Rondônia, Brazil, where the daily control is still very manual.

[Leia em português](README.pt-BR.md)

![Dashboard on a computer](docs/computador.png)

| Today | One shed | Tickets | Analysis |
|---|---|---|---|
| ![](docs/celular-hoje.png) | ![](docs/celular-galinheiro.png) | ![](docs/celular-chamados.png) | ![](docs/celular-analise.png) |

*Screenshots use made-up data. The logo belongs to the farm. The first version, with another look, is kept in the [`versao-1`](https://github.com/SaitoRenan/granja-em-dia/tree/versao-1) branch.*

## The problem
Twenty laying sheds, each with its own numbers every day: boxes of eggs, deaths, feed. Trouble such as a broken water line can show up in those numbers, but only if someone puts them side by side and compares them with the days before.

## What it does
- **Daily entry** for each shed, or all sheds at once, with a printable sheet that matches the screen.
- **Alerts** for drops in laying, deaths, feed, water and heat, with a checklist of what to look at first.
- **Withdrawal periods:** after a treatment, it warns which sheds' eggs can't be sold and until when.
- **Analysis:** compares each shed with the week before, with the breed guide and with the other sheds, then says what stands out, the numbers behind it and what to do. Includes feed cost per box, so the owner knows how low a price can go.
- **Tickets:** anyone opens one, someone takes it, and closing it asks what fixed the problem. The next ticket of the same kind shows that answer.
- **Stock** of eggs and feed, truck loads with invoice and due date, average price per customer.
- **Inspection:** documents with expiry warnings, who inspects what in Rondônia, and the records an inspector asks for in one WhatsApp message.
- **Sharing:** draws a PNG summary for WhatsApp and exports a real `.xlsx` workbook, both made in the browser.
- **Works offline** and installs on the phone (PWA).

## Interesting parts
- **No false alarms when counting by the box.** A shed fills about 8 boxes of 360 eggs a day and the leftovers go to the next day, so one day's rate can swing 12 points for no reason. The alert rule compares 3-day and 7-day sums and only fires above the counting error. There is a test for it.
- **Offline queue.** Entries are saved on the device and sent when the signal is back. The client then asks only for what changed since its last version.
- **Permissions on the server.** Employees never receive prices or sales, not even hidden in the response.
- **Passwords never leave the device.** The browser derives a key with PBKDF2 (310,000 rounds) and the server stores only a hash of it. Login attempts are limited.
- **History.** Every change records who made it and what was there before.
- **No dependencies at runtime.** Even the Excel file is written by hand: XML plus a small ZIP writer.

## Stack
JavaScript (no framework), HTML and CSS · Cloudflare Workers · D1 (SQLite) · Service Worker · Node test runner and Playwright

```
public/   screens, calculations, offline queue, PNG and Excel
src/      API: login, permissions, saving, history
teste/    calculation, API and two-device browser tests
```

## Run it
```
npm install
npm run dev      # http://localhost:8787, the first account becomes the owner
npm test
```

## How it was made
Designed by [Renan Saito](https://github.com/SaitoRenan), who works on the farm: the problem, the rules, the workflow and the decisions about what to keep and what to cut. The code was written with Claude, an AI assistant, over several rounds of use and feedback.
