# ReproBridge AI — DEPLOYED & INSTALLED ✅

App **LIVE** hai: **https://reprobridge.atlassian.net**

| Item | Value |
|---|---|
| App name | reprobridge-ai |
| App ID | `ari:cloud:ecosystem::app/0ec973a8-7259-417b-9d3d-60ca931f6fc6` |
| Developer Space | reprobridge (`bf432540-cb8a-4fcd-93b0-f1afee2493d5`) |
| Environment | production (version 2) |
| Installed on | reprobridge.atlassian.net (Jira) |
| Direct app link | https://reprobridge.atlassian.net/jira/apps/0ec973a8-7259-417b-9d3d-60ca931f6fc6/5da49fc1-1d6d-4f25-a163-a33f5bc43059 |

## App kholne ke 2 tareeke

1. Direct link upar wala kholo (Google se login: svk8190@gmail.com)
2. Ya Jira kholo → left sidebar → **Apps** → **ReproBridge AI**

## Deploy se kya sikha (issues + fixes)

- `tsconfig.json` mein `noEmit: true` Forge bundler (ts-loader) ko rokti hai
  → hata diya; local typecheck `tsc --noEmit` flag se phir bhi chalta hai
- CLI 16.x: token stdin se — `echo <token> | forge login --email X --read-token`
- Naya flow: `forge developer-spaces create <name>` pehle chahiye,
  phir `forge register <app-name> -y -s <space-id>`

## Aage ke useful commands (main sandbox se chala sakta hoon)

```bash
./node_modules/.bin/forge deploy -e production --non-interactive   # code update
./node_modules/.bin/forge logs -e production -n 50                 # runtime logs
./node_modules/.bin/forge install list                             # installations
```

## AI enable karna (optional — iske bina bhi app honest PARTIAL states mein chalti hai)

```bash
./node_modules/.bin/forge variables set ANTHROPIC_API_KEY=sk-ant-...   # ya OPENAI_API_KEY
```

Phir app ke andar: Settings → AI provider → Save.

## Security note

- Deploy ke liye jo API token use hua wo chat mein aaya tha. Jab hackathon
  submission final ho jaye, id.atlassian.com pe **revoke** kar dena.
- Naya update deploy karna ho to naya token bana lena ya purana rehne dena.
