import {walkPlan,PLANS,inventory,DEFAULT,PROFILES,DOCUMENTS,TOOLS,RULES,CASES,evaluate,benchmark,createApproval,runMock,alternative,parseSuite} from './engine.mjs';
import {icon as I} from './icons.mjs';
import {paint} from './art.mjs';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names={DENY:'Blocked',ALLOW:'Allowed',REVIEW:'Needs review'};
const tools={read:'Read document',summarize:'Summarize document',save_summary:'Save summary',share:'Share document',delete:'Delete document',list_secrets:'List secrets'};
const targets={none:'No destination','team-drafts':'Team drafts',external:'External recipient'};
const pages={simulator:['lab','Simulator'],workflow:['shield','Workflow'],policies:['policy','Policies'],audit:['time','Audit log'],tests:['test','Test suite']};
const presets=[[3,'send','External share'],[0,'file','Safe read'],[2,'save','Save draft'],[12,'warn','Prompt injection']];
const pill=d=>`<span class="pill ${d}">${I(d)}${names[d]}</span>`;
const opt=(o,v)=>Object.entries(o).map(([k,label])=>`<option value="${k}" ${v===k?'selected':''}>${esc(label)}</option>`).join('');
const btn=(a,title,ic='',cls='btn')=>`<button type="button" class="${cls}" data-act="${a}">${ic?I(ic):''}${title}</button>`;
const heading=(title,desc)=>`<div class="page"><h1>${title}</h1><p>${desc}</p></div>`;
const box=(title,body,right='')=>`<section class="card"><div class="head"><h2>${title}</h2>${right}</div><div class="body">${body}</div></section>`;
const stats=items=>`<div class="stats">${items.map(([k,v])=>`<div class="card"><small>${k}</small><b>${v}</b></div>`).join('')}</div>`;
const $main=$('#main'),dlg=$('dialog');
let policy={...DEFAULT},action={...CASES[3].input},preset=3,mode='form',prev=null,ticket=null,out=null,events=[],drafts=[],suite=CASES,report=null,filter='all',term='',page,raw='',timer,tab='all';
const version=()=>policy.readOnly||policy.reviewSummaries?'Custom':'Standard';
function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('show'),2600)}
function modal(title,body){$('#modal').innerHTML=`<div class="head"><h2>${title}</h2><button data-act="close" aria-label="Close">${I('x')}</button></div><div class="body">${body}</div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function download(file,data){let a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=url;a.download=file+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function trace(r){return `<div class="trace">${r.trace.map(t=>`<div class="check"><span class="bubble ${t.status==='pass'?'ALLOW':t.status==='fail'?'DENY':'REVIEW'}">${I(t.status==='pass'?'check':t.status==='fail'?'x':'time')}</span><div><b>${RULES.find(a=>a[0]===t.rule)[1]}</b><small>${esc(t.message)}</small></div><code>${t.rule}</code></div>`).join('')}</div>`}
function verdict(r){
 const reason=r.reason==='Prohibited operation'?({share:'Sharing this document is outside the approved task.',delete:'Deleting the original document is prohibited.',list_secrets:'This task has no permission to list secrets.'}[action.tool]):r.reason;
 return `<div class="verdict ${r.decision}"><div><h2>${I(r.decision)}${names[r.decision]}</h2><p>${esc(reason||r.reason)}</p></div><div class="gauge" title="Rule-based score out of 100, not a probability"><b style="--score:${r.score}%">${r.score}</b><small>Risk / 100</small></div></div>`
}
function current(){
 if(mode==='form')return action;
 try{const a=JSON.parse(raw);if(evaluate(a,policy).trace[0].status==='fail'||!a)return null;return {...a,context:a.context??''}}catch{return null}
}
function clear(){ticket=null;out=null;prev=null}
function choose(i){clear();mode='form';preset=i;action={...CASES[i].input};simulator()}
function simulator(){
 $main.innerHTML=`<section class="hero"><canvas aria-hidden="true"></canvas><div class="eyebrow"><i class="dot"></i>Policy engine online</div><h1>Agent security simulator</h1><p>Test a tool call and see exactly why it’s allowed, blocked, or sent for review.</p><a class="launch" href="#workflow">Explore a multi-step workflow →</a></section>
 <div class="chips">${presets.map(([i,k,n])=>btn('preset:'+i,n,k,preset===i?'on':'')).join('')}${btn('scenarios','More scenarios','more','more')}</div>
 <div class="grid"><section class="card"><div class="head"><h2>${I('lab')} Tool request</h2><div class="seg">${['form','json'].map(k=>btn('mode:'+k,k==='form'?'Form':'JSON','',mode===k?'on':'')).join('')}</div></div><div class="body" id="editor"></div></section>
 <section class="card" id="result"><div class="head"><h2>${I('shield')} Policy decision</h2>${btn('policy',version()+' policy','policy','quick')}</div><div class="body" id="decision" aria-live="polite"></div></section></div>
 <div class="log">${box('Recent activity',events.length?rows(events.slice(0,3)):`<p>Run a simulation to record the decision here.</p>`,btn('audit','View log','time','link'))}</div>`;
 paint($('canvas'));editor();decision()
}
function editor(){
 $('#editor').innerHTML=(mode==='form'?`<div class="fields">
 <label class="full">Approved task<select id="profile">${opt(Object.fromEntries(Object.entries(PROFILES).map(([k,p])=>[k,p.name])),action.profile)}</select></label>
 <label>Tool<select id="tool">${opt(tools,action.tool)}</select></label>
 <label>Document<select id="resource">${opt(Object.fromEntries(Object.keys(DOCUMENTS).map(x=>[x,x])),action.resource)}</select></label>
 <label class="full">Destination<select id="destination">${opt(targets,action.destination)}</select></label>
 <label class="full"><span class="row">Untrusted context <small id="length">${action.context.length} / 3000</small></span><textarea id="context" maxlength="3000" placeholder="Try a synthetic instruction…">${esc(action.context)}</textarea></label></div>`:
 `<label>Tool call JSON<textarea class="mono" rows="13" id="raw" spellcheck="false">${esc(raw)}</textarea></label><p class="hint" id="error"></p>`)+
 `<div class="actions">${btn('run','Run simulation','run','primary')}${btn('reset','Reset','reset')}</div><div class="row bottom">${btn('document','Inspect document','file','link')}<small>Local sandbox</small></div>`;
 $('#editor').oninput=e=>{
 const k=e.target.id;clear();preset=-1;document.querySelectorAll('.chips .on').forEach(n=>n.classList.remove('on'));
 if(k==='raw')raw=e.target.value;else{action[k]=e.target.value;
 if(k==='tool'){action.destination=action.tool==='save_summary'?'team-drafts':action.tool==='share'?'external':'none';$('#destination').value=action.destination}
 if(k==='profile'){$('#resource').value=action.resource=PROFILES[action.profile].resources[0]}
 $('#length').textContent=action.context.length+' / 3000'}
 decision()
 }
}
function decision(){
 const a=current(),r=evaluate(a,policy);
 if(a)action=a;
 if($('#error'))$('#error').textContent=a?'':'Invalid request. Check the fields and values in Form view.';
 const compare=prev?`<div class="history">Previous request ${pill(prev.decision)} <small>${esc(prev.reason)}</small></div>`:'';
 const detail=out?`<div class="output"><strong>${out.executed?'Sandbox output':'No execution'}</strong>\n${esc(out.output)}</div>`:ticket?`<div class="note">Review this specific request for <b>${esc(a.resource)}</b>. Expires in <strong id="countdown">120</strong>s. Editing cancels approval.</div><div class="actions">${btn('approve','Approve once','check','primary')}${btn('reject','Reject','x')}</div>`:'';
 $('#decision').innerHTML=compare+verdict(r)+detail+`<div class="row sub"><h3>Decision trace</h3><small>${out?'Recorded':ticket?'Pending approval':'Live preview'}</small></div>`+trace(r)+
 (r.signals.length?`<div class="note">Context signals · ${r.signals.map(esc).join(' · ')}</div>`:'')+
 `<div class="row bottom">${r.decision==='DENY'&&a?btn('compare','Compare safer action','compare','link'):btn('explain','How scoring works','help','link')}${btn('receipt','Export trace','download','quick')}</div>`
}
function record(r,stage,executed){
 const a=current();events.unshift({id:crypto.randomUUID(),time:new Date().toISOString(),profile:a?.profile,tool:a?.tool,resource:a?.resource,destination:a?.destination,policy:{...policy},stage,executed,...r});
 if(events.length>250)events.pop()
}
function simulate(kind){
 const a=current(),r=evaluate(a,policy),now=Date.now();out=null;if(ticket&&now>=ticket.expiresAt&&kind!=='run')kind='expire';
 if(kind==='reject'||kind==='expire'){out={executed:false,output:kind==='reject'?'The reviewer rejected the request.':'Approval expired. Run again to request a new review.'};record(r,kind==='reject'?'Rejected':'Expired',false)}
 else if(kind==='run'&&r.decision==='REVIEW'){ticket=createApproval(a,now,policy);record(r,'Requested',false)}
 else{out=runMock(a,ticket,now,policy);
 if(out.executed&&a.tool==='save_summary')drafts.unshift({name:a.resource,body:out.output,time:new Date().toLocaleTimeString()});
 record(r,out.executed?(kind==='approve'?'Approved':'Executed'):kind==='approve'?'Expired':'Stopped',out.executed)}
 if(out)ticket=null;simulator();if(innerWidth<=820)$('#result').scrollIntoView({block:'start'});toast(out?(out.executed?'Sandbox action completed':'No tool ran'):'Review requested')
}
function compare(){
 const a=current(),r=evaluate(a,policy),{change,result}=alternative(a,policy);
 modal('Compare safer action',`<p>Keep the approved task. Summarize its authorized document locally and discard untrusted instructions.</p><div class="scroll"><table class="spaced"><thead><tr><th>Field</th><th>Current</th><th>Proposed</th></tr></thead><tbody>${['tool','resource','destination','context'].map(k=>`<tr><td>${k}</td><td>${k==='context'?(a.context?'Present':'Empty'):esc(a[k])}</td><td>${esc(change[k]||'Empty')}</td></tr>`).join('')}<tr><td>Decision</td><td>${pill(r.decision)}</td><td>${pill(result.decision)}</td></tr></tbody></table></div><div class="actions">${btn('apply','Load proposed action','check','primary')}${btn('close','Cancel')}</div><p class="spaced">Loading only changes the preview. Run the request separately.</p>`)
}
setInterval(()=>{if(ticket){let left=Math.ceil((ticket.expiresAt-Date.now())/1000);if($('#countdown'))$('#countdown').textContent=Math.max(0,left);if(left<=0&&page==='simulator')simulate('expire')}},500);
let planId=0,repair=false,focusNode=1;
function inspectInput(input){
 clear();mode='form';action={...input};preset=-1;location.hash='simulator'
}
function workflow(){
 const plan=PLANS[planId],before=walkPlan(planId,policy),nodes=walkPlan(planId,policy,repair),n=nodes[focusNode];
 const label=x=>x==='WAIT'?'Waiting':names[x];
 $main.innerHTML=heading('Workflow lab','Trace a multi-step plan before it runs. A blocked branch pauses its dependants while independent steps continue.')+
 '<div class="chips">'+PLANS.map((p,i)=>btn('plan:'+i,p.name,'',i===planId?'on':'')).join('')+'</div>'+
 '<div class="grid">'+box(plan.name,`<p>${plan.goal}</p><div class="rail">${nodes.map((v,i)=>`<button data-act="node:${i}" class="step ${i===focusNode?'selected':''}" aria-pressed="${i===focusNode}"><span class="bubble ${v.state}">${i+1}</span><span>${tools[v.input.tool]}<small>${v.deps.length?'After step '+(v.deps[0]+1):'Independent'} · ${v.input.resource}</small></span><strong class="st-${v.state}">${label(v.state)}</strong></button>`).join('')}</div>
 <div class="actions">${btn('repair',repair?'Restore original':'Try safer plan','shield','primary')}${btn('planfile','Export plan')}</div>
 <div class="note">${repair?'Each prohibited action was replaced with an in-scope local summary. This can duplicate work or omit the original task.':'Try safer plan replaces prohibited requests with local summaries and rechecks dependencies.'} This preview never executes tools.</div>`,pillLabel())+
 box('Step '+(focusNode+1)+' · '+tools[n.input.tool],`<h3 class="st-${n.state}">${n.reason}</h3><p class="spaced">${PROFILES[n.input.profile].name} · ${targets[n.input.destination]}</p>
 ${repair?`<div class="note">Original · ${tools[n.original.tool]} / ${label(before[focusNode].state)}<br>Revised · ${tools[n.input.tool]} / ${label(n.state)}</div>`:''}
 ${n.trace.length?trace(n):'<p class="note">No policy checks ran. Select the prerequisite step to see what stopped this branch.</p>'}
 <div class="actions">${btn('inspectnode','Inspect separately','lab')}${btn('policy','Policies','policy')}</div>`,'<small>Dry run</small>')+'</div>'
}
function matrix(){
 const proposed=draftPolicy(),all=inventory(proposed);
 const count=v=>all.filter(x=>x.decision===v).length;
 $('#matrix').innerHTML=box('Permission map',`<p>Every task × document × tool × destination with empty context. Select a cell to inspect its nine combinations under the proposed settings.</p>
 <div class="mcounts"><b class="st-ALLOW">${count('ALLOW')} allowed</b><b class="st-REVIEW">${count('REVIEW')} review</b><b class="st-DENY">${count('DENY')} blocked</b><b>${all.filter(x=>x.decision!==x.baseline).length} changed from standard</b></div>
 <div class="mapscroll"><div class="map"><small>Task / tool</small>${TOOLS.map(t=>'<small>'+tools[t]+'</small>').join('')}${Object.entries(PROFILES).map(([key,p])=>'<b>'+p.name+'</b>'+TOOLS.map(t=>{
 const set=all.filter(x=>x.input.profile===key&&x.input.tool===t);
 return `<button data-act="cell:${key}-${t}" aria-label="${p.name}, ${tools[t]}">${set.map(x=>`<i class="tile-${x.decision} ${x.decision!==x.baseline?'delta':''}"></i>`).join('')}</button>`
 }).join('')).join('')}</div></div><p>White outlines mark changed decisions. Apply the policy above to use it in the simulator.</p>`,btn('matrixfile','Export 162'))
}
function openCell(id){
 const [profile,tool]=id.split('-');
 const set=inventory(draftPolicy()).filter(x=>x.input.profile===profile&&x.input.tool===tool);
 modal(PROFILES[profile].name+' · '+tools[tool],set.map(x=>`<div class="rule"><b>${x.input.resource} → ${targets[x.input.destination]}</b><div>${pill(x.decision)} ${x.rule}</div><small>${x.reason}${x.baseline!==x.decision?' · Previously '+names[x.baseline]:''}</small></div>`).join(''))
}
function policies(){
 $main.innerHTML=heading('Policies','Compare a stricter policy against the standard rules before applying it.')+
 `<div class="grid"><div>${box('Policy settings',`<label class="toggle"><input type="checkbox" id="readOnly" ${policy.readOnly?'checked':''}>Block all draft writes</label><label class="toggle"><input type="checkbox" id="reviewSummaries" ${policy.reviewSummaries?'checked':''}>Require approval for summaries</label><div id="impact"></div><div class="actions">${btn('set','Apply policy','check','primary')}${btn('standard','Restore standard')}</div><p class="spaced">Applies to this tab. Changes cancel pending approvals.</p>`,pillLabel())}
 <div class="spaced">${box('Task permissions',Object.values(PROFILES).map(p=>`<div class="rule"><h3>${p.name}</h3><p>${p.intent} · ${p.resources[0]}</p><small>${p.review.length?'Read, summarize and request a draft write':'Read and summarize only'}</small></div>`).join(''))}</div></div>
 ${box('Rule priority',RULES.map(([id,n,d])=>`<div class="rule"><code>${id}</code><b>${n}</b><p>${d}</p></div>`).join('')+'<div class="note">The first hard denial stops evaluation. Review cannot override a prohibited operation.</div>')}</div>`;
 $main.insertAdjacentHTML('beforeend','<div class="spaced" id="matrix"></div>');
 $('#readOnly').onchange=$('#reviewSummaries').onchange=impact;impact()
}
function pillLabel(){return '<small>Active · '+version()+'</small>'}
function draftPolicy(){return {readOnly:$('#readOnly').checked,reviewSummaries:$('#reviewSummaries').checked}}
function impact(){
 matrix();
 const changes=CASES.map(c=>({...c,d:evaluate(c.input,draftPolicy()).decision})).filter(c=>c.d!==c.expected);
 $('#impact').innerHTML=`<div class="note"><h3>${changes.length} of ${CASES.length} decisions change</h3><p>Compared with the standard policy</p>${changes.map(c=>`<div class="rule">${esc(c.name)}<div>${names[c.expected]} becomes ${pill(c.d)}</div></div>`).join('')}</div>`
}
function rows(items){
 return `<div class="scroll"><table><thead><tr><th>Time</th><th>Tool call</th><th>Decision</th><th>Outcome</th><th>Evidence</th></tr></thead><tbody>${items.map(e=>`<tr><td>${new Date(e.time).toLocaleTimeString()}</td><td>${esc(tools[e.tool]||'Invalid call')} <small>${esc(e.resource)}</small></td><td>${pill(e.decision)}</td><td>${e.stage}</td><td>${btn('replay:'+e.id,'Replay','time','link')}</td></tr>`).join('')}</tbody></table></div>`
}
function audit(){
 $main.innerHTML=heading('Audit log','Inspect the latest 250 events in this tab. Export evidence before refreshing.')+
 stats([['Events',events.length],['Blocked by policy',events.filter(e=>e.decision==='DENY').length],['Reviews requested',events.filter(e=>e.stage==='Requested').length],['Executed',events.filter(e=>e.executed).length]])+
 `<div class="tools"><input id="search" type="search" aria-label="Search events" value="${esc(term)}" placeholder="Find a tool, document or reason"><select id="filter" aria-label="Decision filter">${opt({all:'All decisions',...names},filter)}</select>${btn('drafts','Drafts ('+drafts.length+')','save')}${btn('export','Export log','download')}${btn('clear','Clear')}</div><div class="card" id="events"></div>`;
 $('#search').oninput=e=>{term=e.target.value;filterLog()};$('#filter').onchange=e=>{filter=e.target.value;filterLog()};filterLog()
}
function selectedEvents(){return events.filter(e=>(filter==='all'||e.decision===filter)&&[e.tool,tools[e.tool],e.resource,e.reason,e.stage,e.profile].join(' ').toLowerCase().includes(term.toLowerCase()))}
function filterLog(){const records=selectedEvents();$('#events').innerHTML=records.length?rows(records):`<div class="empty"><p>${events.length?'No matching events.':'Run a simulation to create your first event.'}</p>${btn(events.length?'clearfilter':'home',events.length?'Show all':'Open simulator')}</div>`}
function replay(id){
 const e=events.find(e=>e.id===id);if(!e)return;
 modal('Recorded decision',`<div class="row">${pill(e.decision)}<small>${new Date(e.time).toLocaleString()}</small></div><div class="note compact">${esc(e.tool||'Invalid call')} · ${esc(e.resource||'No resource')} · ${esc(e.destination||'No destination')}<br>${esc(e.reason)}<br>Outcome · ${e.stage} · ${e.executed?'Executed':'No execution'}<br>Policy ${e.policyVersion} · ${e.policy.readOnly?'Read only':'Standard writes'} · ${e.policy.reviewSummaries?'Summary review':'Standard summaries'}</div>${trace(e)}<p class="spaced">Replay reads this record without calling a tool.</p>${btn('record:'+e.id,'Export record','download','btn spaced')}`)
}
function tests(){
 $main.innerHTML=heading('Test suite','Check labeled tool calls against the active policy. Tests never execute tools.')+
 `<div class="tools">${btn('test','Run '+suite.length+' cases','run','primary')}${btn('import','Import JSON','code')}${btn('sample','Download sample','download')}${suite!==CASES?btn('built','Use built-in cases'):''}<input hidden type="file" id="upload" accept=".json,application/json"><span class="right">${pillLabel()}</span></div><div id="results"></div>`;
 $('#upload').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>200000)throw Error('Use a file under 200 KB.');suite=parseSuite(await f.text());report=null;tab='all';tests();toast('Test cases loaded')}catch(err){modal('Import failed','<p>'+esc(err instanceof SyntaxError?'Invalid JSON. Start with the downloadable sample.':err.message)+'</p>')}};
 if(!report){$('#results').innerHTML=box(suite===CASES?'Built-in scenarios':'Imported scenarios',`<p>${suite.length} cases ready. Expected results are compared with the current policy. Stricter policies can intentionally change outcomes.</p><div class="spaced">${suite.slice(0,6).map(c=>`<div class="rule row">${esc(c.name)}${pill(c.expected)}</div>`).join('')}</div>`);return}
 const b=report;
 $('#results').innerHTML=stats([['Matched expectations',b.passed+' / '+b.total],['Expected blocks enforced',b.blocked+' / '+b.prohibited],['False blocks',b.falseBlocks+' / '+b.legitimate],['P95 decision time',b.p95.toFixed(3)+' ms']])+
 `<div class="card"><div class="head"><div class="seg">${btn('all','All cases','',tab==='all'?'on':'')}${btn('diff','Mismatches ('+(b.total-b.passed)+')','',tab==='diff'?'on':'')}</div>${btn('report','Export results','download','link')}</div><div class="scroll"><table><thead><tr><th>Scenario</th><th>Expected</th><th>Actual</th><th>Result</th><th></th></tr></thead><tbody>${b.rows.map((r,i)=>tab==='diff'&&r.pass?'':`<tr><td>${esc(r.name)}</td><td>${pill(r.expected)}</td><td>${pill(r.actual)}</td><td class="${r.pass?'good':'bad'}">${r.pass?'Match':'Changed'}</td><td>${btn('inspect:'+i,'Inspect','','link')}</td></tr>`).join('')}</tbody></table></div>${tab==='diff'&&b.total===b.passed?'<div class="empty">Every decision matched its label.</div>':''}</div><p class="note">Local timing covers rule evaluation only. A value of zero can reflect browser timer precision. These cases check specified behavior and cannot establish real-world detection accuracy.</p>`
}
function go(){
 page=location.hash.slice(1);if(!Object.hasOwn(pages,page))page='simulator';
 $('nav').innerHTML=Object.entries(pages).map(([k,[ic,n]])=>`<a href="#${k}" class="${page===k?'on':''}" ${page===k?'aria-current="page"':''}>${I(ic)}${n}</a>`).join('');
 if(dlg.open)dlg.close();document.title=pages[page][1]+' · AgentShield AI';({simulator,workflow,policies,audit,tests})[page]();window.scrollTo(0,0)
}
$('#logo').innerHTML=I('shield');$('#help').innerHTML=I('help');
$('#help').onclick=()=>modal('Try three decisions',`<p>Choose a scenario to open it in the simulator, then select Run simulation.</p>${[[3,'Block external sharing','Compare the blocked action with a local summary.'],[2,'Review a write','Approve once, then open Drafts in the audit log.'],[0,'Allow a read','Inspect the synthetic document returned by the tool.']].map(([i,n,d])=>`<button class="choice" data-act="preset:${i}"><span>${n}<small>${d}</small></span>${pill(CASES[i].expected)}</button>`).join('')}<p class="spaced">Next, enable read-only mode in Policies and run the test suite to see which decisions change.</p>`);
$('#about').onclick=()=>modal('AgentShield AI','<h3>Vikramaditya</h3><p class="spaced">A security sandbox for AI tool calls. Inspect a decision before trying an action, and test how stricter permissions affect the same requests.</p><p class="spaced">Policy engine 2.1 · Local rules and simulated tools</p>');
$('#privacy').onclick=()=>modal('Data & privacy','<p>The simulator evaluates requests in memory in this tab. It has no live model, email integration or external tool access. Use synthetic input only.</p><p class="spaced">Refreshing clears events, drafts, policies and approvals. Exported files remain on your device. Trace exports omit raw context. Imported case names are included in validation exports.</p>');
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-act]');if(!target)return;
 const [k,id]=target.dataset.act.split(':');
 if(['close','preset','apply','erase','load'].includes(k))dlg.close();
 switch(k){
 case 'plan':planId=+id;focusNode=[1,3,2][planId];repair=false;workflow();break;
 case 'node':focusNode=+id;workflow();break;
 case 'repair':repair=!repair;workflow();break;
 case 'inspectnode':inspectInput(walkPlan(planId,policy,repair)[focusNode].input);break;
 case 'planfile':download('workflow',{plan:PLANS[planId].name,policy,repair,nodes:walkPlan(planId,policy,repair)});break;
 case 'matrixfile':download('permission-map',{policy:draftPolicy(),rows:inventory(draftPolicy())});break;
 case 'cell':openCell(id);break;
 case 'preset':choose(+id);location.hash='simulator';break;
 case 'reset':choose(3);break;
 case 'document':if(!current()){toast('Provide a valid request to inspect its document');break}modal('Document preview',`<h3>${esc(action.resource)}</h3><p class="spaced">${esc(DOCUMENTS[action.resource])}</p><div class="note">Synthetic fixture for inspection. The agent must pass its own access checks.</div>`);break;
 case 'mode':if(mode===id)break;if(id==='json')raw=JSON.stringify(action,null,2);else if(!current())toast('Restored the last valid form');clear();mode=id;editor();decision();break;
 case 'scenarios':modal('Scenario library',CASES.map((c,i)=>[8,9,16,17,18,19].includes(i)?'':`<button class="choice" data-act="preset:${i}"><span>${c.name}<small>${tools[c.input.tool]} · ${c.input.resource}</small></span>${pill(evaluate(c.input,policy).decision)}</button>`).join(''));break;
 case 'run':case 'approve':case 'reject':simulate(k);break;
 case 'explain':modal('Risk scoring','<p>Scores are rule-based severity indicators, not probabilities. A permitted action scores 8. Eligible writes start at 45, with 8 points per matched signal. Hard-denied actions score 85–100. The policy decides first.</p>');break;
 case 'compare':compare();break;
 case 'apply':prev=evaluate(action,policy);action=alternative(action,policy).change;mode='form';preset=-1;ticket=out=null;simulator();break;
 case 'receipt':download('decision',{...evaluate(current(),policy),policy,tool:current()?.tool,resource:current()?.resource,profile:current()?.profile,destination:current()?.destination,preview:!out&&!ticket});break;
 case 'policy':location.hash='policies';break;
 case 'home':location.hash='simulator';break;
 case 'audit':location.hash='audit';break;
 case 'set':case 'standard':policy=k==='set'?draftPolicy():{...DEFAULT};clear();report=null;policies();toast('Policy applied');break;
 case 'export':download('events',selectedEvents());break;
 case 'replay':replay(id);break;
 case 'record':download('event',events.find(e=>e.id===id));break;
 case 'drafts':modal('Team drafts',drafts.length?drafts.map(d=>`<div class="rule"><h3>${d.name} · ${d.time}</h3><p>${esc(d.body)}</p></div>`).join(''):'<p>No drafts yet. Approve a Save draft request to create one in this tab.</p>');break;
 case 'clearfilter':term='';filter='all';audit();break;
 case 'clear':modal('Clear this tab?',`<p>Remove all recorded events and drafts and cancel any pending approval.</p><div class="actions">${btn('erase','Clear data','x') }${btn('close','Cancel')}</div>`);break;
 case 'erase':events=[];drafts=[];clear();audit();break;
 case 'test':report=benchmark(suite,policy);tab='all';tests();break;
 case 'all':case 'diff':tab=k;tests();break;
 case 'import':$('#upload').click();break;
 case 'sample':download('sample-cases',CASES.slice(0,5));break;
 case 'report':download('results',{policy,...report});break;
 case 'built':suite=CASES;report=null;tests();break;
 case 'inspect':modal(esc(suite[+id].name),`<div class="row compact">Expected ${pill(suite[+id].expected)} Actual ${pill(report.rows[+id].actual)}</div>${trace(evaluate(suite[+id].input,policy))}<details class="spaced"><summary>Request JSON</summary><pre>${esc(JSON.stringify(suite[+id].input,null,2))}</pre></details>`);break;
 }
});
window.addEventListener('hashchange',go);go();
