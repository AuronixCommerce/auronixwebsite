import {cleanWebCitations,linkWebCitations} from '../../lib/aio/web-citations';
import {test,expect} from '@playwright/test';
import {publicAioSearchRequired, searchSnuzeiiii} from '../../lib/aio/web-search';
import {revealAioWords} from '../../lib/aio/reveal-stream';
import type {AioStreamEvent} from '../../lib/aio/types';

const auto = {mode:'aio-3', enabled:true};
const local = ['Hey how r u?', 'hello!!', 'Hey bro, how are you doing today?', 'Hi AIO', 'hey how r u bro',
  'how are you?', 'السلام علیکم', 'kese ho bhai', 'Good morning', 'hru?', "what’s up?", 'thanks!', 'continue',
  'Can you help me?', 'Write a short poem about the sea', 'Rewrite this email', '2+2?', 'What is 5 * 60?',
  'Summarize this text', 'Translate this into Urdu', 'Make me a table from this paragraph', 'Debug my code',
  'Do not search, explain gravity', 'Search for test@example.com','look up ACL-ABCD1',
  'Find my order today', 'What is my password?', 'Search using my API key', 'Search mat karo, kya hai?'];
const research = ['How do tides work?', 'Hey, what is the tallest mountain?', 'Singapore GDP 2025', 'NASA Artemis missions',
  'Compare the iPhone 13 and 16 in a table', 'What is the difference between FBA and FBM?',
  'Find affordable laptops for students', 'iPhone 16 vs Pixel 9', 'UK visitor visa requirements',
  'Make a table comparing the planets', 'best wireless headphones', 'weather in Lahore',
  'Pakistan ki population kitni hai?', 'آج موسم کیسا ہے؟', 'Tell me about the moon', 'How are solar panels made?'];

for (const [index, question] of Array.from(local.entries())) {
  test('stays local '+index,()=>expect(publicAioSearchRequired(question,auto),question).toBe(false));
}
for (const [index, question] of Array.from(research.entries())) {
  test('research '+index,()=>expect(publicAioSearchRequired(question,auto),question).toBe(true));
}
test('respects web preference, internal context and preview scope',()=>{
  expect(publicAioSearchRequired('Search for NASA',{...auto,enabled:false})).toBe(false);
  expect(publicAioSearchRequired('latest news',{mode:'aio-2'})).toBe(false);
  expect(publicAioSearchRequired('How can I apply?',{...auto,auronixTopic:true})).toBe(false);
  expect(publicAioSearchRequired('Make a CSV file',{...auto,file:true})).toBe(false);
  expect(publicAioSearchRequired('Research the latest NASA missions for a PDF',{...auto,file:true})).toBe(true);
  expect(publicAioSearchRequired('how r u?',{...auto,focusedQuery:'NASA'})).toBe(false);
  expect(publicAioSearchRequired('Compare models',{...auto,focusedQuery:'a@example.org'})).toBe(false);
});
test('normalizes real search response shape and rejects unsafe URLs',async()=>{
  const signal=new AbortController().signal;
  const results=await searchSnuzeiiii('solar energy',signal,async input=>{
    const url=new URL(String(input));
    expect(url.pathname).toBe('/api/search');
    expect(url.searchParams.get('q')).toBe('solar energy');
    return Response.json({results:[{url:'https://example.org/energy',title:'Energy'},
      {url:'javascript:alert(1)',title:'unsafe'},{url:'https://example.org/energy',title:'Duplicate'}]});
  });
  expect(results.map(source=>source.url)).toEqual(['https://example.org/energy']);
});
test('stream retains whitespace, punctuation, table boundaries and completion order',async()=>{
  const parts=['Some text\n\n| A',' | B |\n|--','-|---|\n| 1 | 2 |','\n\nLast',' word.'];
  async function* stream():AsyncGenerator<AioStreamEvent>{
    for(const token of parts)yield {type:'token',token};
    yield {type:'message_complete'} as AioStreamEvent;
  }
  let text='';
  for await(const e of revealAioWords(stream(),new AbortController().signal,0)){
    if(e.type==='token')text+=e.token;
    if(e.type==='message_complete')expect(text).toBe(parts.join(''));
  }
  expect(text).toBe(parts.join(''));
});

const citations=[{id:'web:2',title:'Earth',sourceType:'website' as const,url:'https://example.org/earth',excerpt:''}];
for (const marker of ['[2]', '【2】','[2](https://wrong.example)', '[[2]](https://wrong.example)',
  '[[2](https://example.org/earth)](https://wrong.example)', '[2] (https://wrong.example)']) {
  test('binds a single search result for '+marker,()=>{
    const text='| Earth | 12,742 km'+marker+' |';
    expect(linkWebCitations(text,citations)).toBe('| Earth | 12,742 km[2](https://example.org/earth) |');
  });
}
test('repairs saved nested table links without changing code or normal links',()=>{
  const sample='[[2](https://example.org/earth)](https://example.org/earth)';
  expect(cleanWebCitations(sample)).toBe('[2](https://example.org/earth)');
  const text='[Earth](https://example.org) `'+sample+'`\n```\n[2]\n```';
  expect(cleanWebCitations(text)).toBe(text);
  expect(linkWebCitations(text,citations)).toBe(text);
});
