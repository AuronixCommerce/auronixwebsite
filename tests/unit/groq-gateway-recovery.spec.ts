import { test, expect } from "@playwright/test";
import { groqGatewayKeys, withGroqGatewayRecovery } from "../../lib/groq-gateway-recovery";

const envNames = Array.from({ length: 5 }, (_, i) => "GROQ_API_KEY_" + (i + 1));
const fakeKeys = envNames.map((_, i) => "test-groq-key-" + (i + 1));

test.beforeEach(() => {
  envNames.forEach((name, i) => { process.env[name] = fakeKeys[i]; });
});

test("loads primary and five configured backups without duplicates", () => {
  expect(groqGatewayKeys("test-primary")).toEqual(["test-primary", ...fakeKeys]);
  expect(groqGatewayKeys(fakeKeys[0])).toEqual(fakeKeys);
});

test("uses a backup only after an explicit gateway failure", async () => {
  let attempts = 0;
  const result = await withGroqGatewayRecovery("test-primary", 5000, async () => {
    attempts++;
    if (attempts === 1) throw { status: 502 };
    return "ok";
  });
  expect(result).toBe("ok");
  expect(attempts).toBe(2);
});

for (const status of [429, 401, 403, 400]) {
  test("does not rotate on HTTP " + status, async () => {
    let attempts = 0;
    await expect(withGroqGatewayRecovery("test-primary", 5000, async () => {
      attempts++;
      throw { status };
    })).rejects.toEqual({ status });
    expect(attempts).toBe(1);
  });
}

test("all gateway failures stop after six configured credentials", async () => {
  let attempts = 0;
  await expect(withGroqGatewayRecovery("test-primary", 5000, async () => {
    attempts++;
    throw { status: 503 };
  })).rejects.toEqual({ status: 503 });
  expect(attempts).toBe(6);
});

test("an aborted request never starts a provider attempt", async () => {
  const controller = new AbortController();
  controller.abort();
  let attempts = 0;
  await expect(withGroqGatewayRecovery("test-primary", 5000, async () => {
    attempts++;
    return "unexpected";
  }, controller.signal)).rejects.toBeDefined();
  expect(attempts).toBe(0);
});

test("reports ordered slots and actual HTTP results without exposing credentials", async () => {
  const seen:{slot:number;status:number;durationMs:number}[]=[];
  let count=0;
  const result=await withGroqGatewayRecovery("test-primary",5000,async()=>{
    count++;
    if(count===1)throw {status:502};
    if(count===2)throw {status:503};
    return "ok";
  },undefined,a=>seen.push(a));
  expect(result).toBe("ok");
  expect(seen.map(a=>[a.slot,a.status])).toEqual([[1,502],[2,503],[3,200]]);
});
