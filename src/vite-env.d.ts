/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_NOSTR_RELAYS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
