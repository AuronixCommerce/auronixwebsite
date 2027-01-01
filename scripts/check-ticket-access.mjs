import assert from "node:assert/strict";
import { handleAdminTicketRead,projectAdminTickets,projectSellerTicket,projectCustomerMessages,validTicketId } from "../lib/support/ticket-access.ts";
const fixtures={
  earlier:{name:"Synthetic Customer A",email:"a@example.test",subject:"Test A",message:"Initial synthetic message",sellerUid:"owner-a",createdAt:100,updatedAt:100,status:"open",replyTokenHash:"secret-token-hash",autoReplyState:{lease:"private-lease"},messages:{a:{role:"customer",content:"Customer reply",createdAt:110},b:{role:"agent",content:"Staff reply",createdAt:120,attachmentNames:["synthetic.txt"],visibility:"public",rawEmailBody:"private-raw-mail"},c:{role:"admin",content:"Internal synthetic note",visibility:"internal",createdAt:130}},handoff:{summary:"Synthetic shared summary",consentedAt:101,messages:[{role:"user",content:"Synthetic chat",secret:"never-return"}]}},
  later:{id:"fake-stored-id",subject:"Test B",createdAt:200,updatedAt:250,status:"resolved",sellerUid:"owner-b",replyTokenHash:"secret-b"},
  bad:"malformed",
  "invalid/slash":{subject:"Invalid ID"}
};
const req=view=>new Request("https://example.test/api/admin/tickets"+(view?"?view="+view:""));
let checks=0, reads=0,authCalls=0;
const check=(label,fn)=>{fn();checks++;console.log("PASS",label)};
const readTickets=async()=>{reads++;return fixtures};
let r=await handleAdminTicketRead(req(),{authorize:async()=>{authCalls++;throw Error("Unauthorized");},readTickets});check("unauthenticated/unauthorized cannot read",()=>{assert.equal(r.status,401);assert.equal(reads,0);assert.equal(authCalls,1);assert.equal(r.headers.get("cache-control"),"private, no-store")});
r=await handleAdminTicketRead(new Request("https://example.test/api/admin/tickets",{headers:{"sec-fetch-site":"cross-site"}}),{authorize:async()=>{authCalls++;return{};},readTickets});check("cross-site denied before read",()=>{assert.equal(r.status,403);assert.equal(reads,0);assert.equal(authCalls,1)});
r=await handleAdminTicketRead(req("invalid"),{authorize:async()=>({uid:"synthetic-admin"}),readTickets});check("invalid mode no read",()=>{assert.equal(r.status,400);assert.equal(reads,0)});
r=await handleAdminTicketRead(req("count"),{authorize:async()=>({uid:"synthetic-admin"}),readTickets}); const count=await r.json();check("count-only response hides all records",()=>{assert.equal(r.status,200);assert.deepEqual(count,{count:4});assert.equal(reads,1)});
r=await handleAdminTicketRead(req("list"),{authorize:async()=>({uid:"synthetic-admin"}),readTickets}); const list=await r.json();check("authorized list sorted with authoritative IDs",()=>{assert.equal(r.status,200);assert.equal(reads,2);assert.deepEqual(list.tickets.map(t=>t.id),["later","earlier"]);assert.equal(r.headers.get("vary"),"Authorization, Cookie")});
const encoded=JSON.stringify(list);check("admin projection strips token hashes, raw mail and processing state",()=>{for(const secret of ["secret-token-hash","private-lease","private-raw-mail","never-return","fake-stored-id"])assert.ok(!encoded.includes(secret))});
check("admin workflow retains reviewed support fields",()=>{const t=list.tickets[1];assert.equal(t.message,"Initial synthetic message");assert.equal(t.messages.b.role,"admin");assert.deepEqual(t.messages.b.attachmentNames,["synthetic.txt"]);assert.equal(t.messages.c.content,"Internal synthetic note");assert.equal(t.handoff.messages[0].content,"Synthetic chat")});
check("seller receives own record only",()=>{assert.equal(projectSellerTicket("earlier",fixtures.earlier,"owner-b"),null);assert.equal(projectSellerTicket("earlier",fixtures.earlier,"owner-a").sellerUid,"owner-a")});
const seller=projectSellerTicket("earlier",fixtures.earlier,"owner-a");check("seller projection strips internal messages and secrets",()=>{assert.deepEqual(Object.keys(seller.messages),["a","b"]);assert.ok(!("replyTokenHash" in seller));assert.ok(!("handoff" in seller));assert.ok(!("autoReplyState" in seller));assert.ok(!("attachmentNames" in seller.messages.b))});
check("guest/partner thread preserves public message IDs and chronology",()=>{assert.deepEqual(projectCustomerMessages(fixtures.earlier.messages).map(m=>[m.id,m.role]),[["a","customer"],["b","admin"]])});
check("ticket IDs reject path and prototype injection",()=>{assert.equal(validTicketId("../users"),false);assert.equal(validTicketId("earlier/messages"),false);assert.equal(validTicketId("__proto__"),false);assert.equal(validTicketId("-firebase_id"),true)});
r=await handleAdminTicketRead(req(),{authorize:async()=>({uid:"synthetic-admin"}),readTickets:async()=>{throw Error("INTERNAL_SECRET");}}); const error=await r.json();check("backend failure does not expose internals",()=>{assert.equal(r.status,503);assert.ok(!JSON.stringify(error).includes("INTERNAL_SECRET"))});
console.log(checks,"synthetic ticket access assertions passed.");
