import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const NO_RAW_SQL = [
  {
    selector: "MemberExpression[property.name=/^[$](query|execute)RawUnsafe$/]",
    message: "Rawan SQL injection. Pakai model Prisma atau $queryRaw`...`.",
  },
  {
    selector: "MemberExpression[object.name='Prisma'][property.name='raw']",
    message: "Rawan SQL injection. Pakai Prisma.sql`...`.",
  },
];
/** Yang bisa menjalankan program atau skrip, dan membaca atau menulis file di server. */
const SERVER_MODULES = ["child_process", "cluster", "fs", "fs/promises", "vm", "worker_threads"];
const NO_SERVER_ACCESS = "Website tidak boleh menjalankan program atau menyentuh file di server.";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Pencegahan SQL injection: isian tidak boleh disambung menjadi teks SQL. Query lewat
    // model Prisma, atau $queryRaw`...` yang mengirim nilainya terpisah. Untuk Python
    // aturan yang sama dijaga Ruff (S608, lihat pyproject.toml).
    files: ["src/**/*.{ts,tsx}", "prisma/**/*.ts", "scripts/**/*.{ts,mjs}"],
    rules: { "no-restricted-syntax": ["error", ...NO_RAW_SQL] },
  },
  {
    // Pencegahan XSS: teks selalu lewat React, yang menampilkannya sebagai teks. Jalan yang
    // membuat teks dibaca sebagai HTML atau skrip ditutup.
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "react/no-danger": "error",
      "react/jsx-no-script-url": "error",
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-restricted-properties": [
        "error",
        ...["innerHTML", "outerHTML", "insertAdjacentHTML", "setHTMLUnsafe", "srcdoc"].map(
          (property) => ({ property, message: "Rawan XSS. Tampilkan teksnya lewat React." }),
        ),
        { object: "document", property: "write", message: "Rawan XSS." },
        { property: "createContextualFragment", message: "Rawan XSS." },
        { property: "parseFromString", message: "Rawan XSS." },
      ],
    },
  },
  {
    // Website tidak pernah menjalankan program, atau memuat kode yang namanya dari isian. Untuk
    // Python aturan yang sama dijaga Ruff (S).
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: SERVER_MODULES.flatMap((name) => [name, `node:${name}`]).map((name) => ({
            name,
            message: NO_SERVER_ACCESS,
          })),
        },
      ],
      "no-restricted-syntax": [
        "error",
        ...NO_RAW_SQL,
        {
          selector: "ImportExpression:not([source.type='Literal'])",
          message: "Nama file yang dimuat harus tertulis langsung.",
        },
        {
          selector: `ImportExpression[source.value=/^(node:)?(${SERVER_MODULES.map((name) => name.replace("/", "\\u002F")).join("|")})$/]`,
          message: NO_SERVER_ACCESS,
        },
      ],
    },
  },
  {
    // Satu-satunya pengecualian: tiga skrip tetap (tema, mode desktop, dan bahasa), tanpa isian siapa pun.
    files: ["src/app/layout.tsx"],
    rules: { "react/no-danger": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "src/generated/**",
    ".venv/**",
    "ai-service/**",
    ".vercel/**",
  ]),
]);

export default eslintConfig;
