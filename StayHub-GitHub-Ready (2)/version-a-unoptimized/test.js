require("dotenv").config();
// npm test (MongoDB running and the deterministic dataset seeded).
// Each preset is started in a separate server process on the same test port.
const { spawn } = require("child_process");
const assert = require("assert");
const { get, stats } = require("./bench");

const base = "http://127.0.0.1:3999";
let cleanupUser = null;
let cleanupUser2 = null;
let cleanupListing = null;
const envFlags = ["PAGINATION", "SERVER_SEARCH", "DEBOUNCE", "COMPRESSION", "CACHE", "LAZY_LOADING"];
const expected = {
  A:      [false, false, false, false, false, false],
  B1:     [true,  false, false, false, false, false],
  B2:     [false, true,  false, false, false, false],
  B3:     [false, false, true,  false, false, false],
  B4:     [false, false, false, true,  false, false],
  B5:     [false, false, false, false, true,  false],
  B6:     [false, false, false, false, false, true ],
  B7:     [true,  true,  true,  true,  true,  true ],
  C2:     [true,  true,  false, false, false, false],
  C3:     [true,  true,  true,  false, false, false],
  C4:     [true,  true,  true,  true,  false, false],
  C5:     [true,  true,  true,  true,  true,  false],
};

async function call(path, method = "GET", body, token) {
  const response = await fetch(base + "/api" + path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {})
    }
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
}

async function waitForServer(child) {
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error("server exited before becoming ready");
    try {
      const response = await fetch(base + "/api/config");
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error("server did not become ready (check MongoDB and MONGO_URL)");
}

async function run(config, fn, overrides = {}) {
  const env = { ...process.env, PORT: "3999", JWT_SECRET: "test-only-secret-for-stayhub-tests" };
  // Set every flag explicitly so values in a local .env file cannot leak
  // into a preset test. Intentional overrides are applied afterwards.
  envFlags.forEach((key, index) => {
    env[key] = expected[config][index] ? "true" : "false";
  });
  Object.assign(env, overrides);
  const child = spawn(process.execPath, ["backend/index.js", config], {
    env,
    stdio: ["ignore", "pipe", "pipe"]
  });
  let stderr = "";
  child.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
  try {
    await waitForServer(child);
    await fn();
    console.log("PASS", config, overrides);
  } catch (error) {
    console.error("FAIL", config, overrides, error.message, stderr.trim());
    process.exitCode = 1;
  } finally {
    if (child.exitCode === null) {
      child.kill("SIGTERM");
      await Promise.race([
        new Promise((resolve) => child.once("exit", resolve)),
        new Promise((resolve) => setTimeout(resolve, 3000))
      ]);
      if (child.exitCode === null) child.kill("SIGKILL");
    }
    if (cleanupUser) {
      try {
        const mongoose = require("mongoose");
        await mongoose.connect(process.env.MONGO_URL);
        if (cleanupListing) await mongoose.connection.collection("listings").deleteOne({ _id: new mongoose.Types.ObjectId(cleanupListing) });
        await mongoose.connection.collection("users").deleteOne({ username: cleanupUser });
        if (cleanupUser2) await mongoose.connection.collection("users").deleteOne({ username: cleanupUser2 });
        await mongoose.disconnect();
      } catch (error) {
        console.error("Test cleanup warning:", error.message);
      }
      cleanupUser = null;
      cleanupUser2 = null;
      cleanupListing = null;
    }
  }
}

async function checkPreset(config, flags) {
  const configResponse = (await call("/config")).data;
  const actual = [configResponse.paginate, configResponse.serverSearch, configResponse.debounce,
    configResponse.compress, configResponse.cache, configResponse.lazy];
  assert.deepStrictEqual(actual, flags, "configuration flags");

  const url = base + "/api/listings?page=1&limit=10";
  const response = await get(url);
  assert.strictEqual(response.encoding !== "none", flags[3], "compression enabled state");
  assert.strictEqual(Boolean(response.etag), flags[4], "ETag enabled state");
  assert(response.vary.toLowerCase().includes("accept-encoding"), "Vary includes Accept-Encoding");
  assert.strictEqual(response.cacheControl, flags[4] ? "no-cache" : "no-store", "listing cache policy");
  if (flags[4]) {
    const conditional = await get(url, response.etag);
    assert.strictEqual(conditional.status, 304, "conditional request returns 304");
  }

  const listings = (await call("/listings?page=1&limit=10")).data;
  assert(Array.isArray(listings.items), "listings response contains items");
  assert.strictEqual(listings.items.length, flags[0] ? Math.min(10, listings.total) : listings.total,
    "pagination page size");

  const search = (await call("/listings?q=Cancun&page=1&limit=10")).data;
  if (flags[1]) {
    assert(search.total > 0, "server-side search finds seeded Cancun records");
    assert(search.items.every((item) => item.location.toLowerCase().includes("cancun")),
      "server-side search filters records");
  } else {
    assert.strictEqual(search.total, listings.total, "query is not applied when server search is disabled");
  }
}

(async () => {
  assert.deepStrictEqual(stats([4, 1, 3, 2]), { median: 2.5, p95: 4 });
  assert.strictEqual(require("./bench").decode(require("zlib").deflateSync(Buffer.from("test")), "deflate").toString(), "test",
    "Deflate decompression");

  for (const [config, flags] of Object.entries(expected)) {
    await run(config, () => checkPreset(config, flags));
  }

  // Explicitly test that an intentional environment override is reported as custom.
  await run("B4", async () => {
    const config = (await call("/config")).data;
    assert.strictEqual(config.config, "custom");
    assert.strictEqual(config.compress, false);
  }, { COMPRESSION: "false" });

  await run("B1", async () => {
    const everything = (await call("/listings?all=1")).data;
    assert.strictEqual(everything.items.length, everything.total, "client-side filtering receives all records");
  });

  // Full API and ownership checks under the all-optimizations configuration.
  await run("B7", async () => {
    const q = async (query = "") => (await call("/listings" + (query ? "?" + query : ""))).data;
    const all = await q();
    assert(all.total > 0, "database has been seeded");
    const last = await q("page=9999&limit=10");
    assert.strictEqual(last.page, last.totalPages);
    assert.strictEqual((await q("page=-3&limit=10")).page, 1);
    assert.strictEqual((await q("page=abc&limit=10")).page, 1);
    assert.deepStrictEqual((await q("q=zzzz-no-match&page=1&limit=10")).items, []);
    const sample = all.items[0];
    const lowToHigh = await q("sort=price-low&page=1&limit=10");
    const highToLow = await q("sort=price-high&page=1&limit=10");
    assert(lowToHigh.items[0].price <= lowToHigh.items[lowToHigh.items.length - 1].price, "ascending price sort");
    assert(highToLow.items[0].price >= highToLow.items[highToLow.items.length - 1].price, "descending price sort");
    const combined = await q(`q=${encodeURIComponent(sample.location)}&category=${encodeURIComponent(sample.category)}&maxPrice=${sample.price}&page=1&limit=10`);
    assert(combined.total > 0);
    assert(combined.items.every((item) =>
      item.location.toLowerCase().includes(sample.location.toLowerCase()) &&
      item.category === sample.category && item.price <= sample.price
    ), "combined server-side filters");

    const username = "test" + Date.now();
    cleanupUser = username;
    const credentials = { username, password: "secret1" };
    const registration = await call("/register", "POST", credentials);
    assert.strictEqual(registration.status, 201);
    assert.strictEqual((await call("/register", "POST", credentials)).status, 409);
    assert.strictEqual((await call("/login", "POST", credentials)).status, 200);
    assert.strictEqual((await call("/login", "POST", { ...credentials, password: "wrongpw" })).status, 401);
    const token = registration.data.token;
    const username2 = "other" + Date.now();
    cleanupUser2 = username2;
    const secondRegistration = await call("/register", "POST", { username: username2, password: "secret1" });
    assert.strictEqual(secondRegistration.status, 201);
    const otherToken = secondRegistration.data.token;

    const listing = {
      title: "Research test listing", description: "Temporary test record",
      location: "Testville", country: "Testland", category: "Farm", price: 5, image: "https://example.com/test.jpg"
    };
    assert.strictEqual((await call("/listings", "POST", listing)).status, 401);
    const created = await call("/listings", "POST", listing, token);
    assert.strictEqual(created.status, 201);
    cleanupListing = created.data._id;
    assert.strictEqual(String(created.data.owner), registration.data.id, "listing owner matches authenticated user");

    const detailUrl = base + "/api/listings/" + created.data._id;
    const oldEtag = (await get(detailUrl)).etag;
    assert.strictEqual((await call("/listings/" + created.data._id, "PUT", { title: "Forbidden update" }, otherToken)).status, 403, "another user cannot edit listing");
    assert.strictEqual((await call("/listings/" + created.data._id, "DELETE", undefined, otherToken)).status, 403, "another user cannot delete listing");
    assert.strictEqual((await call("/listings/ffffffffffffffffffffffff", "PUT", { title: "Missing" }, token)).status, 404, "missing listing returns 404");
    assert.strictEqual((await call("/listings/" + created.data._id, "PUT", { category: "Not a category" }, token)).status, 400, "invalid category rejected");
    assert.strictEqual((await call("/listings/" + created.data._id, "PUT", { image: "javascript:alert(1)" }, token)).status, 400, "invalid image URL rejected");
    const updated = await call("/listings/" + created.data._id, "PUT", { title: "Updated research listing" }, token);
    assert.strictEqual(updated.status, 200);
    assert.strictEqual(updated.data.image, listing.image, "partial update preserves image");
    assert.strictEqual(updated.data.category, listing.category, "partial update preserves category");
    const changed = await get(detailUrl, oldEtag);
    assert.strictEqual(changed.status, 200, "updated resource does not return stale 304");
    assert.notStrictEqual(changed.etag, oldEtag, "updated resource receives a changed ETag");

    const review = await call(`/listings/${created.data._id}/reviews`, "POST",
      { rating: 4, comment: "temporary review" }, token);
    assert.strictEqual(review.status, 201);
    const inList = (await q(`q=${encodeURIComponent("Updated research listing")}`)).items[0];
    assert.strictEqual(inList.reviews[0].rating, 4, "list returns ratings for cards");
    assert.strictEqual(inList.reviews[0].comment, undefined, "list omits review text");
    const reviewId = review.data.reviews[0]._id;
    const deletedReview = await call(`/listings/${created.data._id}/reviews/${reviewId}`, "DELETE", undefined, token);
    assert.strictEqual(deletedReview.status, 200);
    assert.strictEqual(deletedReview.data.reviews.length, 0);

    assert.strictEqual((await call("/listings/" + created.data._id, "DELETE", undefined, token)).status, 200);
    assert.strictEqual((await call("/listings/bad")).status, 400);

  });
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
