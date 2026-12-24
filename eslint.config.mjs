import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Pencegahan SQL injection: isian tidak boleh disambung menjadi teks SQL. Query lewat
    // model Prisma, atau $queryRaw`...` yang mengirim nilainya terpisah. Untuk Python
    // aturan yang sama dijaga Ruff (S608, lihat pyproject.toml).
    files: ["src/**/*.{ts,tsx}", "prisma/**/*.ts", "scripts/**/*.{ts,mjs}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "MemberExpression[property.name=/^[$](query|execute)RawUnsafe$/]",
          message: "Rawan SQL injection. Pakai model Prisma atau $queryRaw`...`.",
        },
        {
          selector: "MemberExpression[object.name='Prisma'][property.name='raw']",
          message: "Rawan SQL injection. Pakai Prisma.sql`...`.",
        },
      ],
    },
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
    // Satu-satunya pengecualian: dua skrip tetap (tema dan mode desktop), tanpa isian siapa pun.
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
    ".vercel/**",
  ]),
]);

export default eslintConfig;
