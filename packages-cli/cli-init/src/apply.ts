import {
  execa
} from "execa";
import {
  applyEdits,
  modify
} from "jsonc-parser";

import {
  closeSync,
  constants,
  copyFileSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync
} from "node:fs";
import {
  tmpdir
} from "node:os";
import {
  dirname,
  isAbsolute,
  join,
  relative,
  sep
} from "node:path";
import process from "node:process";

import {
  locks as lockfiles
} from "./detect";

type TManager = keyof typeof lockfiles;

interface IApplyPlan {
  cwd: string;
  root: string;
  manager: TManager;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  scripts: Record<string, string>;
  files: {
    path: string;
    content: string;
  }[];
}

function inside(root: string, path: string): boolean {
  const name = relative(root, path);

  return !isAbsolute(name) && name !== ".." && !name.startsWith(`..${sep}`);
}

function isFile(path: string): boolean {
  const stat = lstatSync(path, {
    throwIfNoEntry: false
  });

  if (stat && (!stat.isFile() || stat.nlink > 1)) {
    throw new Error(`拒绝修改链接或非常规文件 ${path}`);
  }

  return Boolean(stat);
}

function editManifest(source: string, plan: IApplyPlan): {
  content: string;
  install: boolean;
} {
  const pkg: Record<string, Record<string, string>> = JSON.parse(source);

  const indent = (/\n([ \t]+)"/u).exec(source)?.[1] ?? "  ";

  const formattingOptions = source.trim().includes("\n") ? {
    insertSpaces: !indent.includes("\t"),
    tabSize: indent.length,
    eol: source.includes("\r\n") ? "\r\n" : "\n"
  } : undefined;

  const declared = new Set([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
    ...Object.keys(pkg.peerDependencies ?? {}),
    ...Object.keys(pkg.optionalDependencies ?? {})
  ]);

  const order = [
    "scripts",
    "files",
    "sideEffects",
    "bin",
    "main",
    "module",
    "types",
    "exports",
    "publishConfig",
    "peerDependencies",
    "dependencies",
    "optionalDependencies",
    "devDependencies",
    "engines",
    "packageManager",
    "pnpm",
    "overrides",
    "resolutions",
    "lint-staged"
  ];

  let content = source;

  let install = false;

  function addSection(section: "dependencies" | "devDependencies" | "scripts"): void {
    const additions = Object.entries(plan[section]);

    let newSection = !Object.hasOwn(pkg, section);

    for (const [
      name,
      value
    ] of additions) {
      if (section === "scripts" ? Object.hasOwn(pkg.scripts ?? {}, name) : declared.has(name)) {
        continue;
      }

      if (section !== "scripts") {
        declared.add(name);
        install = true;
      }

      const insertSection = newSection;

      content = applyEdits(content, modify(content, [
        section,
        name
      ], value, {
        formattingOptions,
        getInsertionIndex(keys) {

          // Insert new keys in order without reformatting unrelated fields.
          const index = keys.findIndex(key => {
            return insertSection ? order.indexOf(key) > order.indexOf(section) : section !== "scripts" && key > name;
          });

          return index === -1 ? keys.length : index;
        }
      }));
      newSection = false;
    }
  }

  addSection("dependencies");
  addSection("devDependencies");
  addSection("scripts");

  return {
    content,
    install
  };
}

async function runInstall(manager: TManager, root: string): Promise<void> {
  const controller = new AbortController();

  const cancel = (): void => {
    controller.abort();
  };

  // 终端中断安装时先让子进程退出，再恢复文件。
  process.once("SIGINT", cancel);
  process.once("SIGTERM", cancel);

  try {
    await execa(manager, [
      "install"
    ], {
      cwd: root,
      cancelSignal: controller.signal,
      stdio: "inherit"
    });
    controller.signal.throwIfAborted();
  } finally {
    process.off("SIGINT", cancel);
    process.off("SIGTERM", cancel);
  }
}

function prepareWrites(cwd: string, plan: IApplyPlan): {
  writes: Map<string, string>;
  needsInstall: boolean;
} {
  const manifest = join(cwd, "package.json");

  if (!isFile(manifest)) {
    throw new Error(`未找到 ${manifest}`);
  }

  const source = readFileSync(manifest, "utf8");

  const edited = editManifest(source, plan);

  const writes = new Map<string, string>();

  if (edited.content !== source) {
    writes.set(manifest, edited.content);
  }

  const reserved = new Set([
    "package.json",
    ...Object.values(lockfiles).flat()
  ]);

  for (const file of plan.files) {
    const name = file.path.toLowerCase();

    if (!name || (/[/\\:]/u).test(name) || name === "." || name === ".." || reserved.has(name)) {
      throw new Error(`无效或重复的配置文件名 ${file.path}`);
    }

    reserved.add(name);

    const path = join(cwd, file.path);

    if (!isFile(path) || readFileSync(path, "utf8") !== file.content) {
      writes.set(path, file.content);
    }
  }

  return {
    writes,
    needsInstall: edited.install
  };
}

function backupFiles(root: string, affected: Set<string>): {
  backup?: string;
  copies: Map<string, string>;
} {
  const originals = [
    ...affected
  ].filter(path => {
    return isFile(path);
  });

  const temp = realpathSync(tmpdir());

  if (originals.length > 0 && inside(root, temp)) {
    throw new Error("请将系统临时目录设置在项目外以保存备份");
  }

  const backup = originals.length > 0 ? mkdtempSync(join(temp, "mt-kit-init-")) : undefined;

  const copies = new Map<string, string>();

  if (backup) {
    for (const path of originals) {
      const copy = join(backup, relative(root, path));

      mkdirSync(dirname(copy), {
        recursive: true
      });
      copyFileSync(path, copy);
      copies.set(path, copy);
    }
  }

  return {
    backup,
    copies
  };
}

function restoreFiles(files: Set<string>, copies: Map<string, string>): string[] {
  const failed: string[] = [];

  for (const path of files) {
    try {
      const copy = copies.get(path);

      if (realpathSync(dirname(path)) !== dirname(path)) {
        failed.push(path);

        continue;
      }

      isFile(path);

      if (copy) {
        copyFileSync(copy, path);
      } else {
        rmSync(path, {
          force: true
        });
      }
    } catch {
      failed.push(path);
    }
  }

  return failed;
}

async function applyPlan(
    plan: IApplyPlan,
    install = runInstall
): Promise<{
  backup?: string;
  installed: boolean;
}> {
  const cwd = realpathSync(plan.cwd);

  const root = realpathSync(plan.root);

  if (!inside(root, cwd) || !Object.hasOwn(lockfiles, plan.manager)) {
    throw new Error("项目路径或包管理器无效");
  }

  const {
    writes,
    needsInstall
  } = prepareWrites(cwd, plan);

  if (writes.size === 0) {
    return {
      installed: false
    };
  }

  // 包管理器可能在工作区根目录或子包中更新或生成锁文件。
  const affected = new Set(writes.keys());

  if (needsInstall) {
    const locks = lockfiles[plan.manager];

    for (const name of locks) {
      affected.add(join(root, name));
      affected.add(join(cwd, name));
    }
  }

  const {
    backup,
    copies
  } = backupFiles(root, affected);

  let touched = new Set<string>();

  try {
    for (const [
      path,
      content
    ] of writes) {
      const flags = copies.has(path) ? constants.O_WRONLY | constants.O_TRUNC | constants.O_NOFOLLOW : "wx";

      const fd = openSync(path, flags);

      try {
        touched.add(path);
        writeFileSync(fd, content);
      } finally {
        closeSync(fd);
      }
    }

    if (needsInstall) {
      touched = affected;
      await install(plan.manager, root);
    }
  } catch (error) {
    const failed = restoreFiles(touched, copies);

    const status = failed.length > 0 ? `无法恢复 ${failed.join("、")}` : "已恢复配置和锁文件";

    const location = backup ? `，备份位于 ${backup}` : "";

    throw new Error(`${String(error)}\n${status}${location}`, {
      cause: error
    });
  }

  return {
    backup,
    installed: needsInstall
  };
}

export { applyPlan };
