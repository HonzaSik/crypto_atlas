<div align="center">

# 🔐 Applied Crypto Atlas

**An interactive study site for PV079 Applied Cryptography (FI MUNI)**

Read the chapters, play with the widgets, then test yourself until it sticks.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![MDX](https://img.shields.io/badge/MDX-3-1B1F24?logo=mdx&logoColor=white)

</div>

---

## ✨ Features

- 📖 **12 chapters** written in MDX, with KaTeX math and Mermaid diagrams
- 🧪 **45 interactive widgets**: Feistel stepper, CBC/CTR bit-flip lab, Hellman chains, PIN decimalisation, Lowe's attack, APDU lab, EC point arithmetic, and more
- ✅ **Self-tests**: quick checks, true/false, numeric, and exam-style open questions with rubrics
- 🃏 **Flashcards**, a **mock exam**, a **glossary**, a **cheat sheet**, and a mistakes log
- 📊 **Mastery map**: progress is saved in `localStorage`, so no account or backend is needed
- 🌗 Light and dark themes

## 📚 Chapters

| # | Topic |
|---|-------|
| 1 | Random Number Generation |
| 2 | Hash Functions, MACs & Authentication |
| 3 | Block Ciphers, Modes & Padding |
| 4 | Stream Ciphers |
| 5 | Public-Key Cryptography, RSA & ECC |
| 6 | Cryptographic Protocols & Key Establishment |
| 7 | Certificates, PKI & TLS |
| 8 | Side-Channel Attacks |
| 9 | Smartcards & Secure Elements |
| 10 | HSMs, Crypto APIs, PKCS#11 & TPM |
| 11 | Cryptanalysis |
| 12 | Wireless Sensor Networks & Privacy |

## 🚀 Quick start

```bash
cd site
npm install
npm run dev      # dev server
npm run build    # static build in site/dist/
```

The build uses a `HashRouter`, so `dist/` works from any static host, such as GitHub Pages.

## 🗂️ Project layout

```
site/
├── src/content/      chapters (MDX + question banks)
├── src/components/   UI, MDX components, question cards, widgets
├── src/pages/        routes
├── src/lib/          progress store, loaders, theme
└── scripts/          content checks and widget self-checks
```

To write content, see [`site/CONTENT_GUIDE.md`](site/CONTENT_GUIDE.md). For more developer detail, see [`site/README.md`](site/README.md).

## ⚠️ Disclaimer

This is an unofficial, student-made study aid and is not affiliated with the course. The lecture slides are not included in this repo. Use the official course materials as your source of truth.
