// Lint-level source guards, not proof of NFR-7 or NFR-8: the CSP in index.html is the
// browser-side enforcement. This file holds the banned-token arrays and is excluded from its own scan.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import * as constants from '../src/billing-constants.js';

const ROOT_URL = new URL('../', import.meta.url);
const SELF_NAME = 'static-guards.test.js';

// Part 1: scan engine and banned patterns (NFR-7, NFR-8, NFR-10).

const BANNED_IN_SRC = [
  { name: 'eval', pattern: /\beval\s*\(/ },
  { name: 'new Function', pattern: /\bnew\s+Function\b/ },
  { name: 'innerHTML', pattern: /\.innerHTML\b/ },
  { name: 'outerHTML', pattern: /\.outerHTML\b/ },
  { name: 'insertAdjacentHTML', pattern: /\binsertAdjacentHTML\b/ },
  { name: 'document.write', pattern: /\bdocument\.write\b/ },
  { name: 'fetch', pattern: /\bfetch\s*\(/ },
  { name: 'XMLHttpRequest', pattern: /\bXMLHttpRequest\b/ },
  { name: 'WebSocket', pattern: /\bWebSocket\b/ },
  { name: 'sendBeacon', pattern: /\bsendBeacon\b/ },
  { name: 'dynamic import', pattern: /\bimport\s*\(/ },
  { name: 'string timers', pattern: /\b(setTimeout|setInterval)\s*\(/ },
  { name: 'localStorage', pattern: /\blocalStorage\b/ },
  { name: 'sessionStorage', pattern: /\bsessionStorage\b/ },
  { name: 'indexedDB', pattern: /\bindexedDB\b/ },
  { name: 'document.cookie', pattern: /\bdocument\.cookie\b/ },
  { name: 'process.env', pattern: /\bprocess\.env\b/, alsoInScripts: true },
];

const BANNED_IN_TESTS = [
  { name: 'Date.now', pattern: /\bDate\.now\b/ },
  { name: 'new Date', pattern: /\bnew\s+Date\b/ },
  { name: 'Math.random', pattern: /\bMath\.random\b/ },
  { name: 'setTimeout', pattern: /\bsetTimeout\s*\(/ },
  { name: 'fetch', pattern: /\bfetch\s*\(/ },
];

const LEAK_PATTERNS = [
  { name: 'github token prefix', pattern: /ghp_/ },
  { name: 'aws key prefix', pattern: /AKIA/ },
  { name: 'private key header', pattern: /-----BEGIN/ },
  { name: 'bearer header', pattern: /Bearer / },
  { name: 'drive-letter path', pattern: /(?<![A-Za-z0-9])[A-Za-z]:[\\/]/ },
  { name: 'users path', pattern: /\/Users\// },
  { name: 'home path', pattern: /\/home\// },
];

/** Removes // and block comments while keeping string contents, so comments cannot cause a match. */
function stripComments(source) {
  let out = '';
  let quote = null;
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];
    if (quote !== null) {
      out += ch;
      if (ch === '\\') {
        out += next ?? '';
        i += 2;
        continue;
      }
      // A quote that never closes on its line (for example inside a regex literal) must not leak further.
      if (ch === quote || (ch === '\n' && quote !== '`')) {
        quote = null;
      }
      i += 1;
      continue;
    }
    if (ch === '/' && next === '/') {
      const lineEnd = source.indexOf('\n', i);
      i = lineEnd === -1 ? source.length : lineEnd;
      continue;
    }
    if (ch === '/' && next === '*') {
      const close = source.indexOf('*/', i + 2);
      out += ' ';
      i = close === -1 ? source.length : close + 2;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function findMatches(source, banned) {
  return banned.filter(({ pattern }) => pattern.test(source)).map(({ name }) => name);
}

function readText(relativePath) {
  return readFileSync(new URL(relativePath, ROOT_URL), 'utf8');
}

function listFiles(relativeDir, extension) {
  return readdirSync(new URL(relativeDir, ROOT_URL), { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(extension))
    .map((entry) => `${relativeDir}${entry.name}`)
    .sort();
}

const SRC_JS = listFiles('src/', '.js');
const SRC_CSS = listFiles('src/', '.css');
const SCRIPTS_JS = listFiles('scripts/', '.js');
const OTHER_TESTS_JS = [...listFiles('tests/', '.js'), ...listFiles('tests/helpers/', '.js')].filter(
  (file) => !file.endsWith(`/${SELF_NAME}`),
);

function scanFiles(files, banned) {
  return files.flatMap((file) =>
    findMatches(stripComments(readText(file)), banned).map((name) => `${file}: ${name}`),
  );
}

describe('guard self-checks: the scan cannot pass by scanning nothing (NFR-7, NFR-10)', () => {
  const callWord = 'fetch';

  test('nfr8_lint_snippet_with_a_call_in_code_is_flagged', () => {
    const snippet = `const u = 'http://example.com'; ${callWord}(u);`;
    assert.deepEqual(findMatches(stripComments(snippet), BANNED_IN_SRC), ['fetch']);
  });

  test('nfr8_lint_comments_mentioning_the_call_are_not_flagged', () => {
    const lineComment = `// we never ${callWord}(data) here\nconst a = 1;`;
    const blockComment = `/* ${callWord}(x) */ const b = 2;`;
    assert.deepEqual(findMatches(stripComments(lineComment), BANNED_IN_SRC), []);
    assert.deepEqual(findMatches(stripComments(blockComment), BANNED_IN_SRC), []);
  });

  test('nfr8_lint_similar_words_are_not_flagged', () => {
    const snippet = 'function evaluate(x) {}\nconst retrieval = prefetch(1);\nretrieval(2);\nprefetch(3);';
    assert.deepEqual(findMatches(stripComments(snippet), BANNED_IN_SRC), []);
  });

  test('nfr7_lint_stripping_keeps_strings_and_code_after_a_url_string', () => {
    const snippet = `const s = "a//b"; el.${'inner'}HTML = s; // trailing`;
    assert.deepEqual(findMatches(stripComments(snippet), BANNED_IN_SRC), ['innerHTML']);
  });

  test('nfr7_lint_timer_pattern_matches_both_timer_names', () => {
    assert.deepEqual(findMatches('setTimeout(f, 1)', BANNED_IN_SRC), ['string timers']);
    assert.deepEqual(findMatches('setInterval(f, 1)', BANNED_IN_SRC), ['string timers']);
  });

  test('nfr10_scan_lists_are_non_empty_and_exclude_the_guard_file', () => {
    assert.ok(SRC_JS.length > 0, 'src/*.js list is empty');
    assert.ok(SRC_CSS.length > 0, 'src/*.css list is empty');
    assert.ok(SCRIPTS_JS.length > 0, 'scripts/*.js list is empty');
    assert.ok(OTHER_TESTS_JS.length > 0, 'tests/*.js list is empty');
    assert.equal(OTHER_TESTS_JS.some((file) => file.endsWith(SELF_NAME)), false);
    assert.ok(readText('index.html').length > 0);
  });
});

describe('static source guard, lint-level (NFR-7, NFR-8, NFR-10)', () => {
  test('nfr7_nfr8_lint_src_has_no_banned_api_patterns', () => {
    assert.deepEqual(scanFiles(SRC_JS, BANNED_IN_SRC), []);
  });

  test('nfr8_lint_scripts_have_no_process_env_read', () => {
    const forScripts = BANNED_IN_SRC.filter((entry) => entry.alsoInScripts === true);
    assert.equal(forScripts.length, 1);
    assert.deepEqual(scanFiles(SCRIPTS_JS, forScripts), []);
  });

  test('nfr10_lint_other_tests_have_no_time_random_or_network_calls', () => {
    assert.deepEqual(scanFiles(OTHER_TESTS_JS, BANNED_IN_TESTS), []);
  });
});

// Part 2: messages and leakage (NFR-3, NFR-7, NFR-8).

function withCommas(digits) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatLimitCents(cents) {
  const whole = cents / constants.CENTS_PER_UNIT;
  const fraction = String(cents % constants.CENTS_PER_UNIT).padStart(2, '0');
  return `${withCommas(String(whole))}.${fraction}`;
}

describe('message and leakage guards (NFR-3, NFR-7, NFR-8)', () => {
  const messageEntries = Object.entries(constants).filter(([name]) => name.endsWith('_MESSAGE'));

  test('nfr3_there_are_six_message_constants', () => {
    assert.equal(messageEntries.length, 6);
  });

  for (const [name, text] of messageEntries) {
    test(`nfr3_${name.toLowerCase()}_is_short_and_ends_with_exactly_one_period`, () => {
      assert.equal(typeof text, 'string');
      assert.ok(text.length > 0 && text.length <= 80, `length ${text.length}`);
      assert.ok(text.endsWith('.'), 'must end with a period');
      assert.equal(text.endsWith('..'), false, 'must not end with two periods');
    });
  }

  test('fr8_msg4_number_equals_max_price_formatted_with_commas', () => {
    assert.equal(formatLimitCents(constants.MAX_PRICE_CENTS), '999,999.99');
    assert.ok(constants.PRICE_TOO_LARGE_MESSAGE.endsWith(` ${formatLimitCents(constants.MAX_PRICE_CENTS)}.`));
  });

  test('fr10_msg6_number_equals_max_quantity_formatted_with_commas', () => {
    assert.equal(withCommas(String(constants.MAX_QUANTITY)), '99,999');
    assert.ok(constants.QUANTITY_TOO_LARGE_MESSAGE.endsWith(` ${withCommas(String(constants.MAX_QUANTITY))}.`));
  });

  test('nfr8_lint_leak_patterns_catch_seeded_fake_values', () => {
    const fakeToken = `${'ghp'}_FAKE0000`;
    const fakePath = `${'C'}:\\work\\file`;
    assert.deepEqual(findMatches(fakeToken, LEAK_PATTERNS), ['github token prefix']);
    assert.deepEqual(findMatches(fakePath, LEAK_PATTERNS), ['drive-letter path']);
    assert.deepEqual(findMatches('http://127.0.0.1:8080', LEAK_PATTERNS), []);
  });

  test('nfr8_lint_src_scripts_and_index_html_have_no_token_or_absolute_path', () => {
    const files = [...SRC_JS, ...SRC_CSS, ...SCRIPTS_JS, 'index.html'];
    assert.ok(files.length >= 10, 'scan list is unexpectedly small');
    const hits = files.flatMap((file) =>
      findMatches(readText(file), LEAK_PATTERNS).map((name) => `${file}: ${name}`),
    );
    assert.deepEqual(hits, []);
  });
});

// Part 3: HTML tag extractor and assertions (FR-1 to FR-3, NFR-1, NFR-3, NFR-4, NFR-5, NFR-7, NFR-8).

const RAW_TEXT_TAGS = new Set(['script', 'style']);
const TAG_NAME = /^[A-Za-z][A-Za-z0-9-]*/;
const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

function findTagEnd(html, from) {
  let quote = null;
  for (let i = from; i < html.length; i += 1) {
    const ch = html[i];
    if (quote !== null) {
      quote = ch === quote ? null : quote;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return i;
    }
  }
  return -1;
}

function parseAttributes(source) {
  const attrs = {};
  for (const match of source.matchAll(ATTRIBUTE)) {
    const name = match[1].toLowerCase();
    if (!Object.hasOwn(attrs, name)) {
      attrs[name] = match[2] ?? match[3] ?? match[4] ?? '';
    }
  }
  return attrs;
}

function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function readTagText(html, from, name) {
  const stop = RAW_TEXT_TAGS.has(name)
    ? html.toLowerCase().indexOf(`</${name}`, from)
    : html.indexOf('<', from);
  const end = stop === -1 ? html.length : stop;
  return { text: normalizeText(html.slice(from, end)), end };
}

/** Returns { name, attrs, text } for every start tag; attribute order, whitespace and CRLF do not matter. */
function extractTags(html) {
  const tags = [];
  let i = 0;
  while (i < html.length) {
    const open = html.indexOf('<', i);
    if (open === -1) {
      break;
    }
    if (html.startsWith('<!--', open)) {
      const close = html.indexOf('-->', open + 4);
      i = close === -1 ? html.length : close + 3;
      continue;
    }
    const end = findTagEnd(html, open + 1);
    const inner = end === -1 ? '' : html.slice(open + 1, end);
    const nameMatch = TAG_NAME.exec(inner);
    if (nameMatch === null) {
      i = open + 1;
      continue;
    }
    const name = nameMatch[0].toLowerCase();
    const { text, end: textEnd } = readTagText(html, end + 1, name);
    tags.push({ name, attrs: parseAttributes(inner.slice(nameMatch[0].length)), text });
    i = RAW_TEXT_TAGS.has(name) ? textEnd : end + 1;
  }
  return tags;
}

const CRLF_SAMPLE = [
  '<!DOCTYPE html>',
  '<form>',
  '<input',
  '   id="a"',
  "   aria-describedby='b'",
  '   type="text">',
  '<button  id="c"',
  'type="button">Calculate',
  '  Total</button>',
  '<output id="o" aria-live="polite"></output>',
].join('\r\n');

describe('extractTags self-test on CRLF input with reordered attributes (DR-15)', () => {
  const tags = extractTags(CRLF_SAMPLE);

  test('nfr1_extractor_returns_each_start_tag_in_order_and_skips_the_doctype', () => {
    assert.deepEqual(
      tags.map((tag) => tag.name),
      ['form', 'input', 'button', 'output'],
    );
  });

  test('nfr1_extractor_reads_attributes_in_any_order_across_line_breaks', () => {
    assert.deepEqual(tags[1].attrs, { id: 'a', 'aria-describedby': 'b', type: 'text' });
    assert.deepEqual(tags[2].attrs, { id: 'c', type: 'button' });
  });

  test('fr2_extractor_returns_text_up_to_the_next_tag_with_whitespace_normalised', () => {
    assert.equal(tags[2].text, 'Calculate Total');
    assert.equal(tags[3].text, '');
  });

  test('nfr1_extractor_does_not_count_output_as_input', () => {
    assert.equal(tags.filter((tag) => tag.name === 'input').length, 1);
  });

  test('nfr7_extractor_returns_script_body_text_and_skips_comments', () => {
    const found = extractTags('<!-- <input> --><script>var a = 1 < 2;</script><p>x</p>');
    assert.deepEqual(
      found.map((tag) => [tag.name, tag.text]),
      [
        ['script', 'var a = 1 < 2;'],
        ['p', 'x'],
      ],
    );
  });
});

describe('index.html structure guards (lint-level, FR-1 to FR-3, NFR-1, NFR-3, NFR-4, NFR-5, NFR-7, NFR-8)', () => {
  const tags = extractTags(readText('index.html'));
  const named = (name) => tags.filter((tag) => tag.name === name);
  const byId = (id) => tags.find((tag) => tag.attrs.id === id);
  const inputs = named('input');
  const labels = named('label');

  test('nfr1_extractor_found_tags_so_the_html_checks_cannot_pass_vacuously', () => {
    assert.ok(tags.length >= 15, `only ${tags.length} tags found`);
  });

  test('fr1_exactly_two_inputs_and_both_are_type_text', () => {
    assert.equal(inputs.length, 2);
    assert.deepEqual(
      inputs.map((input) => input.attrs.type),
      ['text', 'text'],
    );
  });

  test('fr3_exactly_one_button_of_type_button_with_text_calculate_total', () => {
    const buttons = named('button');
    assert.equal(buttons.length, 1);
    assert.equal(buttons[0].attrs.type, 'button');
    assert.equal(buttons[0].text, 'Calculate Total');
  });

  test('fr1_fr2_labels_item_price_and_item_quantity_point_at_distinct_input_ids', () => {
    const inputIds = inputs.map((input) => input.attrs.id);
    const forValues = ['Item price', 'Item quantity'].map((text) => {
      const matches = labels.filter((label) => label.text === text);
      assert.equal(matches.length, 1, `label ${text}`);
      return matches[0].attrs.for;
    });
    assert.ok(forValues.every((value) => inputIds.includes(value)));
    assert.notEqual(forValues[0], forValues[1]);
  });

  test('nfr3_each_input_aria_describedby_names_an_existing_element', () => {
    for (const input of inputs) {
      const ids = (input.attrs['aria-describedby'] ?? '').split(/\s+/).filter(Boolean);
      assert.ok(ids.length > 0, 'aria-describedby missing');
      for (const id of ids) {
        assert.ok(byId(id) !== undefined, `no element with id ${id}`);
      }
    }
  });

  test('nfr3_message_elements_and_result_element_have_aria_live', () => {
    const messageIds = inputs.flatMap((input) => input.attrs['aria-describedby'].split(/\s+/));
    const liveTargets = [...messageIds.map(byId), byId('total-value')];
    assert.equal(liveTargets.length, 3);
    for (const element of liveTargets) {
      assert.ok(['polite', 'assertive'].includes(element.attrs['aria-live']), `aria-live on ${element.attrs.id}`);
    }
  });

  test('fr4_total_label_exists_and_points_at_the_output_result_element', () => {
    const totalLabels = labels.filter((label) => label.text === 'Total');
    assert.equal(totalLabels.length, 1);
    assert.equal(totalLabels[0].attrs.for, 'total-value');
    assert.equal(byId('total-value').name, 'output');
  });

  test('nfr4_viewport_meta_content_is_exact', () => {
    const viewports = named('meta').filter((meta) => meta.attrs.name === 'viewport');
    assert.equal(viewports.length, 1);
    assert.equal(viewports[0].attrs.content, 'width=device-width, initial-scale=1');
  });

  test('nfr7_csp_meta_precedes_first_link_and_first_script', () => {
    const csp = tags.findIndex((tag) => tag.attrs['http-equiv'] === 'Content-Security-Policy');
    assert.ok(csp >= 0, 'CSP meta missing');
    assert.ok(csp < tags.findIndex((tag) => tag.name === 'link'));
    assert.ok(csp < tags.findIndex((tag) => tag.name === 'script'));
  });

  test('nfr7_head_order_is_charset_csp_viewport_title_stylesheet_module_script', () => {
    const start = tags.findIndex((tag) => tag.name === 'head');
    const stop = tags.findIndex((tag) => tag.name === 'body');
    const head = tags.slice(start + 1, stop);
    assert.deepEqual(
      head.map((tag) => tag.name),
      ['meta', 'meta', 'meta', 'title', 'link', 'script'],
    );
    assert.ok(Object.hasOwn(head[0].attrs, 'charset'));
    assert.equal(head[1].attrs['http-equiv'], 'Content-Security-Policy');
    assert.equal(head[2].attrs.name, 'viewport');
    assert.equal(head[4].attrs.rel, 'stylesheet');
    assert.equal(head[5].attrs.type, 'module');
  });

  test('nfr7_csp_directives_ban_eval_and_network', () => {
    const csp = tags.find((tag) => tag.attrs['http-equiv'] === 'Content-Security-Policy');
    const directives = csp.attrs.content.split(';').map((part) => part.trim());
    assert.ok(directives.includes("script-src 'self'"));
    assert.ok(directives.includes("connect-src 'none'"));
    assert.equal(csp.attrs.content.includes('unsafe-eval'), false);
    assert.equal(csp.attrs.content.includes('unsafe-inline'), false);
  });

  test('nfr7_no_tag_has_a_style_attribute', () => {
    assert.deepEqual(
      tags.filter((tag) => Object.hasOwn(tag.attrs, 'style')).map((tag) => tag.name),
      [],
    );
  });

  test('nfr7_no_tag_has_an_inline_event_handler_attribute', () => {
    const handlers = tags.flatMap((tag) => Object.keys(tag.attrs).filter((name) => name.startsWith('on')));
    assert.deepEqual(handlers, []);
  });

  test('nfr7_no_script_tag_has_a_body', () => {
    const scripts = named('script');
    assert.ok(scripts.length >= 1);
    assert.deepEqual(
      scripts.map((script) => script.text),
      scripts.map(() => ''),
    );
  });

  test('nfr8_no_src_or_href_is_an_external_url', () => {
    const urls = tags.flatMap((tag) => [tag.attrs.src, tag.attrs.href]).filter((value) => value !== undefined);
    assert.ok(urls.length >= 2, 'expected at least the stylesheet href and the script src');
    for (const url of urls) {
      const value = url.trim().toLowerCase();
      assert.equal(value.startsWith('http:'), false, url);
      assert.equal(value.startsWith('https:'), false, url);
      assert.equal(value.startsWith('//'), false, url);
    }
  });
});

// Part 4: CSS button size (NFR-4, smoke only).

const MIN_TOUCH_TARGET_PX = 44;
const REM_PX = 16;
const LENGTH = /^(\d*\.?\d+)(px|rem)\s*(!important)?$/i;

function parseLengthPx(value) {
  const match = LENGTH.exec(value.trim());
  if (match === null) {
    return null;
  }
  return Number(match[1]) * (match[2].toLowerCase() === 'rem' ? REM_PX : 1);
}

function parseRules(css) {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  let i = 0;
  while (i < plain.length) {
    const open = plain.indexOf('{', i);
    const close = plain.indexOf('}', open + 1);
    if (open === -1 || close === -1) {
      break;
    }
    rules.push({ selectors: plain.slice(i, open).split(',').map((part) => part.trim()), body: plain.slice(open + 1, close) });
    i = close + 1;
  }
  return rules;
}

function declarationsOf(body) {
  const declarations = {};
  for (const part of body.split(';')) {
    const colon = part.indexOf(':');
    if (colon > 0) {
      declarations[part.slice(0, colon).trim().toLowerCase()] = part.slice(colon + 1).trim();
    }
  }
  return declarations;
}

function buttonMinSizesPx(css) {
  const merged = parseRules(css)
    .filter((rule) => rule.selectors.includes('button'))
    .reduce((all, rule) => ({ ...all, ...declarationsOf(rule.body) }), {});
  return {
    minHeight: merged['min-height'] === undefined ? null : parseLengthPx(merged['min-height']),
    minWidth: merged['min-width'] === undefined ? null : parseLengthPx(merged['min-width']),
  };
}

function isTouchSized({ minHeight, minWidth }) {
  return minHeight !== null && minWidth !== null && minHeight >= MIN_TOUCH_TARGET_PX && minWidth >= MIN_TOUCH_TARGET_PX;
}

describe('button size guard on styles.css (NFR-4, smoke only)', () => {
  test('nfr4_snippet_44px_passes', () => {
    assert.equal(isTouchSized(buttonMinSizesPx('button { min-height: 44px; min-width: 44px; }')), true);
  });

  test('nfr4_snippet_2_75rem_important_passes', () => {
    const css = 'button {\r\n  min-height: 2.75rem !important;\r\n  min-width: 2.75rem !important;\r\n}';
    assert.deepEqual(buttonMinSizesPx(css), { minHeight: 44, minWidth: 44 });
    assert.equal(isTouchSized(buttonMinSizesPx(css)), true);
  });

  test('nfr4_snippet_40px_fails', () => {
    assert.equal(isTouchSized(buttonMinSizesPx('button { min-height: 40px; min-width: 44px; }')), false);
  });

  test('nfr4_snippet_without_a_button_rule_fails', () => {
    assert.equal(isTouchSized(buttonMinSizesPx('.button { min-height: 44px; min-width: 44px; }')), false);
  });

  test('nfr4_real_button_rule_has_min_height_and_min_width_of_at_least_44px', () => {
    const sizes = buttonMinSizesPx(readText('src/styles.css'));
    assert.notEqual(sizes.minHeight, null, 'min-height missing on the button rule');
    assert.notEqual(sizes.minWidth, null, 'min-width missing on the button rule');
    assert.equal(isTouchSized(sizes), true);
  });
});
