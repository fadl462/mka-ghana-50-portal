const $=s=>document.querySelector(s);
let token=localStorage.getItem('mka50judge'),allEntries=[],activeEntry=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const msg=(el,t,e=false)=>{el.textContent=t;el.classList.toggle('error',e)};
async function api(p,o={}){o.headers={...(o.headers||{}),...(token?{authorization:'Bearer '+token}:{})};const r=await fetch(p,o),d=r.headers.get('content-type')?.includes('application/json')?await r.json():await r.text();if(!r.ok)throw Error(d.error||'Request failed');return d}
function logout(){token=null;localStorage.removeItem('mka50judge');$('#judgeLogin').classList.remove('hidden');$('#judgeArea').classList.add('hidden');$('#reviewerNav').classList.add('hidden');$('#reviewDialog').close()}
$('#judgeLogout').onclick=logout;
$('#toggleJudgePassword').onclick=()=>{const f=$('#judgePassword'),show=f.type==='password';f.type=show?'text':'password';$('#toggleJudgePassword').textContent=show?'Hide':'Show'};
const savedEmail=sessionStorage.getItem('mka50reviewerEmail');if(savedEmail)$('#judgeEmail').value=savedEmail;
$('#judgeEmail').oninput=()=>sessionStorage.setItem('mka50reviewerEmail',$('#judgeEmail').value.trim());
$('#judgePasswordForm').onsubmit=async e=>{e.preventDefault();const b=$('#judgePasswordForm button[type=submit]'),email=$('#judgeEmail').value.trim().toLowerCase(),password=$('#judgePassword').value;b.disabled=true;b.textContent='Signing in…';msg($('#judgeLoginMsg'),'Checking reviewer access…');try{const d=await api('/api/judge/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password})});if(!['judge','super_admin'].includes(d.user.role))throw Error('This account does not have reviewer permissions.');token=d.token;localStorage.setItem('mka50judge',token);sessionStorage.setItem('mka50reviewerEmail',email);await load();$('#judgePassword').value=''}catch(x){msg($('#judgeLoginMsg'),x.message||'Unable to sign in.',true)}finally{b.disabled=false;b.textContent='Sign in'}};
const criteria=[['originality','Originality',25],['relevance','Relevance',25],['symbolism','Symbolism',20],['visual_quality','Visual quality',15],['versatility','Versatility',15]];

const reviewerImageUrls=new WeakMap();
async function loadReviewerImage(img,id){
 try{
  const response=await fetch('/api/judge/file/'+encodeURIComponent(id),{headers:{authorization:'Bearer '+token}});
  if(!response.ok)throw Error('Artwork preview unavailable');
  const blob=await response.blob(),url=URL.createObjectURL(blob),old=reviewerImageUrls.get(img);
  if(old)URL.revokeObjectURL(old);
  reviewerImageUrls.set(img,url);img.src=url;
 }catch(e){img.alt='Artwork preview could not be loaded';img.classList.add('reviewer-image-error')}
}

const date=v=>v?new Date(v.includes?.('T')?v:v.replace(' ','T')+'Z').toLocaleDateString():'';
function renderGallery(){
 const q=$('#entrySearch').value.trim().toLowerCase(),filter=$('#entryFilter').value;
 const items=allEntries.filter(x=>(filter==='all'||(filter==='completed'?!!x.my_review:!x.my_review))&&[x.title,x.reference_code,x.full_name].some(v=>String(v||'').toLowerCase().includes(q)));
 $('#galleryCount').textContent=`${allEntries.length} submitted ${allEntries.length===1?'entry':'entries'} · ${allEntries.filter(x=>x.my_review).length} reviewed by you`;
 $('#judgeEntries').innerHTML=items.map(x=>`<article class="gallery-card reviewer-entry-card">
 <button class="gallery-art-open" type="button" data-review="${esc(x.id)}" aria-label="Review ${esc(x.reference_code)}"><div class="gallery-image"><img loading="lazy" src="/api/judge/file/${encodeURIComponent(x.id)}" alt="Anonymous artwork ${esc(x.reference_code)}"><span class="gallery-ref">${esc(x.reference_code)}</span></div></button>
 <div class="gallery-card-body"><h3 class="gallery-contestant">${esc(x.title||'Untitled entry')}</h3><p class="reviewer-card-reference">${esc(x.reference_code)} · Submitted ${esc(date(x.created_at))}</p><div class="reviewer-card-meta"><span class="${x.my_review?'reviewer-done':'reviewer-pending'}">${x.my_review?'✓ Reviewed by you':'Awaiting your review'}</span><span>${x.reviews.length} ${x.reviews.length===1?'rating':'ratings'}</span></div><button class="button button-primary reviewer-open-button" type="button" data-review="${esc(x.id)}">${x.my_review?'View / update review':'Review entry'}</button></div></article>`).join('')||'<p class="gallery-empty">No entries match your search or filter.</p>';
 document.querySelectorAll('[data-review]').forEach(b=>b.onclick=()=>openReview(b.dataset.review));
 document.querySelectorAll('.reviewer-entry-card .gallery-image img').forEach(img=>{const id=img.closest('.reviewer-entry-card').querySelector('[data-review]').dataset.review;loadReviewerImage(img,id)});
}
function renderShared(x){
 $('#reviewCount').textContent=`${x.reviews.length} ${x.reviews.length===1?'rating':'ratings'}`;
 $('#sharedReviews').innerHTML=x.reviews.length?`<div class="reviewer-shared-list">${x.reviews.map(r=>`<article class="reviewer-shared-item"><div class="reviewer-shared-top"><strong>${esc(r.reviewer_name||'Reviewer')}${r.judge_id===x.my_review?.judge_id?' · You':''}</strong><b>${Number(r.total_score).toFixed(1)}<small>/100</small></b></div><div class="reviewer-shared-scores">${criteria.map(([k,l])=>`<span>${l}: <b>${Number(r[k]||0)}</b></span>`).join('')}</div>${r.comments?`<p class="reviewer-shared-note">${esc(r.comments)}</p>`:''}${r.overwrite_reason?`<p class="reviewer-shared-reason"><b>Change reason:</b> ${esc(r.overwrite_reason)}</p>`:''}</article>`).join('')}</div>`:'<p class="reviewer-no-shared">No reviewer ratings yet. Your assessment will appear here after you save it.</p>';
 if(x.revisions?.length)$('#sharedReviews').innerHTML+=`<details class="reviewer-history"><summary>View rating change history (${x.revisions.length})</summary>${x.revisions.map(r=>`<p><b>${esc(r.reviewer_name)}</b> · Previous score ${Number(r.previous_total_score).toFixed(1)}<br>${esc(r.reason)}</p>`).join('')}</details>`;
}
function openReview(id){
 activeEntry=allEntries.find(x=>x.id===id);if(!activeEntry)return;
 const x=activeEntry,own=x.my_review;
 $('#dialogReference').textContent=x.reference_code;$('#dialogTitle').textContent=x.title||'Untitled entry';$('#dialogRationale').textContent=x.rationale||'No concept description was provided.';$('#dialogImage').removeAttribute('src');$('#dialogImage').alt=`Anonymous artwork ${x.reference_code}`;loadReviewerImage($('#dialogImage'),x.id);
 $('#dialogStatus').textContent=own?'You have reviewed this entry':'Awaiting your review';
 renderShared(x);
 const f=$('#reviewForm');f.elements.submissionId.value=x.id;f.elements.comments.value=own?.comments||'';f.elements.overwriteReason.value='';
 $('#scoreHeading').textContent=own?'Update your rating':'Rate this entry';
 $('#scoreFields').innerHTML=criteria.map(([k,l,w])=>`<label>${l}<small>${w}%</small><input name="${k}" type="number" min="0" max="100" step="1" value="${own?Number(own[k]):''}" placeholder="0–100" required></label>`).join('');
 $('#overwriteWrap').classList.toggle('hidden',!own);
 $('#contestantFeedbackForm').elements.message.value=x.my_feedback?.message||'';
 $('#contestantFeedbackState').textContent=x.my_feedback?.visibility==='published'?'Previously published · You can update it':'Not yet shared';
 msg($('#reviewSaveMsg'),'');msg($('#contestantFeedbackMsg'),'');
 $('#reviewDialog').showModal();
}
$('#dialogClose').onclick=()=>$('#reviewDialog').close();
$('#reviewDialog').addEventListener('click',e=>{if(e.target===$('#reviewDialog'))$('#reviewDialog').close()});
$('#reviewForm').onsubmit=async e=>{
 e.preventDefault();const f=e.currentTarget,b=$('#reviewForm button[type=submit]'),data=Object.fromEntries(new FormData(f));data.submissionId=f.elements.submissionId.value;
 if(criteria.some(([k])=>data[k]===''||!Number.isInteger(Number(data[k]))||Number(data[k])<0||Number(data[k])>100)){msg($('#reviewSaveMsg'),'Enter a whole-number score from 0 to 100 for all five criteria.',true);return}
 if(activeEntry?.my_review&&!data.overwriteReason.trim()){msg($('#reviewSaveMsg'),'A reason is required when changing your previous rating.',true);return}
 b.disabled=true;b.textContent='Saving…';try{await api('/api/judge/evaluate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});msg($('#reviewSaveMsg'),'Rating saved.');await load();activeEntry=allEntries.find(x=>x.id===data.submissionId);if(activeEntry)renderShared(activeEntry);$('#dialogStatus').textContent='You have reviewed this entry';$('#scoreHeading').textContent='Update your rating';$('#overwriteWrap').classList.remove('hidden');$('#reviewForm button[type=submit]').textContent='Update rating';}catch(err){msg($('#reviewSaveMsg'),err.message,true)}finally{b.disabled=false;b.textContent=activeEntry?.my_review?'Update rating':'Save rating'}
};
$('#contestantFeedbackForm').onsubmit=async e=>{
 e.preventDefault();const f=e.currentTarget,b=f.querySelector('button[type=submit]'),message=f.elements.message.value.trim();if(!message){msg($('#contestantFeedbackMsg'),'Write a comment for the contestant first.',true);return}
 b.disabled=true;b.textContent='Publishing…';try{const r=await api('/api/judge/feedback',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({submissionId:activeEntry.id,message,publish:true})});msg($('#contestantFeedbackMsg'),r.emailSent?'Feedback published and email notification sent.':'Feedback published.');$('#contestantFeedbackState').textContent='Published to contestant';}catch(err){msg($('#contestantFeedbackMsg'),err.message,true)}finally{b.disabled=false;b.textContent='Publish feedback'}
};
async function load(){const d=await api('/api/judge/entries');allEntries=d.entries||[];$('#judgeLogin').classList.add('hidden');$('#judgeArea').classList.remove('hidden');$('#reviewerNav').classList.remove('hidden');$('#reviewerIdentity').textContent='Reviewer access';renderGallery()}
$('#entrySearch').oninput=renderGallery;$('#entryFilter').onchange=renderGallery;
$('#refreshEntries').onclick=async()=>{const b=$('#refreshEntries');b.disabled=true;b.textContent='Refreshing…';try{await load()}catch(e){alert(e.message)}finally{b.disabled=false;b.textContent='Refresh'}};
if(token)load().catch(()=>logout());
