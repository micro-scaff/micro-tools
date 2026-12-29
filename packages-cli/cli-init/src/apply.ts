/**
 * 执行初始化计划。先在内存中计算文件差异，再备份原件、写入变更并按需安装依赖。
 * 写入或安装失败时尝试恢复受影响的文件，保留备份供手动核对。
 */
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

/**
 * 执行阶段需要的变更清单。cwd 是写入配置的目标包目录，root 是运行安装命令的目录。
 * 独立项目中两者相同，工作区子包则与其他成员共享安装根目录。
 */
interface IApplyPlan {
  cwd: string;
  root: string;
  manager: TManager;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  scripts: Record<string, string>;

  /** 每个配置项提供目标包下的文件名和最终全文，合并策略已在规划阶段处理。 */
  files: {
    path: string;
    content: string;
  }[];
}

/** 允许根目录本身及其子路径，排除向上越界的路径和跨盘符产生的绝对路径。 */
function inside(root: string, path: string): boolean {
  const name = relative(root, path);

  return !isAbsolute(name) && name !== ".." && !name.startsWith(`..${sep}`);
}

/**
 * 仅在路径不存在时返回 false。用 lstat 检查路径本身，拒绝符号链接、
 * 多个硬链接指向的文件和非常规文件，避免改动其他路径共享的内容。
 */
function isFile(path: string): boolean {
  const stat = lstatSync(path, {
    throwIfNoEntry: false
  });

  if (stat && (!stat.isFile() || stat.nlink > 1)) {
    throw new Error(`拒绝修改链接或非常规文件 ${path}`);
  }

  return Boolean(stat);
}

/** 在当前 package.json 文本上补齐缺项，只有实际新增依赖才将 install 设为 true。 */
function editManifest(source: string, plan: IApplyPlan): {
  content: string;
  install: boolean;
} {
  const pkg: Record<string, Record<string, string>> = JSON.parse(source);

  // 多行清单沿用原有缩进和换行符，单行清单不额外展开。
  const indent = (/\n([ \t]+)"/u).exec(source)?.[1] ?? "  ";

  const formattingOptions = source.trim().includes("\n") ? {
    insertSpaces: !indent.includes("\t"),
    tabSize: indent.length,
    eol: source.includes("\r\n") ? "\r\n" : "\n"
  } : undefined;

  // 跨字段去重，保留项目已经声明的版本及其依赖类别。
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

  /** 跳过已有依赖和同名脚本，每次基于上一次编辑后的文本计算插入位置。 */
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

          // 首次创建字段时按顶层顺序定位。字段内按包名插入依赖，脚本则追加到末尾。
          const index = keys.findIndex(key => {
            return insertSection ? order.indexOf(key) > order.indexOf(section) : section !== "scripts" && key > name;
          });

          return index === -1 ? keys.length : index;
        }
      }));
      newSection = false;
    }
  }

  // 若同一个新包同时列为运行时依赖和开发依赖，先写入的运行时声明优先。
  addSection("dependencies");
  addSection("devDependencies");
  addSection("scripts");

  return {
    content,
    install
  };
}

/** 在安装根目录运行包管理器，将失败或中断交给 applyPlan 统一处理。 */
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

    // 即使子进程在取消期间正常退出，也要让调用方获知中断。
    controller.signal.throwIfAborted();
  } finally {
    process.off("SIGINT", cancel);
    process.off("SIGTERM", cancel);
  }
}

/** 写入前重新读取磁盘内容并校验所有目标，只收集需要创建或修改的文件。 */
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

  // 只接受单个文件名，忽略大小写去重，避免配置覆盖清单、锁文件或另一份配置。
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

/**
 * 在项目外备份已有文件，按相对路径保留目录层级，区分根目录和子包的同名锁文件。
 * copies 同时记录哪些路径原先存在，供写入和回滚时判断。
 */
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

/** 逐个恢复原件或移除本次新增的文件。单个路径失败时继续处理其余路径并汇总失败项。 */
function restoreFiles(files: Set<string>, copies: Map<string, string>): string[] {
  const failed: string[] = [];

  for (const path of files) {
    try {
      const copy = copies.get(path);

      // 安装脚本可能改变路径指向。恢复前重新核对父目录的真实路径和目标文件类型。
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

/**
 * 应用变更并返回备份位置和安装状态。可传入 install 函数替代默认安装命令。
 * 回滚范围限于计划写入的文件和相关锁文件，不包含 node_modules 或安装脚本的其他改动。
 */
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

  // 写入阶段只回滚已成功打开的文件，避免误删尚未创建或由其他进程创建的路径。
  let touched = new Set<string>();

  try {
    for (const [
      path,
      content
    ] of writes) {

      // 已备份的文件拒绝跟随末级符号链接，新文件用 wx 独占创建，防止覆盖后来出现的文件。
      const flags = copies.has(path) ? constants.O_WRONLY | constants.O_TRUNC | constants.O_NOFOLLOW : "wx";

      const fd = openSync(path, flags);

      // 打开文件时就可能已截断或创建文件，因此写入内容前便要将路径纳入回滚范围。
      try {
        touched.add(path);
        writeFileSync(fd, content);
      } finally {
        closeSync(fd);
      }
    }

    // 从启动安装开始，锁文件也可能发生变化，即使安装命令最终失败。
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
