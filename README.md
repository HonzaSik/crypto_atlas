<h1 align="center">Applied Crypto Atlas</h1>

<p align="center">
  Study notes for <b>PV079 Applied Cryptography</b> at FI MUNI, made into a website.<br>
  Read a chapter, poke at the demos, then quiz yourself.
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/react-19-222?style=flat-square&logo=react">
  <img alt="Vite" src="https://img.shields.io/badge/vite-8-222?style=flat-square&logo=vite">
  <img alt="TypeScript" src="https://img.shields.io/badge/typescript-7-222?style=flat-square&logo=typescript">
  <img alt="MDX" src="https://img.shields.io/badge/mdx-3-222?style=flat-square&logo=mdx">
</p>

<br>

The site covers the whole semester. It has interactive demos: you can step through a Feistel round, flip bits in CBC and CTR ciphertext, build Hellman chains, run Lowe's attack on Needham–Schroeder, and talk to a fake smartcard over APDUs.

Each chapter ends with questions in the exam's style. Flashcards and a mock exam pull from the same question bank. Progress stays in your browser, with no account or server.

### Chapters

|    |                                           |    |                                     |
|----|-------------------------------------------|----|-------------------------------------|
| 01 | Random number generation                  | 07 | Certificates, PKI & TLS             |
| 02 | Hash functions, MACs & authentication     | 08 | Side-channel attacks                |
| 03 | Block ciphers, modes & padding            | 09 | Smartcards & secure elements        |
| 04 | Stream ciphers                            | 10 | HSMs, crypto APIs, PKCS#11 & TPM    |
| 05 | Public-key crypto, RSA & ECC              | 11 | Cryptanalysis                       |
| 06 | Protocols & key establishment             | 12 | Wireless sensor networks & privacy  |

### Running it

```bash
cd site
npm install
npm run dev
```

`npm run build` writes a static site to `site/dist/`. It uses hash routing, so any static host works, GitHub Pages included.

To add or edit chapters, see [`site/CONTENT_GUIDE.md`](site/CONTENT_GUIDE.md).

### Note

This is an unofficial project by a student, written while preparing for the exam, and it may contain mistakes. The lecture slides aren't included. Get them from the course.
