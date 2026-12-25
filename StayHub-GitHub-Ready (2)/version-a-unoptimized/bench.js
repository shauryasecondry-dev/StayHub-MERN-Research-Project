// node bench.js <url> [runs] [--conditional]
// Sequential requests on one keep-alive connection. wireBytes is HTTP socket
// bytes received (headers/framing included), not TCP/IP or physical network bytes.
const http = require("http");
const zlib = require("zlib");

const stats = (values) => {
  const a = [...values].filter(Number.isFinite).sort((x, y) => x - y);
  if (!a.length) return null;
  const mid = Math.floor(a.length / 2);
  return {
    median: a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2,
    p95: a[Math.ceil(0.95 * a.length) - 1]
  };
};

const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });
const seen = new WeakMap();

function decode(body, encoding) {
  if (!body.length) return body;
  switch ((encoding || "").toLowerCase()) {
    case "br": return zlib.brotliDecompressSync(body);
    case "gzip": return zlib.gunzipSync(body);
    case "deflate": return zlib.inflateSync(body);
    default: return body;
  }
}

const get = (url, etag) => new Promise((resolve, reject) => {
  const start = performance.now();
  let before = 0;
  const req = http.get(url, {
    agent,
    headers: {
      "Accept-Encoding": "gzip, deflate, br",
      ...(etag ? { "If-None-Match": etag } : {})
    }
  }, (res) => {
    const chunks = [];
    const socket = res.socket;
    res.on("data", (chunk) => chunks.push(chunk));
    res.on("end", () => {
      const ms = performance.now() - start;
      const body = Buffer.concat(chunks);
      const encoding = res.headers["content-encoding"] || "none";
      let decoded;
      try {
        decoded = decode(body, encoding);
      } catch (error) {
        reject(new Error(`Could not decode ${encoding} response: ${error.message}`));
        return;
      }
      const wireBytes = socket.bytesRead - before;
      seen.set(socket, socket.bytesRead);
      const timing = /dur=([\d.]+)/.exec(res.headers["server-timing"] || "");
      resolve({
        ms,
        status: res.statusCode,
        encoding,
        wireBytes,
        encodedBodyBytes: body.length,
        decodedBodyBytes: decoded.length,
        etag: res.headers.etag,
        vary: res.headers.vary || "",
        cacheControl: res.headers["cache-control"] || "",
        serverMs: timing ? Number(timing[1]) : null
      });
    });
  });
  req.on("socket", (socket) => { before = seen.get(socket) || 0; });
  req.on("error", reject);
});

async function main() {
  const args = process.argv.slice(2);
  const conditional = args.includes("--conditional");
  const positional = args.filter((arg) => arg !== "--conditional");
  const url = positional[0];
  const runs = Number(positional[1] || 30);
  if (!url || !Number.isInteger(runs) || runs < 1) {
    throw new Error("Usage: node bench.js <url> [runs] [--conditional]");
  }

  let etag;
  let priming = null;
  if (conditional) {
    priming = await get(url);
    etag = priming.etag;
    if (!etag) throw new Error("The priming response did not include an ETag");
  }

  const results = [];
  for (let i = 0; i < runs; i++) {
    const result = await get(url, etag);
    if (![200, 304].includes(result.status)) throw new Error(`HTTP ${result.status}`);
    results.push(result);
  }

  const fullResponses = results.filter((r) => r.status === 200);
  const notModified = results.filter((r) => r.status === 304);
  console.log(JSON.stringify({
    requests: results.length,
    statusCounts: {
      200: fullResponses.length,
      304: notModified.length
    },
    encoding: results[0]?.encoding || "none",
    durationMs: stats(results.map((r) => r.ms)),
    serverMs: stats(results.map((r) => r.serverMs)),
    httpSocketBytesPerResponse: stats(results.map((r) => r.wireBytes)),
    fullResponseBody: fullResponses.length ? {
      encodedBytes: stats(fullResponses.map((r) => r.encodedBodyBytes)),
      decodedBytes: stats(fullResponses.map((r) => r.decodedBodyBytes))
    } : null,
    notModifiedResponseBody: notModified.length ? {
      encodedBytes: stats(notModified.map((r) => r.encodedBodyBytes))
    } : null,
    primingRequestExcluded: Boolean(priming)
  }, null, 2));
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
} else {
  module.exports = { stats, get, decode };
}
