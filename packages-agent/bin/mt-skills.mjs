#!/usr/bin/env node

/**
 * 将随 npm 包发布的 MT Skills 安装到用户当前项目。
 * 一次调用依次完成参数校验、读取包内清单、选择 Skill 和写入目标目录。
 * 在命令行参数校验通过或用户确认菜单选择后，才会创建项目内的目录。
 */

import {
  lstat,
  mkdir,
  readdir,
  readFile,
  cp,
  rename,
  rm
} from "node:fs/promises";
import {
  join
} from "node:path";
import {
  fileURLToPath
} from "node:url";
import {
  parseArgs
} from "node:util";

// 来源以 CLI 文件为基准，兼容仓库内运行和 npx 缓存中的 npm 包。
// 安装目标单独以 process.cwd() 为基准，因此文件会写入用户执行命令的项目。
const bundledSkillsDir = fileURLToPath(new URL("../skills/", import.meta.url));

// 同一份用法说明用于 --help 和无参数启动，这两种情况都无需读取 Skill 文件。
const help = `用法：mt-skills init --ai codex [--skill <name>] [--force]

  --ai codex       安装到当前目录的 .agents/skills/
  --skill <name>   安装指定 Skill。可重复传入，省略时显示交互多选
  --force          替换选中 Skill 已存在的目录，默认跳过
  -h, --help       显示帮助`;

/**
 * @typedef {object} BundledSkill
 * @property {string} name - 安装时使用的名称，来自包内目录名。
 * @property {string} source - 包内完整 Skill 目录的绝对路径。
 * @property {string | undefined} description - 从 Markdown 文件头读取的菜单说明。
 */

/**
 * 检查路径本身，供调用方区分普通目录、普通文件和符号链接。
 * 只有 ENOENT 表示路径不存在。权限错误等异常继续抛出，避免把读取失败当作可以重新创建路径。
 *
 * @param {string} path - 要检查的路径。
 * @returns {Promise<import("node:fs").Stats | undefined>} 存在时返回路径的文件信息。
 */
async function statIfExists(path) {
  try {

    // lstat 保留符号链接自身的信息，包括指向不存在位置的链接。
    return await lstat(path);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }

    return undefined;
  }
}

/**
 * 从随包发布的 skills 目录生成安装清单。一级子目录只有包含普通的 SKILL.md 才会被识别。
 * 目录名同时用作 CLI 参数和目标目录名。description 只用于菜单，缺失时仍可通过名称安装。
 *
 * @returns {Promise<Map<string, BundledSkill>>} 按名称排序的安装清单。
 */
async function readBundledSkills() {
  const skills = new Map();

  const entries = await readdir(bundledSkillsDir, {
    withFileTypes: true
  });

  const sortedEntries = entries.toSorted((a, b) => {
    return a.name.localeCompare(b.name, "en");
  });

  // 各目录可独立读取。Promise.all 保留输入顺序，因此菜单顺序不受磁盘读取速度影响。
  const discovered = await Promise.all(sortedEntries.map(async entry => {
    if (!entry.isDirectory()) {
      return undefined;
    }

    const source = join(bundledSkillsDir, entry.name);

    const skillFile = join(source, "SKILL.md");

    const fileStat = await statIfExists(skillFile);

    if (!fileStat?.isFile()) {
      return undefined;
    }

    const markdown = await readFile(skillFile, "utf8");

    // 只读取文档开头以 --- 分隔的元数据，避免把正文中的 description 当成菜单说明。
    const frontmatter = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];

    // 安装 ID 使用实际目录名，并沿用仓库校验器的单行 description 约定。
    const description = frontmatter?.match(/^description:([^\r\n]+)$/m)?.[1].trim();

    return {
      name: entry.name,
      source,
      description
    };
  }));

  for (const skill of discovered) {
    if (skill) {
      skills.set(skill.name, skill);
    }
  }

  return skills;
}

/**
 * 把命令行参数或交互菜单的结果转换成待安装的 Skill 名称。
 * 显式参数保留首次出现的顺序，并在写文件前统一校验。交互取消返回空数组，由入口正常退出。
 *
 * @param {Map<string, BundledSkill>} skills - 可以安装的包内 Skill。
 * @param {string[]} requested - 用户通过一个或多个 --skill 参数指定的名称。
 * @returns {Promise<string[]>} 经过校验的安装列表，取消时为空。
 */
async function selectSkills(skills, requested) {
  if (requested.length > 0) {

    // Set 保留首次出现的顺序，重复传入同一名称时只安装一次。
    const names = [
      ...new Set(requested)
    ];

    const unknown = names.filter(name => {
      return !skills.has(name);
    });

    // 先校验整组选项，避免其中一个名字写错时仍安装其他 Skill。
    if (unknown.length > 0) {
      throw new Error(`找不到 Skill：${unknown.join("、")}。可选：${[
        ...skills.keys()
      ].join("、")}`);
    }

    return names;
  }

  // 菜单需要从终端读取按键并在终端重绘，重定向输入或输出时要求显式指定 Skill。
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error("当前终端无法交互，请使用 --skill <name> 指定要安装的 Skill。");
  }

  // 仅在需要菜单时加载交互模块。CI 传入 --skill 后可直接进入安装流程。
  const {
    showSkillMenu
  } = await import("./skill-menu.mjs");

  return showSkillMenu(skills.values());
}

/**
 * 创建一级安装目录，并确认它本身是普通目录。
 * 调用方先检查 .agents，再检查 skills，确保通过任意一级的符号链接都会提前报错。
 *
 * @param {string} directory - 要确认的项目目录的绝对路径。
 * @returns {Promise<void>} 目录可用时完成，文件系统错误会传回调用方。
 */
async function ensureProjectDirectory(directory) {
  await mkdir(directory, {
    recursive: true
  });

  const stat = await lstat(directory);

  if (!stat.isDirectory()) {
    throw new Error(`安装路径必须是普通目录：${directory}`);
  }
}

/**
 * 安装一个 Skill 的完整目录。工作目录同时充当同名安装的锁、临时复制位置和旧目录备份。
 * 强制更新会替换整棵目录，使新版里已移除的文件也从安装目录消失。
 *
 * @param {string} skillsDir - 当前项目的 .agents/skills 目录。
 * @param {string} name - 已在包内清单中校验过的目录名。
 * @param {string} source - 包内 Skill 源目录的绝对路径。
 * @param {boolean} force - 是否替换已有的同名普通目录。
 * @returns {Promise<boolean>} 已安装时为 true，因已有同名路径而跳过时为 false。
 */
async function installSkill(skillsDir, name, source, force) {
  const target = join(skillsDir, name);

  // 工作目录名只依赖 Skill 名称，因此同一个目标的并发安装会尝试创建同一把锁。
  const workDir = join(skillsDir, `.mt-skills-install-${name}`);

  const staged = join(workDir, "new");

  const backup = join(workDir, "previous");

  // 原子创建每个 Skill 的工作目录，避免两个 CLI 同时替换同一个目标。
  // 工作目录与目标在同一个文件系统内，复制完成后可用 rename 安装整棵目录。
  try {
    await mkdir(workDir);
  } catch (error) {
    if (error.code !== "EEXIST") {
      throw error;
    }

    throw new Error(`Skill ${name} 正在安装，或上次安装未结束。请检查 ${workDir}。`, {
      cause: error
    });
  }

  let keepBackup = false;

  try {

    // 取得同名安装锁后再检查目标，确保这里看到的是上一次安装结束后的状态。
    const existing = await statIfExists(target);

    if (existing && !force) {
      return false;
    }

    // --force 允许替换同名 Skill 目录。普通文件和符号链接需要保留，以免覆盖其他用途的内容。
    if (existing && !existing.isDirectory()) {
      throw new Error(`无法用 Skill 目录覆盖文件或符号链接：${target}`);
    }

    // 先复制完整的新版本，再移动旧版本。复制失败时旧安装仍可使用。
    await cp(source, staged, {
      recursive: true
    });

    if (existing) {

      // 先把旧目录移入工作区，为新目录腾出同名路径，并保留就地恢复的可能。
      await rename(target, backup);
    }

    try {
      await rename(staged, target);
    } catch (error) {

      // 新目录未能就位时，尽量把完整的旧目录移回原路径，再把安装错误交给 CLI。
      if (existing) {
        try {
          await rename(backup, target);
        } catch (restoreError) {

          // 系统也拒绝复原时保留备份，让用户能从错误提示中的路径取回原文件。
          keepBackup = true;

          throw new Error(`无法恢复 ${target}，原目录保留在 ${backup}（${restoreError.message}）。`, {
            cause: restoreError
          });
        }
      }

      throw error;
    }

    return true;
  } finally {

    // 跳过、安装成功或恢复成功时都释放锁并清理工作区。恢复失败时保留现场供手动取回。
    if (!keepBackup) {
      await rm(workDir, {
        recursive: true,
        force: true
      });
    }
  }
}

/**
 * CLI 入口。将本地路径限定为执行命令时所在的目录，并在写入前完成选择和校验。
 * 多个 Skill 逐个安装。已成功安装的 Skill 会保留，安装失败的 Skill 可单独重试。
 *
 * @returns {Promise<void>} 安装、帮助显示或用户主动取消结束时完成。
 */
async function main() {
  const {
    values, positionals
  } = parseArgs({

    // init 是位置参数。其余输入按声明的选项解析，未知参数会由 parseArgs 抛出错误。
    allowPositionals: true,
    options: {
      ai: {
        type: "string"
      },
      skill: {
        type: "string",
        multiple: true,
        default: []
      },
      force: {
        type: "boolean",
        default: false
      },
      help: {
        type: "boolean",
        short: "h"
      }
    }
  });

  if (values.help || process.argv.length === 2) {
    console.info(help);

    return;
  }

  if (positionals.length !== 1 || positionals[0] !== "init" || values.ai !== "codex") {
    throw new Error("请使用 mt-skills init --ai codex。运行 mt-skills --help 查看用法。");
  }

  const skills = await readBundledSkills();

  if (skills.size === 0) {
    throw new Error("安装包内没有可用的 Skill。");
  }

  const selected = await selectSkills(skills, values.skill);

  if (selected.length === 0) {
    console.info("已取消安装。");

    return;
  }

  // 确认选择后再逐级创建和检查目录，避免符号链接把写入重定向到其他位置。
  const agentsDir = join(process.cwd(), ".agents");

  const skillsDir = join(agentsDir, "skills");

  await ensureProjectDirectory(agentsDir);
  await ensureProjectDirectory(skillsDir);

  for (const name of selected) {

    // 串行安装并立即报告结果，某个 Skill 失败时不会继续写入后续目录。
    // eslint-disable-next-line no-await-in-loop
    const installed = await installSkill(skillsDir, name, skills.get(name).source, values.force);

    console.info(installed ? `已安装 .agents/skills/${name}` : `已跳过 ${name}（已存在，可用 --force 替换）`);
  }
}

try {
  await main();
} catch (error) {

  // 把参数和文件系统异常统一写入 stderr，并用退出码告知 shell 或 CI 本次安装失败。
  console.error(`mt-skills: ${error.message}`);
  process.exitCode = 1;
}
