// What the chamber does with an error it did not expect (server/api/app.ts):
// the response is a 500 that says only "internal error", and the error itself
// is logged, so on the server it is in Atrium's journal. A write the schema
// refuses is the client's error (D30), answered as such and not logged.
import { deepStrictEqual, strictEqual as assertEquals } from 'node:assert/strict';
import { HEAVYWEIGHT, testApi } from '../helpers/api.ts';

Deno.test('an error the chamber did not expect is a 500 that says "internal error", and is logged', async () => {
  const cause = new Error('unable to open database file');
  const api = testApi(() => {
    throw cause;
  });
  const { status, json } = await api.call('GET', '/api/events');
  assertEquals(status, 500);
  deepStrictEqual(json, { error: 'internal error' });
  deepStrictEqual(api.logged, [cause]);
});

Deno.test("a write the schema refuses is answered as the client's error, and nothing is logged", async () => {
  const api = testApi();
  const wbc = {
    sanctioning_body: 'WBC',
    area: 'World',
    weight_class_id: HEAVYWEIGHT,
    interim: false,
  };
  assertEquals((await api.call('POST', '/api/titles', wbc)).status, 201);
  const again = await api.call('POST', '/api/titles', wbc);
  // The second is refused by the table's UNIQUE, answered by constraintResponse.
  assertEquals(again.status, 409);
  assertEquals(again.json.error, 'already exists');
  deepStrictEqual(api.logged, []);
});

Deno.test('a request that succeeds logs nothing', async () => {
  const api = testApi();
  const { status } = await api.call('GET', '/api/health');
  assertEquals(status, 200);
  deepStrictEqual(api.logged, []);
});
