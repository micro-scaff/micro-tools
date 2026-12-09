import {
  ESLint
} from "eslint";
import prettier from "prettier";
import stylelint from "stylelint";
import ts from "typescript";

import tailwindConfig from "@mt-kit/prettier-config/default";
import eslintConfig from "@mt-kit/eslint-config";
import prettierConfig from "@mt-kit/prettier-config";

import {
  fileURLToPath
} from "node:url";
import {
  test
} from "node:test";
import assert from "node:assert/strict";

test("ESLint reports undefined variables and reaches a stable fix", async () => {
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: eslintConfig,
    fix: true
  });

  const [
    invalid
  ] = await eslint.lintText("missingFunction();\n", {
    filePath: "example.js"
  });

  assert.ok(invalid.messages.some(({
    ruleId
  }) => {
    return ruleId === "no-undef";
  }));

  const [
    fixed
  ] = await eslint.lintText("export const value='ok'\n", {
    filePath: "example.js"
  });

  assert.equal(fixed.output, "export const value = \"ok\";\n");
  const [
    secondPass
  ] = await eslint.lintText(fixed.output, {
    filePath: "example.js"
  });

  assert.equal(secondPass.output, undefined);
  assert.deepEqual(secondPass.messages, []);
});

test("workspace ESLint applies React to stories, Vue to SFCs and base rules to request code", async () => {
  const eslint = new ESLint();

  const reactStories = [
    "packages-fetch/request-axios/stories/demo-error/index.tsx",
    "packages-fetch/request-axios/stories/demo-file-upload/index.tsx",
    "packages-fetch/request-axios/stories/demo-success/index.tsx",
    "packages-theme/global-style/stories/demo/index.tsx"
  ];

  await Promise.all(reactStories.map(async file => {
    const config = await eslint.calculateConfigForFile(file);

    assert.equal(config?.rules?.["react-hooks/rules-of-hooks"]?.[0], 2, file);
  }));

  const results = await eslint.lintFiles(reactStories);

  for (const result of results) {
    assert.equal(result.errorCount, 0, `${result.filePath}\n${JSON.stringify(result.messages, null, 2)}`);
  }

  const vue = await eslint.calculateConfigForFile("packages-vue/vue-components/src/scrollbar/main/index.vue");

  assert.equal(vue?.rules?.["vue/no-mutating-props"]?.[0], 2);

  const request = await eslint.calculateConfigForFile("packages-fetch/request-axios/src/index.ts");

  assert.equal(request?.rules?.["@typescript-eslint/no-explicit-any"]?.[0], 2);
  assert.equal(request.rules["react-hooks/rules-of-hooks"], undefined);
});

test("Stylelint public presets parse CSS and Vue, and CSS fixes are stable", async () => {
  const cssOptions = {
    codeFilename: "example.css",
    config: {
      extends: [
        "@mt-kit/stylelint-config"
      ]
    }
  };

  const invalid = await stylelint.lint({
    ...cssOptions,
    code: ".a {\n  mystery-property: 1;\n}\n"
  });

  assert.ok(invalid.results[0].warnings.some(({
    rule
  }) => {
    return rule === "property-no-unknown";
  }));

  const css = ".a {\n  color: red;\n}\n.a {\n  color: blue;\n}\n";

  const fixed = await stylelint.lint({
    ...cssOptions,
    code: css,
    fix: true
  });

  assert.equal(fixed.code, css.replace("}\n.a", "}\n\n.a"));
  const secondPass = await stylelint.lint({
    ...cssOptions,
    code: fixed.code,
    fix: true
  });

  assert.equal(secondPass.code, fixed.code);
  assert.deepEqual(secondPass.results[0].warnings, []);

  const vue = await stylelint.lint({
    codeFilename: "example.vue",
    config: {
      extends: [
        "@mt-kit/stylelint-config/vue"
      ]
    },
    code: "<template><div /></template>\n<style scoped>\n.a :deep(.b) {\n  color: red;\n}\n</style>\n"
  });

  assert.deepEqual(vue.results[0].warnings, []);

  const react = await stylelint.lint({
    ...cssOptions,
    config: {
      extends: [
        "@mt-kit/stylelint-config/react"
      ]
    },
    code: ".a {\n  color: red;\n}\n"
  });

  assert.deepEqual(react.results[0].warnings, []);
});

test("Prettier public presets format consistently and Tailwind sorts classes", async () => {
  const html = "<div class=\"px-2 flex items-center\"></div>\n";

  const baseOptions = {
    ...prettierConfig,
    parser: "html"
  };

  const tailwindOptions = {
    ...tailwindConfig,
    parser: "html"
  };

  const base = await prettier.format(html.trimEnd(), baseOptions);

  const tailwind = await prettier.format(html, tailwindOptions);

  assert.equal(base, html);
  assert.equal(tailwind, "<div class=\"flex items-center px-2\"></div>\n");
  assert.equal(await prettier.format(base, baseOptions), base);
  assert.equal(await prettier.format(tailwind, tailwindOptions), tailwind);
});

test("TypeScript resolves and parses each public tsconfig", () => {
  const basePath = fileURLToPath(new URL("../packages-react/react-hooks/", import.meta.url));

  const presets = {
    base: {
      emitDeclarationOnly: true
    },
    app: {
      allowJs: true
    },
    node: {
      noEmit: true,
      types: [
        "node"
      ]
    },
    react: {
      jsx: ts.JsxEmit.ReactJSX
    },
    vue: {
      jsx: ts.JsxEmit.Preserve,
      jsxImportSource: "vue"
    }
  };

  for (const [
    preset,
    expected
  ] of Object.entries(presets)) {
    const parsed = ts.parseJsonConfigFileContent({
      extends: `@mt-kit/ts-config/${preset}.json`,
      files: [
        "src/index.ts"
      ]
    }, ts.sys, basePath);

    assert.deepEqual(parsed.errors.map(error => {
      return ts.flattenDiagnosticMessageText(error.messageText, "\n");
    }), []);
    assert.equal(parsed.options.strict, true, preset);

    for (const [
      name,
      value
    ] of Object.entries(expected)) {
      assert.deepEqual(parsed.options[name], value, `${preset}.${name}`);
    }
  }
});
