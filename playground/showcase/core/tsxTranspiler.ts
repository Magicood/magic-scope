/**
 * 纯自研零依赖多框架实时预览编译器（支持 React TSX/JSX、Vue 3 SFC、Web Components）：
 * - 词法感知字符串、模板字符串、注释与表达式上下文，精准区分 JSX `<Tag>` 与比较运算 `a < b`
 * - 擦除常见 TypeScript 语法（interface / type / 泛型调用 / 变量与参数类型注解 / as 断言）
 * - 将 React JSX 递归下降编译为 `React.createElement(...)`，支持嵌套表达式、Fragment、展开属性与成员标签
 * - 解析 Vue 3 `<script setup>` + `<template>` + `<style>` 并自动提取模板绑定变量
 * - 解析 Web Components HTML / `<style>` / `<script>` 片段
 */

export interface CompiledReactModule {
  readonly code: string;
}

export interface ParsedVueSfc {
  readonly template: string;
  readonly scriptSetupCode: string;
  readonly bindings: string[];
  readonly styles: string;
  readonly isOptionsApi: boolean;
}

export interface ParsedWcSnippet {
  readonly html: string;
  readonly script: string;
  readonly styles: string;
}

const IDENT_START = /[A-Za-z_$]/;
const IDENT_CHAR = /[A-Za-z0-9_$-]/;
const JS_IDENT_CHAR = /[A-Za-z0-9_$]/;

const EXPR_START_KEYWORDS = new Set([
  'return',
  'case',
  'throw',
  'yield',
  'await',
  'typeof',
  'void',
  'delete',
  'in',
  'of',
  'new',
  'else',
  'export',
  'default',
  'do',
]);

const GENERIC_CALL_TARGETS = new Set([
  'useState',
  'useRef',
  'useMemo',
  'useCallback',
  'useReducer',
  'useContext',
  'createContext',
  'forwardRef',
  'memo',
  'ref',
  'reactive',
  'computed',
  'shallowRef',
  'watch',
  'Array',
  'Set',
  'Map',
  'Promise',
]);

function skipQuoted(src: string, start: number): number {
  const quote = src[start];
  let i = start + 1;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === quote) return i + 1;
    i += 1;
  }
  return src.length;
}

function skipTemplateLiteral(src: string, start: number): number {
  let i = start + 1;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '`') return i + 1;
    if (ch === '$' && src[i + 1] === '{') {
      i = skipBalanced(src, i + 1, '{', '}');
      continue;
    }
    i += 1;
  }
  return src.length;
}

function skipLineComment(src: string, start: number): number {
  const nl = src.indexOf('\n', start + 2);
  return nl === -1 ? src.length : nl + 1;
}

function skipBlockComment(src: string, start: number): number {
  const end = src.indexOf('*/', start + 2);
  return end === -1 ? src.length : end + 2;
}

function skipBalanced(src: string, start: number, open: string, close: string): number {
  let depth = 0;
  let i = start;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "'" || ch === '"') {
      i = skipQuoted(src, i);
      continue;
    }
    if (ch === '`') {
      i = skipTemplateLiteral(src, i);
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') {
      i = skipLineComment(src, i);
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      i = skipBlockComment(src, i);
      continue;
    }
    if (ch === open) depth += 1;
    else if (ch === close) {
      depth -= 1;
      if (depth <= 0) return i + 1;
    }
    i += 1;
  }
  return src.length;
}

function skipWhitespaceAndComments(src: string, start: number): number {
  let i = start;
  while (i < src.length) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      i += 1;
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') {
      i = skipLineComment(src, i);
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      i = skipBlockComment(src, i);
      continue;
    }
    break;
  }
  return i;
}

/** 扫描类型表达式直至遇到停止字符（在嵌套深度 0 处），安全忽略 `=>` 箭头类型中的 `>`。 */
function skipTypeAnnotation(src: string, start: number, stopChars: string): number {
  let i = start;
  let paren = 0;
  let bracket = 0;
  let brace = 0;
  let angle = 0;
  while (i < src.length) {
    const ch = src[i] ?? '';
    if (ch === "'" || ch === '"') {
      i = skipQuoted(src, i);
      continue;
    }
    if (ch === '`') {
      i = skipTemplateLiteral(src, i);
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') {
      i = skipLineComment(src, i);
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      i = skipBlockComment(src, i);
      continue;
    }
    if (ch === '=' && src[i + 1] === '>') {
      // 如果当前顶层遇到 `=>` 且停止符包含 `=`（如函数返回类型 `(a): Foo => ...`），在 `=>` 前停下
      if (paren === 0 && bracket === 0 && brace === 0 && angle === 0 && stopChars.includes('=')) {
        break;
      }
      i += 2;
      continue;
    }
    if (paren === 0 && bracket === 0 && brace === 0 && angle === 0 && stopChars.includes(ch)) {
      break;
    }
    if (ch === '(') paren += 1;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === '[') bracket += 1;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);
    else if (ch === '{') brace += 1;
    else if (ch === '}') brace = Math.max(0, brace - 1);
    else if (ch === '<') angle += 1;
    else if (ch === '>') angle = Math.max(0, angle - 1);
    i += 1;
  }
  return i;
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, '\u00A0')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function cleanJsxText(raw: string): string {
  const lines = raw.split(/\r?\n/);
  if (lines.length === 1) {
    return decodeHtmlEntities(raw);
  }
  const cleaned: string[] = [];
  for (let idx = 0; idx < lines.length; idx += 1) {
    let line = lines[idx] ?? '';
    if (idx > 0) line = line.replace(/^[ \t]+/, '');
    if (idx < lines.length - 1) line = line.replace(/[ \t]+$/, '');
    if (line.length > 0) cleaned.push(line);
  }
  return decodeHtmlEntities(cleaned.join(' '));
}

/**
 * 预处理 TypeScript 顶层声明、import / export 与类型注解，为 JSX 递归编译器提供干净的 JS。
 */
export function stripTypeScriptAndRewriteModules(
  source: string,
  options: { isScriptSetup?: boolean } = {},
): string {
  let code = source.replace(/\r\n/g, '\n');

  // 1. 剥离单行/多行 `import type ...` 与纯样式副作用导入 `import '...css'`
  code = code.replace(/^[ \t]*import\s+type\s+[\s\S]*?from\s+['"][^'"]+['"];?[ \t]*$/gm, '');
  code = code.replace(/^[ \t]*import\s+['"][^'"]+\.(?:css|scss|less)['"];?[ \t]*$/gm, '');

  // 2. 重写标准 ESM import 为 __msRequire(...)
  code = code.replace(
    /^[ \t]*import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"];?[ \t]*$/gm,
    (_m, clause: string, modPath: string) => {
      const trimmed = clause.trim();
      if (!trimmed) return '';
      // `import * as Foo from 'mod'`
      const nsMatch = trimmed.match(/^\*\s+as\s+([A-Za-z_$][A-Za-z0-9_$]*)$/);
      if (nsMatch?.[1]) {
        return `const ${nsMatch[1]} = __msRequire(${JSON.stringify(modPath)});`;
      }
      // `import Default, { a, b as c } from 'mod'` 或 `{ a, type Foo, b }` 或 `Default`
      const braceIdx = trimmed.indexOf('{');
      const parts: string[] = [];
      if (braceIdx === -1) {
        parts.push(
          `const ${trimmed} = (__msRequire(${JSON.stringify(modPath)}).default ?? __msRequire(${JSON.stringify(modPath)}));`,
        );
      } else {
        const before = trimmed.slice(0, braceIdx).replace(/,\s*$/, '').trim();
        const inside = trimmed.slice(braceIdx + 1, trimmed.lastIndexOf('}'));
        if (before) {
          parts.push(
            `const ${before} = (__msRequire(${JSON.stringify(modPath)}).default ?? __msRequire(${JSON.stringify(modPath)}));`,
          );
        }
        const specifiers = inside
          .split(',')
          .map((s) => s.trim())
          .filter((s) => s && !/^type\s+/.test(s))
          .map((s) => s.replace(/^([A-Za-z_$][A-Za-z0-9_$]*)\s+as\s+/, '$1: '));
        if (specifiers.length > 0) {
          parts.push(
            `const { ${specifiers.join(', ')} } = __msRequire(${JSON.stringify(modPath)});`,
          );
        }
      }
      return parts.join('\n');
    },
  );

  // 3. 剥离顶层 interface / type 声明（精确跳过嵌套花括号）
  code = stripInterfaceAndTypeBlocks(code);

  // 4. 剥离泛型调用（useState<string>(...) / ref<number>(...) 等）与参数/变量类型注解
  code = stripInlineTypeAnnotations(code);

  if (options.isScriptSetup) {
    return code;
  }

  // 5. 重写 export default / export function / export const
  const exportedNames: string[] = [];
  code = code.replace(
    /^[ \t]*export\s+default\s+function\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm,
    (_m, name: string) => {
      exportedNames.push(`__msDefault = ${name};`);
      return `function ${name}`;
    },
  );
  code = code.replace(/^[ \t]*export\s+default\s+/gm, '__msDefault = ');
  code = code.replace(
    /^[ \t]*export\s+(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm,
    (m, name: string) => {
      exportedNames.push(`__msExports.${name} = ${name};`);
      return m.replace(/^([ \t]*)export\s+/, '$1');
    },
  );
  code = code.replace(
    /^[ \t]*export\s+(const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm,
    (_m, kind: string, name: string) => {
      exportedNames.push(`__msExports.${name} = ${name};`);
      return `${kind} ${name}`;
    },
  );
  code = code.replace(/^[ \t]*export\s*\{[^}]*\};?[ \t]*$/gm, '');

  if (exportedNames.length > 0) {
    code = `${code}\n${exportedNames.join('\n')}`;
  }
  return code;
}

function stripInterfaceAndTypeBlocks(src: string): string {
  let out = '';
  let i = 0;
  let lineStart = true;

  while (i < src.length) {
    const ch = src[i] ?? '';
    if (ch === "'" || ch === '"') {
      const end = skipQuoted(src, i);
      out += src.slice(i, end);
      i = end;
      lineStart = false;
      continue;
    }
    if (ch === '`') {
      const end = skipTemplateLiteral(src, i);
      out += src.slice(i, end);
      i = end;
      lineStart = false;
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') {
      const end = skipLineComment(src, i);
      out += src.slice(i, end);
      i = end;
      lineStart = true;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      const end = skipBlockComment(src, i);
      out += src.slice(i, end);
      i = end;
      continue;
    }

    if (lineStart) {
      const slice = src.slice(i);
      const ifaceMatch = slice.match(
        /^[ \t]*(?:export\s+)?interface\s+[A-Za-z_$][A-Za-z0-9_$]*(?:<[^>{]*>)?(?:\s+extends\s+[^{]+)?\s*\{/,
      );
      if (ifaceMatch) {
        const bracePos = i + ifaceMatch[0].length - 1;
        i = skipBalanced(src, bracePos, '{', '}');
        out += '\n';
        lineStart = true;
        continue;
      }

      const typeMatch = slice.match(
        /^[ \t]*(?:export\s+)?type\s+[A-Za-z_$][A-Za-z0-9_$]*(?:<[^>=]*>)?\s*=/,
      );
      if (typeMatch) {
        let j = i + typeMatch[0].length;
        let depth = 0;
        while (j < src.length) {
          const c = src[j];
          if (c === "'" || c === '"') {
            j = skipQuoted(src, j);
            continue;
          }
          if (c === '{' || c === '(' || c === '[') depth += 1;
          else if (c === '}' || c === ')' || c === ']') depth = Math.max(0, depth - 1);
          else if (c === ';' && depth === 0) {
            j += 1;
            break;
          } else if (c === '\n' && depth === 0) {
            const nextNonWs = skipWhitespaceAndComments(src, j + 1);
            const nc = src[nextNonWs];
            if (nc !== '|' && nc !== '&') {
              j += 1;
              break;
            }
          }
          j += 1;
        }
        i = j;
        out += '\n';
        lineStart = true;
        continue;
      }
    }

    out += ch;
    if (ch === '\n') lineStart = true;
    else if (ch !== ' ' && ch !== '\t') lineStart = false;
    i += 1;
  }
  return out;
}

function stripInlineTypeAnnotations(src: string): string {
  let out = '';
  let i = 0;

  while (i < src.length) {
    const ch = src[i] ?? '';
    if (ch === "'" || ch === '"') {
      const end = skipQuoted(src, i);
      out += src.slice(i, end);
      i = end;
      continue;
    }
    if (ch === '`') {
      const end = skipTemplateLiteral(src, i);
      out += src.slice(i, end);
      i = end;
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') {
      const end = skipLineComment(src, i);
      out += src.slice(i, end);
      i = end;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      const end = skipBlockComment(src, i);
      out += src.slice(i, end);
      i = end;
      continue;
    }

    // 1. 变量类型注解：`const foo: SomeType =` 或 `let x: number;`
    if (IDENT_START.test(ch)) {
      let j = i;
      while (j < src.length && JS_IDENT_CHAR.test(src[j] ?? '')) j += 1;
      const word = src.slice(i, j);

      if (word === 'const' || word === 'let' || word === 'var') {
        const afterKw = skipWhitespaceAndComments(src, j);
        const nameStart = afterKw;
        let nameEnd = nameStart;
        if (src[nameStart] && IDENT_START.test(src[nameStart])) {
          while (nameEnd < src.length && JS_IDENT_CHAR.test(src[nameEnd] ?? '')) nameEnd += 1;
          const afterName = skipWhitespaceAndComments(src, nameEnd);
          if (src[afterName] === ':') {
            const typeEnd = skipTypeAnnotation(src, afterName + 1, '=;\n');
            out += src.slice(i, nameEnd);
            i = typeEnd;
            continue;
          }
        }
      }

      // 2. `function foo<T>(a: Type, b?: Type): RetType {`
      if (word === 'function') {
        const afterFn = skipWhitespaceAndComments(src, j);
        let p = afterFn;
        while (p < src.length && JS_IDENT_CHAR.test(src[p] ?? '')) p += 1;
        p = skipWhitespaceAndComments(src, p);
        const beforeGeneric = p;
        if (src[p] === '<') {
          p = skipBalanced(src, p, '<', '>');
          p = skipWhitespaceAndComments(src, p);
        }
        if (src[p] === '(') {
          const parenEnd = skipBalanced(src, p, '(', ')');
          const rawParams = src.slice(p + 1, parenEnd - 1);
          const cleanParams = stripParamListTypes(rawParams);
          const afterParen = skipWhitespaceAndComments(src, parenEnd);
          let bodyStart = afterParen;
          if (src[afterParen] === ':') {
            bodyStart = skipTypeAnnotation(src, afterParen + 1, '{');
          }
          out += `${src.slice(i, beforeGeneric)}(${cleanParams})`;
          i = bodyStart;
          continue;
        }
      }

      // 3. 泛型函数调用：`useState<string>('a')` / `ref<Item[]>([])` / `React.useState<...>(...)`
      if (GENERIC_CALL_TARGETS.has(word)) {
        const afterWord = skipWhitespaceAndComments(src, j);
        if (src[afterWord] === '<') {
          const afterAngle = skipBalanced(src, afterWord, '<', '>');
          const afterGeneric = skipWhitespaceAndComments(src, afterAngle);
          if (src[afterGeneric] === '(') {
            out += word;
            i = afterGeneric;
            continue;
          }
        }
      }

      // 4. `as const` / `as SomeType`
      if (word === 'as') {
        const prev = out.trimEnd();
        const prevCh = prev[prev.length - 1] ?? '';
        if (/[A-Za-z0-9_$)'"`\]]/.test(prevCh)) {
          const afterAs = skipWhitespaceAndComments(src, j);
          if (
            src.slice(afterAs).startsWith('const') &&
            !JS_IDENT_CHAR.test(src[afterAs + 5] ?? '')
          ) {
            i = afterAs + 5;
            continue;
          }
          const typeEnd = skipTypeAnnotation(src, afterAs, ',;)\n]}');
          i = typeEnd;
          continue;
        }
      }

      out += word;
      i = j;
      continue;
    }

    // 5. 箭头函数参数与返回类型：`(e: React.ChangeEvent<...>): void =>`
    if (ch === '(') {
      const parenEnd = skipBalanced(src, i, '(', ')');
      const afterParen = skipWhitespaceAndComments(src, parenEnd);
      let arrowCheck = afterParen;
      let hasRetType = false;
      if (src[afterParen] === ':') {
        const retEnd = skipTypeAnnotation(src, afterParen + 1, '={;\n');
        arrowCheck = skipWhitespaceAndComments(src, retEnd);
        hasRetType = true;
      }
      if (src[arrowCheck] === '=' && src[arrowCheck + 1] === '>') {
        const rawParams = src.slice(i + 1, parenEnd - 1);
        const cleanParams = stripParamListTypes(rawParams);
        out += `(${cleanParams})${hasRetType ? ' ' : src.slice(parenEnd, arrowCheck)}`;
        i = arrowCheck;
        continue;
      }
    }

    out += ch;
    i += 1;
  }

  return out;
}

/** 剥离函数形参列表中的 `: Type` 与可选 `?`，保留默认值 `= expr` 与对象解构 `{ a, b }`。 */
function stripParamListTypes(params: string): string {
  if (!params.includes(':')) return params;
  const parts: string[] = [];
  let start = 0;
  let paren = 0;
  let bracket = 0;
  let brace = 0;
  let angle = 0;

  const pushPart = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    // 找顶层 `:`（忽略解构 `{ a: alias }` 内部的冒号，只在解构/标识符之后出现）
    let p = 0;
    let dParen = 0;
    let dBracket = 0;
    let dBrace = 0;
    let dAngle = 0;
    let colonIdx = -1;
    let eqIdx = -1;
    while (p < trimmed.length) {
      const c = trimmed[p];
      if (c === "'" || c === '"') {
        p = skipQuoted(trimmed, p);
        continue;
      }
      if (c === '(') dParen += 1;
      else if (c === ')') dParen = Math.max(0, dParen - 1);
      else if (c === '[') dBracket += 1;
      else if (c === ']') dBracket = Math.max(0, dBracket - 1);
      else if (c === '{') dBrace += 1;
      else if (c === '}') dBrace = Math.max(0, dBrace - 1);
      else if (c === '<') dAngle += 1;
      else if (c === '>') dAngle = Math.max(0, dAngle - 1);
      else if (dParen === 0 && dBracket === 0 && dBrace === 0 && dAngle === 0) {
        if (c === ':' && colonIdx === -1) colonIdx = p;
        else if (c === '=' && trimmed[p + 1] !== '>' && eqIdx === -1) {
          eqIdx = p;
          break;
        }
      }
      p += 1;
    }

    if (colonIdx !== -1) {
      const head = trimmed
        .slice(0, colonIdx)
        .replace(/\?\s*$/, '')
        .trim();
      const tail = eqIdx !== -1 ? ` ${trimmed.slice(eqIdx).trim()}` : '';
      parts.push(`${head}${tail}`);
    } else {
      parts.push(trimmed.replace(/^([A-Za-z_$][A-Za-z0-9_$]*)\?$/, '$1'));
    }
  };

  for (let i = 0; i < params.length; i += 1) {
    const c = params[i];
    if (c === "'" || c === '"') {
      i = skipQuoted(params, i) - 1;
      continue;
    }
    if (c === '(') paren += 1;
    else if (c === ')') paren = Math.max(0, paren - 1);
    else if (c === '[') bracket += 1;
    else if (c === ']') bracket = Math.max(0, bracket - 1);
    else if (c === '{') brace += 1;
    else if (c === '}') brace = Math.max(0, brace - 1);
    else if (c === '<') angle += 1;
    else if (c === '>') angle = Math.max(0, angle - 1);
    else if (c === ',' && paren === 0 && bracket === 0 && brace === 0 && angle === 0) {
      pushPart(params.slice(start, i));
      start = i + 1;
    }
  }
  pushPart(params.slice(start));
  return parts.join(', ');
}

/** 递归下降 JSX 编译器：将任意合法 JSX/Fragment 表达式转为 `React.createElement(...)`。 */
export function compileJsxExpressions(src: string): string {
  let out = '';
  let i = 0;
  let canStartJsx = true;

  const parseJsxElement = (start: number): { code: string; end: number } => {
    let p = start + 1; // 跳过 '<'
    // 1. Fragment `<>...</>`
    if (src[p] === '>') {
      p += 1;
      const children = parseJsxChildren(p, '');
      const args = ['__msReact.Fragment', 'null', ...children.items];
      return { code: `__msReact.createElement(${args.join(', ')})`, end: children.end };
    }

    // 2. 标签名（支持 `div`、`Card`、`Card.Header`、`svg` 等）
    const tagStart = p;
    while (p < src.length && (IDENT_CHAR.test(src[p] ?? '') || src[p] === '.')) p += 1;
    const tagName = src.slice(tagStart, p);
    const isIntrinsic = !tagName.includes('.') && /^[a-z]/.test(tagName);
    const tagExpr = isIntrinsic ? JSON.stringify(tagName) : tagName;

    // 3. 解析属性列表
    const propEntries: string[] = [];
    while (p < src.length) {
      p = skipWhitespaceAndComments(src, p);
      const c = src[p];
      if (!c || c === '>' || (c === '/' && src[p + 1] === '>')) break;

      if (c === '{') {
        const exprEnd = skipBalanced(src, p, '{', '}');
        const inner = src.slice(p + 1, exprEnd - 1).trim();
        if (inner.startsWith('...')) {
          propEntries.push(`...(${compileJsxExpressions(inner.slice(3))})`);
        }
        p = exprEnd;
        continue;
      }

      const attrStart = p;
      while (p < src.length && (IDENT_CHAR.test(src[p] ?? '') || src[p] === ':')) p += 1;
      const attrName = src.slice(attrStart, p);
      if (!attrName) {
        p += 1;
        continue;
      }
      const keyCode = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(attrName)
        ? attrName
        : JSON.stringify(attrName);

      p = skipWhitespaceAndComments(src, p);
      if (src[p] !== '=') {
        propEntries.push(`${keyCode}: true`);
        continue;
      }
      p = skipWhitespaceAndComments(src, p + 1);
      const vc = src[p];
      if (vc === '"' || vc === "'") {
        const endStr = skipQuoted(src, p);
        propEntries.push(`${keyCode}: ${src.slice(p, endStr)}`);
        p = endStr;
      } else if (vc === '{') {
        const endBrace = skipBalanced(src, p, '{', '}');
        const rawExpr = src.slice(p + 1, endBrace - 1);
        propEntries.push(`${keyCode}: (${compileJsxExpressions(rawExpr)})`);
        p = endBrace;
      }
    }

    const propsExpr = propEntries.length > 0 ? `{ ${propEntries.join(', ')} }` : 'null';

    // 自闭合 `<Tag />`
    if (src[p] === '/' && src[p + 1] === '>') {
      return { code: `__msReact.createElement(${tagExpr}, ${propsExpr})`, end: p + 2 };
    }
    if (src[p] === '>') {
      p += 1;
    }

    const children = parseJsxChildren(p, tagName);
    const args = [tagExpr, propsExpr, ...children.items];
    return { code: `__msReact.createElement(${args.join(', ')})`, end: children.end };
  };

  const parseJsxChildren = (
    start: number,
    closingTag: string,
  ): { items: string[]; end: number } => {
    const items: string[] = [];
    let p = start;
    let textStart = p;

    const flushText = (endIdx: number) => {
      if (endIdx <= textStart) return;
      const cleaned = cleanJsxText(src.slice(textStart, endIdx));
      if (cleaned.length > 0) {
        items.push(JSON.stringify(cleaned));
      }
    };

    while (p < src.length) {
      const c = src[p];
      if (c === '<' && src[p + 1] === '/') {
        flushText(p);
        const closeEnd = src.indexOf('>', p + 2);
        return { items, end: closeEnd === -1 ? src.length : closeEnd + 1 };
      }
      if (c === '<' && (src[p + 1] === '>' || IDENT_START.test(src[p + 1] ?? ''))) {
        flushText(p);
        const child = parseJsxElement(p);
        items.push(child.code);
        p = child.end;
        textStart = p;
        continue;
      }
      if (c === '{') {
        flushText(p);
        const endBrace = skipBalanced(src, p, '{', '}');
        const inner = src.slice(p + 1, endBrace - 1).trim();
        // 忽略 JSX 注释 `{/* ... */}` 或空表达式
        const withoutComments = inner.replace(/\/\*[\s\S]*?\*\//g, '').trim();
        if (withoutComments.length > 0) {
          items.push(`(${compileJsxExpressions(inner)})`);
        }
        p = endBrace;
        textStart = p;
        continue;
      }
      p += 1;
    }

    flushText(p);
    void closingTag;
    return { items, end: p };
  };

  while (i < src.length) {
    const ch = src[i] ?? '';
    if (ch === "'" || ch === '"') {
      const end = skipQuoted(src, i);
      out += src.slice(i, end);
      i = end;
      canStartJsx = false;
      continue;
    }
    if (ch === '`') {
      const end = skipTemplateLiteral(src, i);
      out += src.slice(i, end);
      i = end;
      canStartJsx = false;
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') {
      const end = skipLineComment(src, i);
      out += src.slice(i, end);
      i = end;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      const end = skipBlockComment(src, i);
      out += src.slice(i, end);
      i = end;
      continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      out += ch;
      i += 1;
      continue;
    }

    if (
      ch === '<' &&
      canStartJsx &&
      (src[i + 1] === '>' || (src[i + 1] !== undefined && IDENT_START.test(src[i + 1] ?? '')))
    ) {
      const el = parseJsxElement(i);
      out += el.code;
      i = el.end;
      canStartJsx = false;
      continue;
    }

    if (IDENT_START.test(ch)) {
      let j = i;
      while (j < src.length && JS_IDENT_CHAR.test(src[j] ?? '')) j += 1;
      const word = src.slice(i, j);
      out += word;
      i = j;
      canStartJsx = EXPR_START_KEYWORDS.has(word);
      continue;
    }

    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < src.length && /[0-9a-fA-FxXoObB._]/.test(src[j] ?? '')) j += 1;
      out += src.slice(i, j);
      i = j;
      canStartJsx = false;
      continue;
    }

    // 箭头 `=>` 后面可直接跟 JSX
    if (ch === '=' && src[i + 1] === '>') {
      out += '=>';
      i += 2;
      canStartJsx = true;
      continue;
    }

    out += ch;
    i += 1;
    canStartJsx = '([,{:?=!;&|+-*/%'.includes(ch);
  }

  return out;
}

/** 完整编译 React TSX/JSX 代码为可执行函数体（内部使用 __msReact 避免与用户 `import React` 冲突）。 */
export function compileReactTsx(source: string): CompiledReactModule {
  const stripped = stripTypeScriptAndRewriteModules(source);
  const compiled = compileJsxExpressions(stripped);
  const declaresReact = /\b(?:const|let|var|function)\s+React\b/.test(compiled);
  return {
    code: [
      declaresReact ? '' : 'const React = __msReact;',
      'let __msDefault = null;',
      'const __msExports = {};',
      compiled,
      'return __msDefault || __msExports.GeneratedPreview || __msExports.GeneratedPage || __msExports.App || __msExports.Demo || Object.values(__msExports).find((v) => typeof v === "function") || null;',
    ]
      .filter(Boolean)
      .join('\n'),
  };
}

/** 解析 Vue 3 单文件组件（SFC `<script setup>` + `<template>` + `<style>`）。 */
export function parseVueSfc(source: string): ParsedVueSfc {
  const tplMatch = source.match(/<template(?:\s[^>]*)?>([\s\S]*)<\/template>/i);
  const setupMatch = source.match(/<script\b[^>]*\bsetup\b[^>]*>([\s\S]*?)<\/script>/i);
  const plainScriptMatch = !setupMatch
    ? source.match(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/i)
    : null;
  const styleMatches = [...source.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/gi)];
  const styles = styleMatches.map((m) => m[1] ?? '').join('\n');

  const template = (tplMatch?.[1] ?? '').trim();
  const rawScript = (setupMatch?.[1] ?? plainScriptMatch?.[1] ?? '').trim();
  const isOptionsApi = Boolean(
    !setupMatch && plainScriptMatch && /export\s+default/.test(rawScript),
  );

  const cleanedScript = rawScript
    ? stripTypeScriptAndRewriteModules(rawScript, { isScriptSetup: !isOptionsApi })
    : '';

  const bindings = new Set<string>();
  if (!isOptionsApi && cleanedScript) {
    // 收集顶层声明变量与函数名，供 Vue setup() 自动返回暴露给 <template>
    for (const m of cleanedScript.matchAll(
      /^[ \t]*(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=/gm,
    )) {
      if (m[1]) bindings.add(m[1]);
    }
    for (const m of cleanedScript.matchAll(/^[ \t]*(?:const|let|var)\s+\{([^}]+)\}\s*=/gm)) {
      for (const spec of (m[1] ?? '').split(',')) {
        const part = spec.trim();
        if (!part) continue;
        const alias = part.includes(':') ? part.split(':')[1]?.trim() : part.split('=')[0]?.trim();
        if (alias && /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(alias)) bindings.add(alias);
      }
    }
    for (const m of cleanedScript.matchAll(
      /^[ \t]*(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/gm,
    )) {
      if (m[1]) bindings.add(m[1]);
    }
  }

  return {
    template: template || '<div style="padding:1rem;color:var(--ms-color-fg)">空模板</div>',
    scriptSetupCode: cleanedScript,
    bindings: [...bindings],
    styles,
    isOptionsApi,
  };
}

/** 解析 Web Components 片段（支持纯 HTML + `<style>` + `<script>` 或 JS 模板字面量）。 */
export function parseWebComponentSnippet(source: string): ParsedWcSnippet {
  const styleMatches = [...source.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/gi)];
  const styles = styleMatches.map((m) => m[1] ?? '').join('\n');

  const scriptMatches = [...source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  let script = scriptMatches.map((m) => m[1] ?? '').join('\n');

  let html = source
    .replace(/<style(?:\s[^>]*)?>[\s\S]*?<\/style>/gi, '')
    .replace(/<script(?:\s[^>]*)?>[\s\S]*?<\/script>/gi, '')
    .replace(/<!doctype[^>]*>/gi, '')
    .replace(/<\/?(?:html|head|body|meta|title|link)[^>]*>/gi, '')
    .trim();

  // 如果整段是 JS（含 registerAll + HTML 注释或 innerHTML 模板）
  if (!/<[a-z][a-z0-9-]*[\s>]/i.test(html) && /import\s+/.test(source)) {
    const tplMatch = source.match(/`([\s\S]*?<ms-[a-z0-9-]+[\s\S]*?)`/i);
    if (tplMatch?.[1]) {
      html = tplMatch[1].trim();
    } else {
      const commentHtml = source.match(/<!--[\s\S]*?-->\s*(<[\s\S]+>)/);
      html = commentHtml?.[1]?.trim() ?? '';
    }
    script = source;
  }

  // 剥离脚本中的 import 与 registerAll()（展示站已全局注册全部 111 个 <ms-*> 元素）
  script = script
    .replace(/^[ \t]*import\s+[\s\S]*?(?:from\s+['"][^'"]+['"]|['"][^'"]+['"]);?[ \t]*$/gm, '')
    .replace(/\bregisterAll\s*\(\s*\)\s*;?/g, '')
    .trim();

  return { html, script, styles };
}
