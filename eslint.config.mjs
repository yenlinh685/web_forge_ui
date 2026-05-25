import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import prettier from "eslint-plugin-prettier";

const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    globalIgnores([
        ".next/**",
        "out/**",
        "build/**",
        "next-env.d.ts",
    ]),
    {
        plugins: {
            "simple-import-sort": simpleImportSort,
            prettier,
        },
        rules: {
            "simple-import-sort/imports": [
                "warn",
                {
                    groups: [["^react", "^next", "^\\w"], ["^"]],
                },
            ],
            "simple-import-sort/exports": "warn",
            "no-fallthrough": "warn",
            "prettier/prettier": [
                "warn",
                {
                    tabWidth: 4,
                    printWidth: 120,
                    semi: false,
                    singleQuote: true,
                    arrowParens: "always",
                    trailingComma: "all",
                    endOfLine: "auto",
                    plugins: ["prettier-plugin-tailwindcss"],
                },
            ],
        },
    },
]);

export default eslintConfig;