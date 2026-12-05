import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listCardsTool from "./tools/list-cards";
import getCardTool from "./tools/get-card";
import collectionSummaryTool from "./tools/collection-summary";

const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "diamond-card-vault",
  title: "Diamond Card Vault",
  version: "0.1.0",
  instructions: "Read-only tools for the signed-in user's Diamond Card Vault. Monetary values are estimates, not guaranteed prices.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
    requireOAuthClientClaim: true,
  }),
  tools: [listCardsTool, getCardTool, collectionSummaryTool],
});
