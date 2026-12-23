const test=require('node:test');
const assert=require('node:assert/strict');
const {simpleParser}=require('mailparser');
const wire=lines=>Buffer.from(lines.join('\r\n'));

test('incoming HTML mail preserves Unicode text, safe links and reply references',async()=>{
 const mail=await simpleParser(wire(['From: Customer <customer@example.test>','To: support@example.test','Subject: Re: Support reference','Message-ID: <reply@example.test>','In-Reply-To: <ticket@example.test>','References: <ticket@example.test>','MIME-Version: 1.0','Content-Type: text/html; charset=utf-8','','<html><body><p>Thank you <strong>Auronix</strong>.</p><p>اردو · Café · 日本語</p><a href="https://example.test/help">Help</a></body></html>']));
 assert.equal(mail.from.value[0].address,'customer@example.test');
 assert.equal(mail.inReplyTo,'<ticket@example.test>');
 assert.match(mail.text,/Thank you Auronix/);
 assert.match(mail.text,/اردو · Café · 日本語/);
 assert.match(mail.text,/https:\/\/example.test\/help/);
});

test('incoming multipart mail keeps its plain reply and attachment bytes',async()=>{
 const mail=await simpleParser(wire(['From: customer@example.test','To: support@example.test','Subject: Attached details','MIME-Version: 1.0','Content-Type: multipart/mixed; boundary="aio-boundary"','','--aio-boundary','Content-Type: text/plain; charset=utf-8','','Here are the requested details.','--aio-boundary','Content-Type: text/plain; name="details.txt"','Content-Disposition: attachment; filename="details.txt"','Content-Transfer-Encoding: base64','','SGVsbG8gQXVyb25peCE=','--aio-boundary--','']));
 assert.match(mail.text,/Here are the requested details/);
 assert.equal(mail.attachments.length,1);
 assert.equal(mail.attachments[0].filename,'details.txt');
 assert.equal(mail.attachments[0].content.toString(),'Hello Auronix!');
});

test('incoming HTML fragments and malformed nesting still produce a readable reply',async()=>{
 const mail=await simpleParser(wire(['From: customer@example.test','To: support@example.test','Subject: Reply','MIME-Version: 1.0','Content-Type: text/html; charset=utf-8','','<div><p>Delivery update<br>Address confirmed &amp; ready.<b>Thank you']));
 assert.match(mail.text,/Delivery update/);
 assert.match(mail.text,/Address confirmed & ready/);
 assert.match(mail.text,/Thank you/);
});
