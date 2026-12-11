import assert from "node:assert/strict";
import { setTimeout as pause } from "node:timers/promises";
import test from "node:test";
import * as passwordHashingModule from "../../../packages/services/user/password-hashing.ts";

const passwordHashing = passwordHashingModule.default ?? passwordHashingModule;

test("the scrypt executor caps active password hashes at two", async () => {
  assert.equal(typeof passwordHashing.createScryptLimiter, "function");
  assert.equal(passwordHashing.MAX_SCRYPT_CONCURRENCY, 2);
  assert.equal(passwordHashing.MAX_PENDING_SCRYPT_OPERATIONS, 8);

  const limiter = passwordHashing.createScryptLimiter(passwordHashing.MAX_SCRYPT_CONCURRENCY);
  let active = 0;
  let highestActive = 0;

  await Promise.all(
    Array.from({ length: 7 }, () =>
      limiter.run(async () => {
        active += 1;
        highestActive = Math.max(highestActive, active);
        await pause(10);
        active -= 1;
      }),
    ),
  );

  assert.equal(highestActive, 2);
  assert.equal(active, 0);
});

test("the scrypt executor reserves a released slot for the queued operation", async () => {
  const limiter = passwordHashing.createScryptLimiter(1, 1);
  let releaseFirst;
  const first = limiter.run(
    () =>
      new Promise((resolve) => {
        releaseFirst = resolve;
      }),
  );

  const started = [];
  let active = 0;
  let highestActive = 0;
  const run = (name) =>
    limiter.run(async () => {
      started.push(name);
      active += 1;
      highestActive = Math.max(highestActive, active);
      await Promise.resolve();
      active -= 1;
    });

  const queued = run("queued");
  releaseFirst();
  // Submit after the release microtask but before the queued operation resumes.
  const newcomer = Promise.resolve().then(() => run("newcomer"));

  await Promise.all([first, queued, newcomer]);
  assert.equal(highestActive, 1);
  assert.deepEqual(started, ["queued", "newcomer"]);
});

test("the scrypt executor releases a slot when a hash operation rejects", async () => {
  const limiter = passwordHashing.createScryptLimiter(1);

  await assert.rejects(limiter.run(async () => Promise.reject(new Error("hash failed"))));
  assert.equal(await limiter.run(async () => "available"), "available");
});

test("the scrypt executor rejects work after its bounded pending queue fills", async () => {
  const limiter = passwordHashing.createScryptLimiter(1, 1);
  let releaseActive;
  const active = limiter.run(
    () =>
      new Promise((resolve) => {
        releaseActive = () => resolve("active");
      }),
  );
  const pending = limiter.run(async () => "pending");

  const overCapacity = limiter.run(async () => "rejected");
  const handledOverCapacity = overCapacity.then(
    () => "resolved",
    (error) => error.name,
  );
  const capacityResult = await Promise.race([
    handledOverCapacity,
    pause(20).then(() => "still-waiting"),
  ]);

  releaseActive();
  const results = await Promise.all([active, pending, handledOverCapacity]);
  assert.deepEqual(results.slice(0, 2), ["active", "pending"]);
  assert.equal(capacityResult, "ScryptCapacityError");
});
