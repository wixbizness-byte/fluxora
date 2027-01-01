import assert from "node:assert/strict";
import test from "node:test";
import config from "../next.config.ts";
import { loginUrl, manualLink } from "../app/redeem/api.ts";

test("old voucher and admin routes redirect to main site pages without a loop", async () => {
  const redirects = await config.redirects();
  const routes = new Map(redirects.map(({source,destination})=>[source,destination]));
  assert.equal(routes.get("/prompts/redeem"),"/redeem");
  assert.equal(routes.get("/prompts/redeem/admin"),"/admin/redeem");
  assert.equal(routes.get("/redeem/admin"),"/admin/redeem");
  assert.equal(routes.has("/redeem"),false);
  assert.equal(routes.has("/admin/redeem"),false);
});

test("the existing sign-in gateway retains its admin and checkout destinations", () => {
  for (const query of ["/admin","?plan=premium","?order=00000000-0000-4000-8000-000000000001"]) {
    const url=new URL(loginUrl(query),"https://www.fluxora.wiki");
    assert.equal(url.pathname,"/prompts/member-login");
    assert.equal(url.searchParams.get("returnTo"),"/prompts/redeem"+query);
  }
});

test("opening a link requests a preview and only a separate submission can activate it", async t => {
  const calls=[];
  t.mock.method(globalThis,"fetch",async (url,options)=>{
    assert.equal(url,"/prompts/api/membership-vouchers");
    assert.equal(options.method,"POST");
    assert.equal(options.cache,"no-store");
    assert.equal(options.credentials,"same-origin");
    calls.push(JSON.parse(options.body));
    return Response.json({tier:"Premium",days:30});
  });
  const code="A".repeat(32);
  await manualLink(code);
  assert.deepEqual(calls,[{code,action:"preview"}]);
  const details={name:"Example",email:"test@example.com",custom:""};
  await manualLink(code,details);
  assert.deepEqual(calls[1],{code,...details,action:"activate"});
});
