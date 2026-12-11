import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { setTimeout as pause } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";

const databaseDir = fileURLToPath(new URL("../../../packages/database/", import.meta.url));
const { sign } = createRequire(new URL("../../../packages/services/package.json", import.meta.url))(
  "jsonwebtoken",
);
const apiDir = fileURLToPath(new URL("../", import.meta.url));
const docker = (args, env = process.env) =>
  execFileSync("docker", args, { env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

async function freePort() {
  const socket = createServer();
  await new Promise((resolve, reject) =>
    socket.once("error", reject).listen(0, "127.0.0.1", resolve),
  );
  const { port } = socket.address();
  await new Promise((resolve, reject) =>
    socket.close((error) => (error ? reject(error) : resolve())),
  );
  return port;
}

async function eventually(check) {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      if (await check()) return;
    } catch {
      /* startup in progress */
    }
    await pause(250);
  }
  assert.fail("Test services did not become ready");
}

test(
  "sessions, ownership, and public submissions over tRPC and OpenAPI",
  { timeout: 60000 },
  async (t) => {
    const password = randomBytes(20).toString("hex");
    const container = docker(
      ["run", "--rm", "-d", "-e", "POSTGRES_PASSWORD", "-p", "127.0.0.1::5432", "postgres:15"],
      {
        ...process.env,
        POSTGRES_PASSWORD: password,
      },
    );
    assert.match(container, /^[a-f0-9]{64}$/);
    t.after(() => docker(["stop", container]));
    const address = docker(["port", container, "5432/tcp"]);
    assert.match(address, /^127\.0\.0\.1:\d+$/);
    assert.notEqual(address, "127.0.0.1:5433");
    await eventually(() =>
      docker(["exec", container, "pg_isready", "-h", "127.0.0.1", "-U", "postgres"]).includes(
        "accepting connections",
      ),
    );
    const port = await freePort();
    const base = "http://127.0.0.1:" + port;
    const origin = "http://localhost:3000";
    const env = {
      ...process.env,
      DATABASE_URL: "postgresql://postgres:" + password + "@" + address + "/postgres",
      JWT_SECRET: randomBytes(32).toString("hex"),
      NODE_ENV: "production",
      PORT: String(port),
      BASE_URL: base,
      WEB_ORIGIN: origin,
    };
    execFileSync(process.execPath, ["node_modules/drizzle-kit/bin.cjs", "migrate"], {
      cwd: databaseDir,
      env,
      stdio: "pipe",
    });
    const { Client } = createRequire(
      new URL("../../../packages/database/package.json", import.meta.url),
    )("pg");
    const database = new Client({ connectionString: env.DATABASE_URL });
    await database.connect();
    t.after(() => database.end());
    const revocationIndex = await database.query(
      "select 1 from pg_indexes where schemaname = current_schema() and tablename = $1 and indexname = $2",
      ["revoked_sessions", "revoked_sessions_expires_at_idx"],
    );
    assert.equal(revocationIndex.rowCount, 1);
    const api = spawn(process.execPath, ["dist/index.js"], {
      cwd: apiDir,
      env,
      stdio: "ignore",
      windowsHide: true,
    });
    t.after(() => api.kill());
    await eventually(
      async () => (await fetch(base + "/health", { signal: AbortSignal.timeout(1000) })).ok,
    );

    async function call(
      path,
      { cookie, data, method = "GET", rest = false, requestOrigin = origin, timeout = 5000 } = {},
    ) {
      const url = new URL((rest ? "/api/" : "/trpc/") + path, base);
      if (data && method === "GET") {
        if (rest)
          for (const [key, value] of Object.entries(data)) url.searchParams.set(key, String(value));
        else url.searchParams.set("input", JSON.stringify(data));
      }
      const response = await fetch(url, {
        method,
        headers: {
          Origin: requestOrigin,
          ...(cookie ? { Cookie: cookie } : {}),
          ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
        },
        ...(data && method === "POST" ? { body: JSON.stringify(data) } : {}),
        signal: AbortSignal.timeout(timeout),
      });
      const body = await response.json();
      return {
        http: response.status,
        value: rest ? body : body.result?.data,
        code: body.error?.data?.code,
        cookie: response.headers.get("set-cookie"),
        cors: response.headers.get("access-control-allow-origin"),
      };
    }

    assert.equal((await call("auth.getLoggedInUserInfo")).http, 401);
    assert.equal(
      (await call("auth.getLoggedInUserInfo", { cookie: "authentication-token=invalid" })).code,
      "UNAUTHORIZED",
    );
    const accounts = [];
    for (const name of ["owner-a", "owner-b"]) {
      const data = { email: name + "@example.test", password: "isolated-test-password" };
      const signup = await call("auth.createUserWithEmailAndPassword", {
        method: "POST",
        data: { ...data, fullName: name },
      });
      assert.equal(signup.http, 200);
      assert.match(signup.cookie, /HttpOnly/i);
      assert.match(signup.cookie, /Secure/i);
      assert.match(signup.cookie, /SameSite=Strict/i);
      assert.equal(signup.cors, origin);
      const storedAccount = await database.query(
        "select password, salt from users where email = $1",
        [data.email],
      );
      assert.match(storedAccount.rows[0].password, /^scrypt\$v1\$N=131072,r=8,p=1\$/);
      assert.equal(storedAccount.rows[0].password.includes(data.password), false);
      assert.equal(storedAccount.rows[0].salt, null);
      const login = await call("auth.signInUserWithEmailAndPassword", { method: "POST", data });
      assert.equal(login.http, 200);
      const cookie = login.cookie.split(";")[0];
      assert.equal((await call("auth.getLoggedInUserInfo", { cookie })).value.email, data.email);
      const form = await call("form.createForm", { cookie, method: "POST", data: { title: name } });
      assert.equal(form.http, 200);
      const formId = form.value.id;
      const field = await call("form.createField", {
        cookie,
        method: "POST",
        data: { formId, label: name, type: "TEXT" },
      });
      assert.equal(field.http, 200);
      accounts.push({
        cookie,
        email: data.email,
        formId,
        fieldId: field.value.id,
        name,
        password: data.password,
        userId: signup.value.id,
      });
    }

    const authenticationBurst = await Promise.all(
      Array.from({ length: 12 }, () =>
        call("auth.signInUserWithEmailAndPassword", {
          method: "POST",
          data: { email: accounts[0].email, password: accounts[0].password },
        }),
      ),
    );
    const burstStatuses = authenticationBurst.map(({ http }) => http);
    assert.ok(burstStatuses.includes(503));
    assert.ok(burstStatuses.every((status) => status === 200 || status === 503));
    assert.ok(
      authenticationBurst
        .filter(({ http }) => http === 503)
        .every(({ code }) => code === "SERVICE_UNAVAILABLE"),
    );

    const legacyPassword = "legacy-password-for-integration";
    const legacySalt = randomBytes(16).toString("hex");
    const legacyHash = createHmac("sha256", legacySalt).update(legacyPassword).digest("hex");
    const legacyEmail = "legacy@example.test";
    const legacyUser = await database.query(
      "insert into users (full_name, email, password, salt) values ($1, $2, $3, $4) returning id",
      ["Legacy Account", legacyEmail, legacyHash, legacySalt],
    );
    assert.equal(
      (
        await call("auth.signInUserWithEmailAndPassword", {
          method: "POST",
          data: { email: legacyEmail, password: "incorrect-password" },
        })
      ).http,
      401,
    );
    let legacyStored = await database.query("select password, salt from users where id = $1", [
      legacyUser.rows[0].id,
    ]);
    assert.equal(legacyStored.rows[0].password, legacyHash);
    assert.equal(legacyStored.rows[0].salt, legacySalt);
    const concurrentLegacyLogins = await Promise.all(
      Array.from({ length: 2 }, () =>
        call("auth.signInUserWithEmailAndPassword", {
          method: "POST",
          data: { email: legacyEmail, password: legacyPassword },
        }),
      ),
    );
    assert.deepEqual(
      concurrentLegacyLogins.map(({ http }) => http),
      [200, 200],
    );
    legacyStored = await database.query("select password, salt from users where id = $1", [
      legacyUser.rows[0].id,
    ]);
    assert.match(legacyStored.rows[0].password, /^scrypt\$v1\$N=131072,r=8,p=1\$/);
    assert.notEqual(legacyStored.rows[0].password, legacyPassword);
    assert.equal(legacyStored.rows[0].salt, null);
    assert.equal(
      (
        await call("auth.signInUserWithEmailAndPassword", {
          method: "POST",
          data: { email: legacyEmail, password: legacyPassword },
        })
      ).http,
      200,
    );

    const malformedEmail = "malformed-hash@example.test";
    await database.query(
      "insert into users (full_name, email, password, salt) values ($1, $2, $3, null)",
      ["Malformed Hash", malformedEmail, "scrypt$unknown$invalid"],
    );
    assert.equal(
      (
        await call("auth.signInUserWithEmailAndPassword", {
          method: "POST",
          data: { email: malformedEmail, password: "some-password" },
        })
      ).http,
      401,
    );
    for (const [owner, other] of [
      [accounts[0], accounts[1]],
      [accounts[1], accounts[0]],
    ]) {
      const { formId, fieldId } = owner;
      for (const rest of [false, true]) {
        const prefix = rest ? "form/" : "form.";
        const readFields = await call(prefix + "getFields", {
          rest,
          cookie: other.cookie,
          data: { formId },
          method: rest ? "POST" : "GET",
        });
        assert.equal(readFields.http, 404);
        for (const [name, data] of [
          ["createField", { formId, label: "Denied field", type: "TEXT" }],
          ["updateField", { fieldId, label: "Denied update" }],
          ["deleteField", { fieldId }],
        ]) {
          assert.equal(
            (await call(prefix + name, { rest, cookie: other.cookie, data, method: "POST" })).http,
            404,
          );
        }
        assert.equal(
          (
            await call(prefix + "getFormSubmissions", {
              rest,
              cookie: other.cookie,
              data: { formId },
            })
          ).http,
          404,
        );
      }
      assert.deepEqual(
        (await call("form.listForms", { cookie: owner.cookie })).value.map((f) => f.id),
        [formId],
      );
      const fields = await call("form.getFields", { cookie: owner.cookie, data: { formId } });
      assert.deepEqual(
        fields.value.map((f) => [f.id, f.label]),
        [[fieldId, owner.name]],
      );
      assert.equal(
        (
          await call("form.updateField", {
            cookie: owner.cookie,
            method: "POST",
            data: { fieldId, label: "Owner update" },
          })
        ).http,
        200,
      );
      assert.equal((await call("form.getForm", { data: { formId } })).http, 200);
      assert.equal(
        (
          await call("form.submitForm", {
            method: "POST",
            data: { formId, values: [{ formFieldId: fieldId, value: "Public answer" }] },
          })
        ).http,
        200,
      );
      const responses = await call("form.getFormSubmissions", {
        cookie: owner.cookie,
        data: { formId },
      });
      assert.deepEqual(responses.value[0].values, [
        { formFieldId: fieldId, value: "Public answer" },
      ]);
    }
    await t.test("submission validation through both public transports", async () => {
      const owner = accounts[0];
      const cookie = owner.cookie;
      const post = (path, data) => call(path, { method: "POST", data, cookie });
      const {
        value: { id: formId },
      } = await post("form.createForm", { title: "Validation test" });
      assert.deepEqual((await call("form.getForm", { data: { formId } })).value.fields, []);
      const answers = [];
      for (const [type, value] of [
        ["TEXT", "  preserved  "],
        ["EMAIL", "answer@example.test"],
        ["YES_NO", "no"],
        ["NUMBER", "0"],
        ["PASSWORD", "  masked-answer  "],
      ]) {
        const field = await post("form.createField", {
          formId,
          label: "Same label",
          type,
          isRequired: true,
        });
        assert.equal(field.http, 200);
        answers.push({ formFieldId: field.value.id, value });
      }
      const optional = await post("form.createField", { formId, label: "Optional", type: "TEXT" });
      assert.equal(optional.http, 200);
      const missingId = "00000000-0000-4000-8000-000000000099";
      const replaceValue = (i, value) => answers.map((a, j) => (i === j ? { ...a, value } : a));
      const invalid = [
        [],
        answers.slice(0, 4),
        replaceValue(0, "  "),
        replaceValue(1, "email"),
        replaceValue(2, "Yes"),
        replaceValue(3, "0x10"),
        replaceValue(3, "1e999"),
        replaceValue(4, " "),
        [...answers, { ...answers[0], formFieldId: answers[0].formFieldId.toUpperCase() }],
        [...answers, { formFieldId: missingId, value: "unknown" }],
        [...answers, { formFieldId: accounts[1].fieldId, value: "unrelated" }],
        [...answers, { formFieldId: optional.value.id, value: " " }],
      ];
      const read = () => call("form.getFormSubmissions", { cookie, data: { formId } });
      for (const rest of [false, true]) {
        const submit = (id, values) =>
          call(rest ? "form/submitForm" : "form.submitForm", {
            rest,
            method: "POST",
            data: { formId: id, values },
          });
        for (const [index, values] of invalid.entries()) {
          assert.equal((await submit(formId, values)).http, 400, "invalid case " + index);
        }
        assert.equal((await submit(missingId, answers)).http, 404);
        assert.equal((await read()).value.length, rest ? 1 : 0);
        const valid = rest ? replaceValue(3, "-1.25e2") : answers;
        const saved = await submit(formId, valid);
        assert.equal(saved.http, 200);
        assert.deepEqual(
          (await read()).value.find(({ id }) => id === saved.value.id).values,
          valid,
        );
      }

      const { Client } = createRequire(
        new URL("../../../packages/database/package.json", import.meta.url),
      )("pg");
      const editor = new Client({ connectionString: env.DATABASE_URL });
      await editor.connect();
      let pending;
      try {
        await editor.query("begin");
        await editor.query("update form_fields set is_required = true where id = $1", [
          optional.value.id,
        ]);
        pending = call("form.submitForm", {
          method: "POST",
          data: { formId, values: answers },
          timeout: 20000,
        }).then(
          (response) => ({ response }),
          (error) => ({ error }),
        );
        await eventually(async () => {
          // PostgreSQL otherwise reuses this transaction's activity snapshot.
          await editor.query("select pg_stat_clear_snapshot()");
          const { rows } = await editor.query(
            "select 1 from pg_stat_activity where wait_event_type = 'Lock' and query ilike '%for share%'",
          );
          return rows.length > 0;
        });
        await editor.query("commit");
        const result = await pending;
        if (result.error) throw result.error;
        assert.equal(result.response.http, 400);
        const historical = (await read()).value;
        assert.equal(historical.length, 2);
        assert.ok(historical.some((row) => JSON.stringify(row.values) === JSON.stringify(answers)));
      } finally {
        await editor.query("rollback").catch(() => {});
        await editor.end();
        await pending;
      }
    });

    const expired = sign({ id: accounts[0].userId }, env.JWT_SECRET, {
      algorithm: "HS256",
      expiresIn: -1,
    });
    assert.equal(
      (await call("auth.getLoggedInUserInfo", { cookie: "authentication-token=" + expired })).http,
      401,
    );
    const expiredLogout = await call("auth.logout", {
      method: "POST",
      data: {},
      cookie: "authentication-token=" + expired,
    });
    assert.equal(expiredLogout.http, 200);
    assert.match(expiredLogout.cookie, /authentication-token=;/);
    const expiredHash = createHash("sha256").update(expired).digest("hex");
    const expiredRevocation = await database.query(
      "select token_hash from revoked_sessions where token_hash = $1",
      [expiredHash],
    );
    assert.equal(expiredRevocation.rowCount, 0);
    const malformedLogout = await call("auth.logout", {
      method: "POST",
      data: {},
      cookie: "authentication-token=malformed",
    });
    assert.equal(malformedLogout.http, 200);
    assert.match(malformedLogout.cookie, /authentication-token=;/);
    assert.equal(
      (
        await call("auth.logout", {
          method: "POST",
          data: {},
          requestOrigin: "https://untrusted.invalid",
        })
      ).http,
      403,
    );
    const independentLogin = await call("auth.signInUserWithEmailAndPassword", {
      method: "POST",
      data: { email: accounts[0].email, password: accounts[0].password },
    });
    assert.equal(independentLogin.http, 200);
    const independentCookie = independentLogin.cookie.split(";")[0];
    assert.notEqual(independentCookie, accounts[0].cookie);
    assert.equal((await call("auth.getLoggedInUserInfo", { cookie: independentCookie })).http, 200);
    const logout = await call("auth.logout", {
      method: "POST",
      data: {},
      cookie: accounts[0].cookie,
    });
    assert.equal(logout.http, 200);
    assert.match(logout.cookie, /authentication-token=;/);
    assert.match(logout.cookie, /Secure/i);
    const revokedToken = accounts[0].cookie.slice("authentication-token=".length);
    const revokedHash = createHash("sha256").update(revokedToken).digest("hex");
    const revokedRecord = await database.query(
      "select token_hash from revoked_sessions where token_hash = $1",
      [revokedHash],
    );
    assert.equal(revokedRecord.rowCount, 1);
    assert.equal(
      (await call("auth.getLoggedInUserInfo", { cookie: accounts[0].cookie })).http,
      401,
    );
    assert.equal(
      (
        await call("auth.logout", {
          method: "POST",
          data: {},
          cookie: accounts[0].cookie,
        })
      ).http,
      200,
    );
    assert.equal(
      (
        await call("form/getFormSubmissions", {
          rest: true,
          method: "GET",
          data: { formId: accounts[0].formId },
          cookie: accounts[0].cookie,
        })
      ).http,
      401,
    );

    assert.equal((await call("auth.getLoggedInUserInfo", { cookie: independentCookie })).http, 200);
    assert.equal(
      (
        await call("form/getFormSubmissions", {
          rest: true,
          method: "GET",
          data: { formId: accounts[0].formId },
          cookie: independentCookie,
        })
      ).http,
      200,
    );

    const legacyToken = sign({ id: accounts[0].userId }, env.JWT_SECRET, {
      algorithm: "HS256",
      expiresIn: 3600,
    });
    const legacyCookie = "authentication-token=" + legacyToken;
    assert.equal((await call("auth.getLoggedInUserInfo", { cookie: legacyCookie })).http, 200);
    assert.equal(
      (await call("auth.logout", { method: "POST", data: {}, cookie: legacyCookie })).http,
      200,
    );
    assert.equal((await call("auth.getLoggedInUserInfo", { cookie: legacyCookie })).http, 401);
    const anonymousLogout = await call("auth.logout", { method: "POST", data: {} });
    assert.equal(anonymousLogout.http, 200);
    assert.match(anonymousLogout.cookie, /authentication-token=;/);
  },
);
