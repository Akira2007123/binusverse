/** Nama host komputer sendiri, dari `new URL(alamat).hostname`. */
export const isLocalHost = (hostname: string) =>
  ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
