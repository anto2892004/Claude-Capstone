import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRequestHandler,
  formatListenUrl,
  parsePort,
  resolveRequestPath,
} from '../scripts/dev-server.js';

const HTML_TYPE = 'text/html; charset=utf-8';
const JS_TYPE = 'text/javascript; charset=utf-8';
const CSS_TYPE = 'text/css; charset=utf-8';
const PORT_ERROR = 'Invalid --port: expected an integer from 1 to 65535.';

function assertServed(urlText, file, contentType) {
  assert.deepEqual(resolveRequestPath(urlText), { status: 200, file, contentType });
}

function assertRejected(urlText, status) {
  const result = resolveRequestPath(urlText);
  assert.equal(result.status, status, `status for ${JSON.stringify(urlText)}`);
  assert.equal(result.file, null, `file for ${JSON.stringify(urlText)}`);
}

describe('resolveRequestPath accepts only the allow-list (NFR-9, NFR-8)', () => {
  test('nfr9_root_resolves_to_index_html', () => {
    assertServed('/', 'index.html', HTML_TYPE);
  });

  test('nfr9_index_html_resolves_to_index_html', () => {
    assertServed('/index.html', 'index.html', HTML_TYPE);
  });

  test('nfr9_src_app_js_is_served_with_js_type', () => {
    assertServed('/src/app.js', 'src/app.js', JS_TYPE);
  });

  test('nfr9_src_styles_css_is_served_with_css_type', () => {
    assertServed('/src/styles.css', 'src/styles.css', CSS_TYPE);
  });

  test('nfr9_hyphenated_module_name_is_served', () => {
    assertServed('/src/bill-form-controller.js', 'src/bill-form-controller.js', JS_TYPE);
  });

  test('nfr9_query_string_is_ignored', () => {
    assert.deepEqual(resolveRequestPath('/index.html?x=1'), resolveRequestPath('/index.html'));
  });

  test('nfr9_fragment_is_ignored', () => {
    assert.deepEqual(resolveRequestPath('/src/app.js#top'), resolveRequestPath('/src/app.js'));
  });

  test('nfr9_percent_encoded_allowed_name_is_decoded_once_and_served', () => {
    assertServed('/src/%61pp.js', 'src/app.js', JS_TYPE);
  });

  test('nfr9_encoded_slash_decodes_once_to_the_allowed_path_and_selects_a_table_file', () => {
    assertServed('/src%2Fapp.js', 'src/app.js', JS_TYPE);
  });

  test('nfr8_double_encoded_dot_dot_is_decoded_once_only_and_rejected', () => {
    assertRejected('/%252e%252e/x', 404);
  });
});

describe('resolveRequestPath rejects everything else with a fixed 404 (NFR-8)', () => {
  const REJECTED_404 = [
    ['dot_dot', '/../x'],
    ['encoded_dot_dot', '/%2e%2e/x'],
    ['encoded_dot_dot_upper', '/%2E%2E/x'],
    ['dot_dot_inside_src', '/src/../package.json'],
    ['backslash', '/src\\app.js'],
    ['encoded_backslash', '/src%5Capp.js'],
    ['nul_byte', '/src/app.js%00'],
    ['nul_byte_before_extension', '/src/app%00.js'],
    ['absolute_path', '/etc/passwd'],
    ['outside_src_file', '/package.json'],
    ['scripts_dir', '/scripts/dev-server.js'],
    ['directory_request', '/src/'],
    ['src_without_slash', '/src'],
    ['uppercase_name', '/src/Main.js'],
    ['nested_path', '/src/a/b.js'],
    ['ntfs_stream', '/src/app.js::$DATA'],
    ['drive_letter', 'C:/x'],
    ['slash_drive_letter', '/C:/x'],
    ['other_extension', '/src/app.json'],
    ['double_slash', '//src/app.js'],
    ['empty_url', ''],
  ];

  for (const [name, urlText] of REJECTED_404) {
    test(`nfr8_${name}_gives_fixed_404_without_a_file`, () => {
      assertRejected(urlText, 404);
    });
  }

  test('nfr8_malformed_percent_encoding_gives_400_and_does_not_throw', () => {
    assert.doesNotThrow(() => resolveRequestPath('/%E0%A4%A'));
    assertRejected('/%E0%A4%A', 400);
  });

  test('nfr8_non_string_url_gives_404_and_does_not_throw', () => {
    assertRejected(undefined, 404);
  });
});

describe('parsePort validates --port as an integer 1..65535 (NFR-8)', () => {
  test('nfr8_8080_is_accepted_as_integer', () => {
    assert.equal(parsePort('8080'), 8080);
  });

  test('nfr8_boundaries_1_and_65535_are_accepted', () => {
    assert.equal(parsePort('1'), 1);
    assert.equal(parsePort('65535'), 65535);
  });

  for (const bad of ['0', '65536', '70000', '-1', 'abc', '1.5', '', ' 80', '8e3', '0x50', '+80']) {
    test(`nfr8_port_${JSON.stringify(bad)}_throws_fixed_error_without_echo`, () => {
      assert.throws(
        () => parsePort(bad),
        (error) => error instanceof Error && error.message === PORT_ERROR,
      );
    });
  }

  test('nfr8_non_string_port_throws_fixed_error', () => {
    assert.throws(() => parsePort(undefined), { message: PORT_ERROR });
  });
});

function fakeResponse() {
  const response = { statusCode: null, headers: null, body: null, ended: 0 };
  response.writeHead = (status, headers) => {
    response.statusCode = status;
    response.headers = headers;
  };
  response.end = (body) => {
    response.body = body;
    response.ended += 1;
  };
  return response;
}

function fakeReader(files) {
  const reads = [];
  const readFile = async (file) => {
    reads.push(file);
    if (!(file in files)) {
      throw new Error(`secret-path-${file}`);
    }
    return files[file];
  };
  return { readFile, reads };
}

async function handle(method, url, files = { 'index.html': '<p>page</p>' }) {
  const { readFile, reads } = fakeReader(files);
  const res = fakeResponse();
  await createRequestHandler(readFile)({ method, url }, res);
  return { res, reads };
}

describe('createRequestHandler with a fake response (NFR-9, NFR-8)', () => {
  test('nfr9_get_root_serves_html_with_security_headers', async () => {
    const { res, reads } = await handle('GET', '/');
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers['Content-Type'], HTML_TYPE);
    assert.equal(res.headers['Cache-Control'], 'no-store');
    assert.equal(res.headers['X-Content-Type-Options'], 'nosniff');
    assert.equal(res.body, '<p>page</p>');
    assert.deepEqual(reads, ['index.html']);
  });

  test('nfr9_get_src_js_uses_js_content_type', async () => {
    const { res, reads } = await handle('GET', '/src/app.js', { 'src/app.js': 'export {};' });
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers['Content-Type'], JS_TYPE);
    assert.deepEqual(reads, ['src/app.js']);
  });

  test('nfr8_post_gives_405_with_fixed_text_and_no_file_read', async () => {
    const { res, reads } = await handle('POST', '/');
    assert.equal(res.statusCode, 405);
    assert.equal(res.body, 'Method not allowed.');
    assert.equal(res.headers['X-Content-Type-Options'], 'nosniff');
    assert.equal(res.headers['Cache-Control'], 'no-store');
    assert.deepEqual(reads, []);
  });

  test('nfr8_head_is_not_supported_and_gives_405', async () => {
    const { res } = await handle('HEAD', '/');
    assert.equal(res.statusCode, 405);
  });

  test('nfr8_unknown_path_gives_404_with_fixed_text_that_has_no_request_path', async () => {
    const { res, reads } = await handle('GET', '/nope');
    assert.equal(res.statusCode, 404);
    assert.equal(res.body, 'Not found.');
    assert.equal(res.body.includes('nope'), false);
    assert.equal(res.headers['X-Content-Type-Options'], 'nosniff');
    assert.deepEqual(reads, []);
  });

  test('nfr8_malformed_percent_encoding_gives_400', async () => {
    const { res, reads } = await handle('GET', '/%E0%A4%A');
    assert.equal(res.statusCode, 400);
    assert.equal(res.body, 'Bad request.');
    assert.deepEqual(reads, []);
  });

  test('nfr8_failed_read_gives_fixed_404_without_path_or_error_text', async () => {
    const { res } = await handle('GET', '/src/app.js', {});
    assert.equal(res.statusCode, 404);
    assert.equal(res.body, 'Not found.');
    assert.equal(String(res.body).includes('secret-path'), false);
    assert.equal(res.ended, 1);
  });

  test('nfr8_traversal_request_never_reaches_the_file_reader', async () => {
    const { res, reads } = await handle('GET', '/%2e%2e/package.json');
    assert.equal(res.statusCode, 404);
    assert.deepEqual(reads, []);
  });
});

describe('formatListenUrl (NFR-9)', () => {
  test('nfr9_url_is_built_from_the_address_port', () => {
    assert.equal(formatListenUrl({ address: '127.0.0.1', port: 8080 }), 'http://127.0.0.1:8080');
  });

  test('nfr9_ephemeral_port_from_address_is_used_not_a_requested_port', () => {
    assert.equal(formatListenUrl({ address: '127.0.0.1', port: 54321 }), 'http://127.0.0.1:54321');
  });

  test('nfr8_missing_address_throws_fixed_error', () => {
    assert.throws(() => formatListenUrl(null), { message: 'The server could not start.' });
    assert.throws(() => formatListenUrl({ address: '127.0.0.1' }), { message: 'The server could not start.' });
  });
});
