# Contributing to `bloodboard`

Thank you for contributing to **bloodboard** by **SnxwFairies Innovations**!

We welcome pull requests from human developers and AI coding agents alike (Antigravity, Codex, OpenCode, etc.).

## Tech Stack
- Pure Blood (`*.blood`) single-binary Ops Control Plane (`blood 0.0.28+`)
- Cloudflare Workers + D1 Edge runtime (`cloudflare/src/*.ts`, zero npm runtime deps)

## Getting Started

1. Pick an open issue labeled `help wanted` or `good first issue` (leave a quick comment if you want to claim it so nobody duplicates work).
2. Fork the repository and create a focused branch from `main`.
3. Install dependencies and verify locally before opening a PR:

```bash
cd cloudflare && npm install && npx tsc --noEmit
# If Blood compiler is installed:
blood test
```

## Engineering & Security Standards

- **PostgreSQL / Cloudflare D1 only:** Never add legacy NoSQL/document-store or MySQL dependencies.
- **Cloudflare-first:** Prefer Cloudflare Workers, D1, R2, and Workers AI over legacy third-party hosting SDKs.
- **Zero secrets & zero real PII:** Never commit `.env` files, API keys, tokens, or real user phone numbers/emails. Use synthetic fixtures in tests.
- **Small, focused PRs:** Keep each PR scoped to one issue with clear tests proving the fix or feature works.
- **No `docs/` or agent config files:** Keep the repository clean code and assets (no `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, or `vercel.json`).

## Security Disclosure

If you discover a security vulnerability, please do **not** open a public issue. Email `security@snxwfairies.com` with reproduction details.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
