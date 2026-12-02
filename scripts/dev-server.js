import { createServer } from 'node:http';
import { promises as fsPromises } from 'node:fs';
import { pathToFileURL } from 'node:url';

const HOST = '127.0.0.1';
const DEFAULT_PORT = 8080;
const MIN_PORT = 1;
const MAX_PORT = 65535;
const PORT_GRAMMAR = /^[0-9]{1,5}$/;
const SRC_PATH = /^\/src\/[a-z][a-z-]*\.(js|css)$/;
const ROOT_URL = new URL('../', import.meta.url);

const CONTENT_TYPES = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
};
const TEXT_TYPE = 'text/plain; charset=utf-8';

const BAD_REQUEST_TEXT = 'Bad request.';
const NOT_FOUND_TEXT = 'Not found.';
const METHOD_NOT_ALLOWED_TEXT = 'Method not allowed.';
const PORT_ERROR_TEXT = 'Invalid --port: expected an integer from 1 to 65535.';
const ARGUMENT_ERROR_TEXT = 'Unknown argument. Usage: npm start [-- --port <1-65535>].';
const START_ERROR_TEXT = 'The server could not start.';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
};

function rejection(status) {
  return { status, file: null, contentType: TEXT_TYPE };
}

function served(file, extension) {
  return { status: 200, file, contentType: CONTENT_TYPES[extension] };
}

function stripQueryAndFragment(urlText) {
  const withoutFragment = urlText.split('#')[0];
  return withoutFragment.split('?')[0];
}

function decodeOnce(pathText) {
  try {
    return decodeURIComponent(pathText);
  } catch (error) {
    if (error instanceof URIError) {
      return null;
    }
    throw error;
  }
}

/** Maps a request URL to { status, file, contentType } using an allow-list; never throws for a string. */
export function resolveRequestPath(urlText) {
  if (typeof urlText !== 'string') {
    return rejection(404);
  }
  const decoded = decodeOnce(stripQueryAndFragment(urlText));
  if (decoded === null) {
    return rejection(400);
  }
  if (decoded === '/' || decoded === '/index.html') {
    return served('index.html', 'html');
  }
  const match = SRC_PATH.exec(decoded);
  return match === null ? rejection(404) : served(decoded.slice(1), match[1]);
}

/** Parses a --port value into an integer from 1 to 65535 or throws a fixed-text Error. */
export function parsePort(text) {
  if (typeof text !== 'string' || !PORT_GRAMMAR.test(text)) {
    throw new Error(PORT_ERROR_TEXT);
  }
  const port = Number(text);
  if (port < MIN_PORT || port > MAX_PORT) {
    throw new Error(PORT_ERROR_TEXT);
  }
  return port;
}

/** Builds the printed URL from a server.address() style object. */
export function formatListenUrl(address) {
  const port = address === null || typeof address !== 'object' ? undefined : address.port;
  if (!Number.isInteger(port) || port < MIN_PORT || port > MAX_PORT) {
    throw new Error(START_ERROR_TEXT);
  }
  return `http://${HOST}:${port}`;
}

function respond(res, status, contentType, body) {
  res.writeHead(status, { ...SECURITY_HEADERS, 'Content-Type': contentType });
  res.end(body);
}

function respondText(res, status, text) {
  respond(res, status, TEXT_TYPE, text);
}

const REJECTION_TEXT = { 400: BAD_REQUEST_TEXT, 404: NOT_FOUND_TEXT };

/** Returns a (req, res) handler that serves allow-listed files through the injected readFile(file). */
export function createRequestHandler(readFile) {
  return async function handleRequest(req, res) {
    if (req.method !== 'GET') {
      res.writeHead(405, { ...SECURITY_HEADERS, 'Content-Type': TEXT_TYPE, Allow: 'GET' });
      res.end(METHOD_NOT_ALLOWED_TEXT);
      return;
    }
    const target = resolveRequestPath(req.url);
    if (target.status !== 200) {
      respondText(res, target.status, REJECTION_TEXT[target.status]);
      return;
    }
    let body;
    try {
      body = await readFile(target.file);
    } catch {
      respondText(res, 404, NOT_FOUND_TEXT);
      return;
    }
    respond(res, 200, target.contentType, body);
  };
}

function readProjectFile(file) {
  return fsPromises.readFile(new URL(file, ROOT_URL));
}

function readPortArgument(args) {
  if (args.length === 0) {
    return DEFAULT_PORT;
  }
  if (args.length === 2 && args[0] === '--port') {
    return parsePort(args[1]);
  }
  if (args.length === 1 && args[0].startsWith('--port=')) {
    return parsePort(args[0].slice('--port='.length));
  }
  throw new Error(ARGUMENT_ERROR_TEXT);
}

function failStart(message) {
  console.error(message);
  process.exitCode = 1;
}

/** Starts the localhost-only server for the given CLI arguments and prints its URL. */
export function main(args) {
  let port;
  try {
    port = readPortArgument(args);
  } catch (error) {
    failStart(error.message);
    return null;
  }
  const server = createServer(createRequestHandler(readProjectFile));
  server.on('error', () => failStart(START_ERROR_TEXT));
  server.listen(port, HOST, () => console.log(formatListenUrl(server.address())));
  return server;
}

// Node 20 has no import.meta.main, so compare the entry script's file URL with this module's URL.
function isEntryScript(entryPath) {
  return typeof entryPath === 'string' && pathToFileURL(entryPath).href === import.meta.url;
}

if (isEntryScript(process.argv[1])) {
  main(process.argv.slice(2));
}
