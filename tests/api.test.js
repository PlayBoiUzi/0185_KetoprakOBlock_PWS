// Smoke test dokumentasi OpenAPI, routing, autentikasi JWT, RBAC, dan validasi tanpa database sungguhan.
const assert = require("node:assert/strict");
const test = require("node:test");
const jwt = require("jsonwebtoken");

process.env.NODE_ENV = "development";
process.env.DB_DIALECT = "postgres";
process.env.DB_USER = "postgres";
process.env.DB_DATABASE = "ketoprak_oblock_test";
process.env.JWT_SECRET = "test-access-secret-key";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-key";

let databaseCalls = 0;
const dbPath = require.resolve("../config/db");
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: async () => {
    databaseCalls += 1;
  },
};

const app = require("../index");
const apiRouter = require("../routes/api");

function extractRouterPaths(router, prefix = "") {
  const routes = [];
  for (const layer of router.stack) {
    if (layer.route) {
      const fullPath = `${prefix}${layer.route.path}`.replace(/\/+/g, "/").replace(/\/$/, "") || "/";
      const normalized = fullPath.replace(/:(\w+)/g, "{$1}");
      for (const method of Object.keys(layer.route.methods)) {
        routes.push(`${method} ${normalized}`);
      }
    } else if (layer.name === "router" && layer.handle && layer.handle.stack) {
      let subPrefix = "";
      if (layer.regexp && layer.regexp.source) {
        const match = layer.regexp.source
          .replace("\\/?(?=\\/|$)", "")
          .replace("^", "")
          .replace(/\\\//g, "/");
        subPrefix = match.startsWith("/") ? match : `/${match}`;
      }
      routes.push(...extractRouterPaths(layer.handle, `${prefix}${subPrefix}`));
    }
  }
  return routes;
}

test("Ketoprak O-Block API: Swagger, OpenAPI parity, JWT, RBAC, dan validasi", async () => {
  const server = app.listen(0, "127.0.0.1");
  try {
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });

    const base = `http://127.0.0.1:${server.address().port}`;

    // 1. Root, Swagger UI, OpenAPI JSON, dan Health Check tanpa koneksi DB
    const rootRes = await fetch(`${base}/`);
    assert.equal(rootRes.status, 200);

    const docsRes = await fetch(`${base}/api-docs`);
    assert.equal(docsRes.status, 200);
    assert.match(await docsRes.text(), /SwaggerUIBundle/);

    const specRes = await fetch(`${base}/openapi.json`);
    assert.equal(specRes.status, 200);
    const spec = await specRes.json();
    assert.equal(spec.openapi, "3.0.3");
    assert.equal(spec.servers[0].url, "/api");

    const healthRes = await fetch(`${base}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.equal((await healthRes.json()).status, "ok");
    assert.equal(databaseCalls, 0);

    // 2. Kecocokan 100% seluruh endpoint Express router dengan OpenAPI spec
    const actualRoutes = extractRouterPaths(apiRouter).sort();
    const documentedRoutes = Object.entries(spec.paths)
      .flatMap(([p, ops]) => Object.keys(ops).map((m) => `${m} ${p}`))
      .sort();
    assert.deepEqual(documentedRoutes, actualRoutes);
    assert.equal(documentedRoutes.length, 33);

    // 3. Validasi security OpenAPI (public vs bearerAuth)
    const publicPaths = ["/health", "/auth/register", "/auth/login", "/auth/refresh"];
    for (const [p, ops] of Object.entries(spec.paths)) {
      for (const op of Object.values(ops)) {
        assert.deepEqual(
          op.security,
          publicPaths.includes(p) ? [] : [{ bearerAuth: [] }],
          `Security mismatch on ${p}`
        );
      }
    }

    // 4. Validasi semua $ref schema tersedia di components.schemas
    const verifyRefs = (node) => {
      if (!node || typeof node !== "object") return;
      if (node.$ref) {
        const schemaName = node.$ref.split("/").pop();
        assert.ok(spec.components.schemas[schemaName], `Missing schema ref: ${node.$ref}`);
      }
      for (const child of Object.values(node)) {
        verifyRefs(child);
      }
    };
    verifyRefs(spec);

    // 5. Proteksi JWT (401 tanpa token) & koneksi DB dipanggil sekali (lazy init)
    const noTokenRes = await fetch(`${base}/api/produk`);
    assert.equal(noTokenRes.status, 401);
    assert.equal((await noTokenRes.json()).message, "Authorization token tidak ditemukan.");
    assert.equal(databaseCalls, 1);

    // 6. Tolak refresh token jika dipakai sebagai access token (401)
    const fakeRefresh = jwt.sign(
      { id: 1, email: "pemilik@ketoprakoblock.com", role: "pemilik", type: "refresh" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const wrongTypeRes = await fetch(`${base}/api/kategori`, {
      headers: { Authorization: `Bearer ${fakeRefresh}` },
    });
    assert.equal(wrongTypeRes.status, 401);

    // 7. Proteksi RBAC (role pelanggan ditolak akses endpoint pemilik -> 403)
    const pelangganToken = jwt.sign(
      { id: 3, nama: "Rafi", email: "pelanggan@ketoprakoblock.com", role: "pelanggan", type: "access" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const forbiddenUsersRes = await fetch(`${base}/api/users`, {
      headers: { Authorization: `Bearer ${pelangganToken}` },
    });
    assert.equal(forbiddenUsersRes.status, 403);

    const forbiddenCreateKategori = await fetch(`${base}/api/kategori`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${pelangganToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ nama: "Baru" }),
    });
    assert.equal(forbiddenCreateKategori.status, 403);

    // 8. Validasi parameter ID tidak valid -> 400
    const pemilikToken = jwt.sign(
      { id: 1, nama: "Pemilik", email: "pemilik@ketoprakoblock.com", role: "pemilik", type: "access" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const badIdRes = await fetch(`${base}/api/produk/bukan-angka`, {
      headers: { Authorization: `Bearer ${pemilikToken}` },
    });
    assert.equal(badIdRes.status, 400);

    // 9. Validasi input kosong untuk auth -> 400
    const badLogin = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(badLogin.status, 400);

    const badRegister = await fetch(`${base}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(badRegister.status, 400);

    const badRefresh = await fetch(`${base}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(badRefresh.status, 400);

    // 10. Endpoint tidak ditemukan -> 404
    const notFoundRes = await fetch(`${base}/api/tidak-ada`);
    assert.equal(notFoundRes.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
