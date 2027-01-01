import assert from "node:assert/strict";
import test from "node:test";
import { catalogText, included, payments, planId, planUrl, schedule, validPlan } from "../app/billing/plans.ts";

const premium = { id:"premium", member_tier:"Premium", price_php:999, is_active:true };
const creator = { ...premium, id:"creator", member_tier:"Creator", price_php:1999 };
const tool = { ...premium, id:"tool", member_tier:"Tool", price_php:100 };

test("the same schedule preserves each peso with any remainder due first", () => {
  for (const price_php of [100, 479, 999, 1000, 1999, 2400]) {
    for (const n of [1,2,3]) {
      const parts = schedule({...premium,price_php},n);
      assert.equal(parts.length,n);
      assert.equal(parts.reduce((sum,p)=>sum+p.amount,0),price_php);
      assert.deepEqual(parts.map(p=>p.due),["Today","Day 30","Day 60"].slice(0,n));
    }
  }
  assert.deepEqual(schedule(premium,2).map(p=>p.amount),[500,499]);
  assert.deepEqual(schedule(creator,3).map(p=>p.amount),[667,666,666]);
});

test("pricing and checkout round-trip the selected offer and preserve legacy links", () => {
  for (const plan of [tool,premium,creator]) {
    for (const n of [1,2,3]) {
      for (const path of ["pricing","checkout"]) {
        const params = new URL(planUrl(path,plan,n),"https://example.invalid").searchParams;
        assert.equal(planId(params.get("plan")),plan.id);
        assert.equal(payments(params.get("installments")),plan === tool ? 1 : n);
      }
    }
  }
  assert.equal(planId("tools-monthly"),"tool");
  assert.equal(planId(["premium","creator"]),"!");
  assert.deepEqual(schedule(tool,3),[{due:"Today",amount:100}]);
});

test("only valid published amounts are displayed", () => {
  assert.equal(validPlan(premium),true);
  for(const price_php of [undefined,null,0,-1,NaN,Infinity,0.5]) assert.equal(validPlan({...premium,price_php}),false);
  assert.equal(validPlan({...premium,is_active:false}),false);
});

test("catalog respects tier boundaries and labels", () => {
  for(const tool_type of ["Tool","Workflow","CustomGPT"]) {
    for(const access_level of ["All","Premium","Creator"]) {
      const item = {tool_type,access_level};
      assert.equal(included(item,tool),tool_type==="Tool" && access_level==="All");
      assert.equal(included(item,premium),tool_type!=="Workflow" && access_level!=="Creator");
      assert.ok(included(item,creator));
    }
  }
  assert.equal(catalogText("Custom GPTs, GPT, CustomGPT"),"Plugins, Plugin, Plugin");
});
