// Concurrent API load experiment: node load-bench.js <url> [requests] [concurrency]
const { performance } = require("perf_hooks");
const { stats } = require("./bench");
async function main() {
  const [url, requestArg = "200", concurrencyArg = "10"] = process.argv.slice(2);
  const requests = Number(requestArg), concurrency = Number(concurrencyArg);
  if (!url || !Number.isInteger(requests) || requests < 1 || !Number.isInteger(concurrency) || concurrency < 1) {
    throw new Error("Usage: node load-bench.js <url> [requests=200] [concurrency=10]");
  }
  const latencies = [], statusCounts = {}, failures = [];
  let successfulResponses = 0;
  let next = 0;
  const started = performance.now();
  async function worker() {
    while (true) {
      const index = next++;
      if (index >= requests) return;
      const begin = performance.now();
      try {
        const response = await fetch(url, { headers: { "Accept": "application/json" } });
        await response.arrayBuffer();
        latencies.push(performance.now() - begin);
        statusCounts[response.status] = (statusCounts[response.status] || 0) + 1;
        if (response.ok) successfulResponses++;
        else failures.push({ request: index + 1, status: response.status });
      } catch (error) { failures.push({ request: index + 1, error: error.message }); }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, requests) }, worker));
  const durationMs = performance.now() - started;
  console.log(JSON.stringify({ url, requests, concurrency, durationMs: Number(durationMs.toFixed(2)),
    throughputRequestsPerSecond: Number((requests / (durationMs / 1000)).toFixed(2)),
    successfulResponses, failures: failures.length, statusCounts,
    latencyMs: stats(latencies), failureSamples: failures.slice(0, 10) }, null, 2));
  if (failures.length) process.exitCode = 1;
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
