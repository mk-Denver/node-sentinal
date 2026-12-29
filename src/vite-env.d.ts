/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_NOSTR_RELAYS?: string;
  readonly VITE_VERIFIER_URL?: string;
  readonly VITE_VERIFIER_PUBKEYS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
