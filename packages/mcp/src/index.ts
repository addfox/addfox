export {
  DEFAULT_MCP_PORT,
  startAddfoxMcpServer,
} from "./server.ts";
export type {
  AddfoxMcpContext,
  AddfoxMcpServerHandle,
  DevCompileState,
  ExtensionErrorPayload,
  McpEntryInfo,
  ReloadKind,
} from "./types.ts";
export {
  clearExtensionDocCache,
  extractReadableDocText,
  filterDocSection,
  queryOfficialExtensionDocs,
  resolveExtensionDocUrl,
} from "./docs-lookup.ts";
export type {
  ExtensionDocQuery,
  ExtensionDocResult,
  ExtensionDocSection,
  ExtensionDocSource,
  ProjectCheckResult,
  ProjectDocContext,
} from "./docs-lookup.ts";
