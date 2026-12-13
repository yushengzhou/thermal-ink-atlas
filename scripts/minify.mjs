// Build-time compaction of the inlined page code (issue #42), stage A:
// comments, indentation, trailing spaces and blank lines go; every token,
// every line break between code lines (so automatic semicolon insertion reads
// the code exactly as before) and every string, template and regex literal
// stays byte for byte. No dependency: a small tokenizer that knows where
// literals start and end. The engine sources keep their comments; only the
// built pages are compact (`npm run build -- --readable` skips this).

const ID = /[\w$\u0080-￿]/;
// after these keywords a "/" starts a regex literal, not a division
const KEYWORD_BEFORE_EXPR = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);
// a ")" closing the head of one of these starts a statement, where "/" is a regex: if (ok) /x/.test(s)
const CONTROL_HEAD = new Set(['if', 'for', 'while', 'with']);

/**
 * JS with comments, leading/trailing whitespace and blank lines removed.
 * Literals (strings, templates including their text between ${...}, regexes)
 * are copied verbatim. Throws on an unterminated literal or comment.
 * onComment(text) is called for every comment dropped (tests use it to find
 * comments left in a built page).
 */
export function minifyJs(src, { onComment } = {}) {
  const out = [];
  let i = 0;
  const n = src.length;
  // last significant token, to tell a regex from a division: 'id' (identifier
  // or keyword, with its text in lastWord), 'num', 'close' () ] }), 'punct', 'lit'
  let last = 'punct';
  let lastWord = '';
  let lineStart = true; // nothing on the current output line yet (leading whitespace and blank lines are dropped)
  let pending = false; // whitespace seen between two tokens on one line: one space
  // template nesting: each entry counts the open braces of one ${...} expression
  const tpl = [];
  // open parentheses: true if the "(" opens an if/for/while/with head
  const parens = [];

  const newline = () => {
    if (!lineStart) out.push('\n');
    lineStart = true;
    pending = false;
  };
  const space = () => {
    pending = true;
  };
  const emit = (s) => {
    if (pending && !lineStart) out.push(' ');
    out.push(s);
    pending = false;
    lineStart = false;
  };

  // copy a template literal's text from the backtick (or a closing }) up to and including the closing backtick or ${
  const templateText = () => {
    let s = '';
    while (i < n) {
      const c = src[i];
      if (c === '\\') {
        s += src.slice(i, i + 2);
        i += 2;
      } else if (c === '`') {
        emit(`${s}\``);
        i++;
        last = 'lit';
        return;
      } else if (c === '$' && src[i + 1] === '{') {
        emit(`${s}\${`);
        i += 2;
        tpl.push(0);
        last = 'punct';
        return;
      } else {
        s += c;
        i++;
      }
    }
    throw new Error('minifyJs: unterminated template literal');
  };

  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '\n') {
      newline();
      i++;
    } else if (c === ' ' || c === '\t' || c === '\r') {
      space();
      i++;
    } else if (c === '/' && d === '/') {
      const j = i;
      while (i < n && src[i] !== '\n') i++;
      onComment?.(src.slice(j, i));
    } else if (c === '/' && d === '*') {
      const end = src.indexOf('*/', i + 2);
      if (end < 0) throw new Error('minifyJs: unterminated block comment');
      onComment?.(src.slice(i, end + 2));
      // a comment spanning lines counts as a line break for ASI; otherwise as a space
      if (src.slice(i, end).includes('\n')) newline();
      else space();
      i = end + 2;
    } else if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < n && src[j] !== c) {
        if (src[j] === '\\') j++;
        else if (src[j] === '\n') throw new Error('minifyJs: unterminated string');
        j++;
      }
      if (j >= n) throw new Error('minifyJs: unterminated string');
      emit(src.slice(i, j + 1));
      i = j + 1;
      last = 'lit';
    } else if (c === '`') {
      emit('`');
      i++;
      templateText();
    } else if (c === '/' && (last === 'punct' || (last === 'id' && KEYWORD_BEFORE_EXPR.has(lastWord)))) {
      // regex literal: up to the closing / outside a [...] class, then its flags
      let j = i + 1;
      let cls = false;
      while (j < n) {
        const e = src[j];
        if (e === '\\') j++;
        else if (e === '\n') throw new Error(`minifyJs: unterminated regex at ${src.slice(i, i + 40)}`);
        else if (e === '[') cls = true;
        else if (e === ']') cls = false;
        else if (e === '/' && !cls) break;
        j++;
      }
      j++;
      while (j < n && /[a-z]/i.test(src[j])) j++;
      emit(src.slice(i, j));
      i = j;
      last = 'lit';
    } else if (ID.test(c)) {
      let j = i;
      while (j < n && ID.test(src[j])) j++;
      const w = src.slice(i, j);
      emit(w);
      i = j;
      last = /^[0-9]/.test(w) ? 'num' : 'id';
      lastWord = w;
    } else if (c === '.' && /[0-9]/.test(d ?? '')) {
      let j = i + 1;
      while (j < n && /[\w]/.test(src[j])) j++;
      emit(src.slice(i, j));
      i = j;
      last = 'num';
    } else {
      // punctuation; braces also track ${...} nesting inside templates
      if (tpl.length && c === '{') tpl[tpl.length - 1]++;
      if (tpl.length && c === '}') {
        if (tpl[tpl.length - 1] === 0) {
          tpl.pop();
          emit('}');
          i++;
          templateText();
          continue;
        }
        tpl[tpl.length - 1]--;
      }
      // numbers with exponents (1e-3) are read as id-chars then '-': fine, the tokens are copied as they are
      emit(c);
      i++;
      if (c === '(') parens.push(last === 'id' && CONTROL_HEAD.has(lastWord));
      // after ")" or "]" a "/" divides, except after the ")" of a control head; after "}" (end of a
      // block, the usual case in this code) a "/" starts a regex. The build checks the result
      // token for token (scripts/build.mjs), so a wrong guess fails the build instead of the page.
      if (c === ')') last = parens.pop() ? 'punct' : 'close';
      else last = c === ']' ? 'close' : 'punct';
    }
  }
  if (tpl.length) throw new Error('minifyJs: unterminated template expression');
  newline();
  return out.join('');
}

/**
 * CSS with comments, indentation, line breaks and the spaces around { } ; , and
 * after : removed (never before a colon: "a :is(b)" is a descendant selector).
 * Strings are copied verbatim.
 */
export function minifyCss(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      if (end < 0) throw new Error('minifyCss: unterminated comment');
      out += ' ';
      i = end + 2;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      if (j >= src.length || src[j] !== c) throw new Error('minifyCss: unterminated string');
      out += src.slice(i, j + 1);
      i = j + 1;
    } else if (/\s/.test(c)) {
      if (out.length && !' {};,:'.includes(out[out.length - 1])) out += ' ';
      i++;
    } else {
      if ('{};,'.includes(c) && out.endsWith(' ')) out = out.slice(0, -1);
      if (c === '}' && out.endsWith(';')) out = out.slice(0, -1);
      // an empty value keeps its space: "--v: ;" stays a declaration, not "--v:;"
      if ((c === ';' || c === '}') && out.endsWith(':')) out += ' ';
      out += c;
      i++;
    }
  }
  return out.trim();
}
