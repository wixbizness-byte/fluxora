import test from "node:test";
import assert from "node:assert/strict";
import { isFreeAccount } from "../app/member/free-account.ts";

const setup = { tier: "Member", status: "inactive", effective_access: "Public" };
test("only neutral setup accounts are presented as Free", () => {
  assert.equal(isFreeAccount(setup), true);
  assert.equal(isFreeAccount(undefined), false);
  for (const overlay of ["Premium Trial", "Premium", "Creator", "Creator Preview", "Admin"]) {
    assert.equal(isFreeAccount({ ...setup, effective_access: overlay }), false);
  }
  for (const change of [{status:"blocked"}, {tier:"Premium"}, {access_origin:"paid"}, {expires_at:"2026-01-01"}]) {
    assert.equal(isFreeAccount({ ...setup, ...change }), false);
  }
});
