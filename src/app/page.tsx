import { ReproBridgeApp } from "@/components/reprobridge/reprobridge-app";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Reproducible engineering fixes from support
// tickets. This route hosts the LOCAL PREVIEW HARNESS of the
// product: the full workflow (Support Inbox → Ticket Intelligence
// → Reproduction Kits → Engineering Bridge → Resolution Tracking)
// runs on real persistence + real AI, with honest integration
// states (Jira/JSM/Bitbucket show "not connected" until real
// credentials exist). Demo data — when loaded — is always labeled
// SYNTHETIC.
//
// The Forge packaging (manifest.yml + resolvers wired to the same
// service layer) is the production target; this harness exists so
// every flow is verifiable without an Atlassian installation.
// ═══════════════════════════════════════════════════════════════

export default function Page() {
  return <ReproBridgeApp />;
}
