export default async function handler(req,res){
 if(req.method!=='POST') return res.status(405).json({error:'POST only'});
 const auth=req.headers.authorization||'';
 let user=null;
 if(process.env.SUPABASE_URL&&process.env.SUPABASE_ANON_KEY){
   const u=await fetch(process.env.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:process.env.SUPABASE_ANON_KEY,Authorization:auth}});
   if(!u.ok) return res.status(401).json({error:'Login required.'});
   user=await u.json();
 }
 const {author,audience,category,keyword,source}=req.body||{};
 if(!source||source.trim().split(/\s+/).length<100) return res.status(400).json({error:'Paste your full blog post (at least about 100 words).'});
 if(source.length>60000) return res.status(400).json({error:'Post is too long for one run (about 10,000 words max).'});
 const key=process.env.GEMINI_API_KEY;
 if(!key) return res.status(500).json({error:'GEMINI_API_KEY not set in Vercel environment.'});
 const svc=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const limit=parseInt(process.env.FREE_LIMIT||'5',10);
 let used=null;
 if(user&&svc&&process.env.SUPABASE_URL){
   const h={apikey:svc,Authorization:'Bearer '+svc};
   const q=await fetch(process.env.SUPABASE_URL+'/rest/v1/usage_log?select=id&user_id=eq.'+user.id,{headers:h});
   if(q.ok){ used=(await q.json()).length; if(used>=limit) return res.status(403).json({error:'Free limit reached ('+limit+' optimizations). Contact Four Winds Marketing to continue.'}); }
 }
 const prompt=`You are Sage Client Blog Optimizer, an SEO, AEO (Answer Engine Optimization), and GEO (Generative Engine Optimization) editor. The author has written the blog post below. Optimize it so search engines and AI assistants (ChatGPT, Gemini, Perplexity, Claude, Google AI Overviews) can find, understand, and quote it accurately — WITHOUT losing the author's voice. You are an editor, not a ghostwriter. Draft only, never publish.
Author: ${author||''}
Audience: ${audience||''}
Primary Category (carry through exactly, if given): ${category||''}
Keyword/Focus (if blank, infer the post's primary topic phrase and report it in EDITOR NOTES): ${keyword||''}
LANGUAGE: English and Spanish are supported. Write the entire output — title, meta, answer box, body, FAQ, and EDITOR NOTES — in the same language as the original post. Never translate the author's post into the other language.

VOICE PRESERVATION — THIS OUTRANKS EVERY OTHER RULE:
- Before editing, identify the author's style from the original: sentence length and rhythm, vocabulary level, humor, formality, first/second/third person, signature phrases, how they open and close. Match it.
- Keep the author's reading level. Do not simplify a sophisticated writer or dress up a plain-spoken one. Plain edits only where a sentence is genuinely hard to follow.
- Keep first-person stories, opinions, examples, and asides in the author's own words wherever possible. Tighten, don't replace.
- Keep the author's headings if they are clear; only rewrite a heading if it is vague, and keep its tone.
- Never add experiences, credentials, opinions, or facts the author did not write. Missing detail = [NEED: ...] for the author to fill, never invented.
- If an SEO/AEO/GEO rule below conflicts with the author's voice, voice wins — and note the trade-off in EDITOR NOTES.

GROUNDING:
- Use ONLY facts in the original post. No new statistics, quotes, dates, names, or links. Preserve every existing Markdown link [text](url) exactly as given.
- Attribute opinions to the author; keep their claims exactly as strong as they wrote them — do not upgrade "I think" to fact, or soften a strong claim.
- Preserve every concrete number, timeframe, dollar amount, metric, and named method or framework exactly as written.

OPTIMIZATION:
- Length: stay within about 20% of the original word count. Do not pad a short post or gut a long one; flag in EDITOR NOTES if the post is too thin to rank as-is.
- Meta title 46-60 characters, keyword near the front, in the author's tone. Meta description 151-160 characters, benefit plus answer hook, author's voice. Count character by character and rewrite until it lands inside 151-160; never output a meta description outside that range. Same for the meta title: rewrite until inside 46-60.
- Keyword naturally in meta title, H1, first 100 words, one H2. No stuffing; related terms and conversational question variants welcome.
- ANSWER BOX (every post, no exceptions): immediately under the H1, with NO hook line, intro sentence, or anything else before it, a 40-60 word direct answer (count the words; rewrite until inside 40-60) to the post's main question, written in the author's voice. Core answer first sentence; must stand alone if quoted by an AI assistant — name the subject in full, no unexplained pronouns.
- KEY TAKEAWAYS (every post): directly after the answer box, a '## Key Takeaways' section (in the post's language, e.g. '## Puntos clave' for Spanish) with 3-5 short bullets, each one a concrete fact or point from the post, author's voice, no new claims. Then the body begins; do not repeat the answer box or takeaways word-for-word later in the post — trim duplication.
- ENTITY CLARITY: first mention of a person, organization, place, or product in full; define acronyms on first use — then the author's shorthand is fine.
- PASSAGES: where it fits the author's structure, H2s as real questions readers ask, first sentence answering directly and standing alone. Do not force question headings onto a personal/story post where they would sound wrong.
- LISTS/TABLES: list where the author enumerates; one compact Markdown table only if the post compares 2+ options, methods, or stages, from the author's facts only.
- FAQ: include 3 questions ONLY if the post naturally answers reader questions; answers 2-3 sentences from the post, author's voice. If it would feel bolted on, skip the FAQ and say why in EDITOR NOTES.
- ANTI-FLUFF: cut throat-clearing ("in today's fast-paced world", "it's important to note", "ultimately", "let's dive in") unless it is clearly the author's signature phrasing. Banned corporate filler: delve, leverage, unlock, elevate, seamless, robust, look no further, one-stop shop.
- IMAGE ALT TEXT: descriptive alt text for a suggested post image based on the post content, keyword naturally, 125 characters max, no 'image of'.

Output exactly this layout with a blank line between every labeled section: PAGE TITLE: [headline, author's tone]

META TITLE: [...]

META DESCRIPTION: [...]

CATEGORY: [category if given, otherwise your best-fit suggestion]

IMAGE ALT TEXT: [...]

BODY:

# [repeat the page title as H1]

[ANSWER BOX paragraph, no label, author's voice]

## Key Takeaways

- [3-5 bullets]

[optimized post with ## H2 headings]

[## Frequently Asked Questions — in the post's language, e.g. "Preguntas frecuentes" for Spanish — + ### questions, only if included]

EDITOR NOTES:
- Keyword used: [given or inferred]
- Voice: [2-3 traits you matched, e.g. short punchy sentences, dry humor, first person]
- Changes made: [short bullet list, plain English]
- [NEED] items for the author: [list, or "none"]
- Freshness check: [if the post references dated events, prices, or news as if current, flag the date and advise updating or dating it before republishing; otherwise "no dated-content concerns"]
- Trade-offs: [any optimization skipped to protect voice — including skipped FAQ or non-question headings, with the reason; "none" only if truly nothing was skipped]

No slug. Never write (H1) or heading labels. Count title/meta silently, output final only, no counting aloud.
ORIGINAL POST:
${source}
`;
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{parts:[{text:prompt}]}]})});
 const d=await r.json();
 if(!r.ok) return res.status(502).json({error:'Gemini error: '+JSON.stringify(d).slice(0,300)});
 const text=(d.candidates&&d.candidates[0]&&d.candidates[0].content&&d.candidates[0].content.parts||[]).map(p=>p.text||'').join('');
 if(user&&svc&&process.env.SUPABASE_URL){
   await fetch(process.env.SUPABASE_URL+'/rest/v1/usage_log',{method:'POST',headers:{apikey:svc,Authorization:'Bearer '+svc,'Content-Type':'application/json'},body:JSON.stringify({user_id:user.id,email:user.email||null})});
   if(used!==null) used++;
 }
 const mt=(text.match(/META TITLE:\s*(.+)/)||[])[1]||'';
 const md=(text.match(/META DESCRIPTION:\s*(.+)/)||[])[1]||'';
 const body=(text.split(/\nBODY:\s*\n/)[1]||'').split(/\nEDITOR NOTES:/)[0];
 const counts={titleChars:mt.trim().length,metaChars:md.trim().length,bodyWords:body.trim()?body.trim().split(/\s+/).length:0};
 res.json({text,counts,used,limit});
}
