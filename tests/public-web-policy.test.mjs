import test from "node:test";
import assert from "node:assert/strict";
import { isPublicAddress, assertPublicHost, resolvePublicHost, pinnedLookup, assertWebRedirect } from "../tools/public-web.mjs";
import { parseTarget, checkWebsite } from "../tools/web.mjs";

test("private, link-local, reserved, mapped and metadata addresses fail closed",()=>{
 for(const address of ["127.0.0.1","10.0.0.1","172.16.1.1","192.168.1.1","169.254.169.254","100.100.100.200","168.63.129.16","0.0.0.0","224.0.0.1","::1","::ffff:127.0.0.1","fc00::1","fe80::1","2001:db8::1","64:ff9b::a00:1"])assert.equal(isPublicAddress(address),false,address);
 assert.equal(isPublicAddress("1.1.1.1"),true);assert.equal(isPublicAddress("2606:4700:4700::1111"),true);
 for(const url of ["http://127.1/","http://2130706433/","http://0x7f000001/","http://[::ffff:7f00:1]/","http://metadata.google.internal/","http://localhost./","http://169.254.169.254/"])assert.throws(()=>parseTarget(url),/WEB_PRIVATE_TARGET_BLOCKED/,url);
 assert.throws(()=>assertPublicHost("foo.local"),/WEB_PRIVATE_TARGET_BLOCKED/);
});
test("all DNS answers are checked and the socket lookup is pinned",async()=>{
 let calls=0;
 const lookup=async()=>{calls++;return [{address:"1.1.1.1",family:4},{address:"127.0.0.1",family:4}];};
 await assert.rejects(resolvePublicHost("example.test",{lookup}),/WEB_PRIVATE_TARGET_BLOCKED/);
 const record=await resolvePublicHost("example.test",{lookup:async()=>[{address:"1.1.1.1",family:4}]});
 pinnedLookup(record)("different.test",{all:true},(err,rows)=>{assert.equal(err,null);assert.deepEqual(rows,[record]);});
 assert.equal(calls,1);
});
test("redirects are limited to authorised host and port, with no HTTPS downgrade",async()=>{
 assert.doesNotThrow(()=>assertWebRedirect(new URL("http://example.test"),new URL("https://example.test/a")));
 for(const dest of ["https://other.test/","https://example.test:8443/","http://example.test/","https://user:pass@example.test/","http://169.254.169.254/"])assert.throws(()=>assertWebRedirect(new URL("https://example.test"),new URL(dest)),/WEB_(?:PRIVATE_TARGET_BLOCKED|REDIRECT_OUTSIDE_SCOPE)/);
 let calls=0;
 await assert.rejects(checkWebsite("https://example.test",{consent:true,fetchImpl:async()=>{calls++;return new Response(null,{status:302,headers:{location:"http://169.254.169.254/"}});}}),/WEB_PRIVATE_TARGET_BLOCKED/);
 assert.equal(calls,1);
});
