const $=s=>document.querySelector(s);
let token=localStorage.getItem('mka50judge'),allEntries=[],activeEntry=null,activeEntryIndex=-1,reviewerId=null,entryPage=1,galleryFilter='all';
const ENTRIES_PER_PAGE=250;
try{if(token){const part=token.split('.')[0];const payload=JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-part.length%4)%4)));reviewerId=payload.sub||null}}catch{}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const msg=(el,t,e=false)=>{el.textContent=t;el.classList.toggle('error',e)};
function setReviewerIdentity(user){
 const el=$('#reviewerIdentity');
 if(!el||!user)return;
 const name=String(user.name||user.display_name||'Authorised reviewer').trim();
 el.innerHTML=`<span class="reviewer-identity-name">${esc(name)}</span><span class="reviewer-identity-role">Reviewer</span>`;
 el.title=`${name} · Reviewer`;
}
async function api(p,o={}){o.headers={...(o.headers||{}),...(token?{authorization:'Bearer '+token}:{})};const r=await fetch(p,o),d=r.headers.get('content-type')?.includes('application/json')?await r.json():await r.text();if(!r.ok){const error=new Error(d?.error||'Request failed');error.status=r.status;throw error}return d}
function logout(){token=null;localStorage.removeItem('mka50judge');$('#reviewerIdentity').textContent='Reviewer access';$('#reviewerIdentity').removeAttribute('title');$('#judgeLogin').classList.remove('hidden');$('#judgeArea').classList.add('hidden');$('#reviewerNav').classList.add('hidden');$('#reviewDialog').close()}
$('#judgeLogout').onclick=logout;
$('#toggleJudgePassword').onclick=()=>{const f=$('#judgePassword'),show=f.type==='password';f.type=show?'text':'password';$('#toggleJudgePassword').textContent=show?'Hide':'Show'};
const savedEmail=sessionStorage.getItem('mka50reviewerEmail');if(savedEmail)$('#judgeEmail').value=savedEmail;
$('#judgeEmail').oninput=()=>sessionStorage.setItem('mka50reviewerEmail',$('#judgeEmail').value.trim());
$('#judgePasswordForm').onsubmit=async e=>{e.preventDefault();const b=$('#judgePasswordForm button[type=submit]'),email=$('#judgeEmail').value.trim().toLowerCase(),password=$('#judgePassword').value;b.disabled=true;b.textContent='Signing in…';msg($('#judgeLoginMsg'),'Checking reviewer access…');try{const d=await api('/api/judge/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password})});if(!['judge','super_admin'].includes(d.user.role))throw Error('This account does not have reviewer permissions.');token=d.token;reviewerId=d.user?.sub||d.user?.id||null;localStorage.setItem('mka50judge',token);sessionStorage.setItem('mka50reviewerEmail',email);setReviewerIdentity(d.user);await load();$('#judgePassword').value=''}catch(x){msg($('#judgeLoginMsg'),x.message||'Unable to sign in.',true)}finally{b.disabled=false;b.textContent='Sign in'}};
const criteria=['originality','relevance','symbolism','visualQuality','versatility'];
const starLabels=['','Poor','Fair','Good','Very good','Excellent'];
const ratingFromReview=r=>Math.max(0,Math.min(5,Math.round(Number(r?.total_score||0)/20)));
const renderCardRating=x=>{const reviews=x?.reviews||[];const score=Number.isFinite(Number(x?.average_score))&&x.average_score!==null?Number(x.average_score)/20:(reviews.length?reviews.reduce((sum,r)=>sum+(Number(r.total_score)||0)/20,0)/reviews.length:(x?.my_review?Number(x.my_review.total_score||0)/20:0));return score>0?`★ ${score.toFixed(1)}/5`:'Not yet rated'};
const hasMyReview=x=>!!(x?.my_review||(reviewerId&&x?.reviews?.some(r=>r.judge_id===reviewerId)));
const hasAnyReview=x=>Array.isArray(x?.reviews)&&x.reviews.length>0;
const ownReview=x=>x?.my_review||(reviewerId?x?.reviews?.find(r=>r.judge_id===reviewerId):null)||null;
const sharedAverage=x=>{const reviews=x?.reviews||[];return reviews.length?reviews.reduce((sum,r)=>sum+Number(r.total_score||0),0)/reviews.length:Number(x?.average_score||0)};
const renderSharedSummary=x=>{const reviews=x?.reviews||[];return reviews.length?`Shared average ${(sharedAverage(x)/20).toFixed(1)}/5 · ${reviews.length} reviewer${reviews.length===1?'':'s'}`:'Not yet reviewed'};
const renderMyRating=x=>renderSharedSummary(x);
const renderMyStarStrip=x=>{const reviews=x?.reviews||[],score=reviews.length?Math.max(0,Math.min(5,Math.round(sharedAverage(x)/20))):0,label=reviews.length?`Shared rating ${score} out of 5`:'Not yet reviewed';return `<span class="reviewer-card-star-group" style="display:flex;width:100%;align-items:center;justify-content:space-between;gap:12px"><span class="reviewer-card-star-strip" role="img" aria-label="${esc(label)}">${Array.from({length:5},(_,i)=>`<span class="reviewer-card-star${i<score?' is-lit':''}" aria-hidden="true">★</span>`).join('')}</span>${reviews.length?`<strong class="reviewer-card-rating-value" style="margin-left:auto;font-size:17px;font-weight:800;line-height:1;color:#123f70;white-space:nowrap">${score}/5</strong>`:''}</span>`};
function renderStarPicker(value=0){$('#scoreFields').innerHTML=Array.from({length:5},(_,i)=>{const n=i+1;return `<button class="reviewer-star-choice${n<=value?' is-selected':''}" type="button" role="radio" aria-checked="${n===value}" aria-label="${n} out of 5 stars — ${starLabels[n]}" data-rating="${n}">★</button>`}).join('');$('#overallRating').value=value||'';$('#selectedRatingValue').textContent=value?`${value}/5`: '—';$('#selectedRatingLabel').textContent=value?starLabels[value]:'Not yet rated';$('#scoreFields').querySelectorAll('[data-rating]').forEach(b=>b.onclick=()=>renderStarPicker(Number(b.dataset.rating)))}
const date=v=>v?new Date(v.includes?.('T')?v:v.replace(' ','T')+'Z').toLocaleDateString():'—';
const imageUrls=new WeakMap();
async function loadImage(img,id){try{const r=await fetch('/api/judge/file/'+encodeURIComponent(id),{headers:{authorization:'Bearer '+token}});if(!r.ok)throw Error();const u=URL.createObjectURL(await r.blob()),old=imageUrls.get(img);if(old)URL.revokeObjectURL(old);imageUrls.set(img,u);img.src=u}catch{img.alt='Artwork preview unavailable';img.classList.add('reviewer-image-error')}}
function renderGallery(){
 const q=$('#entrySearch').value.trim().toLowerCase(),sort=$('#gallerySort').value;
 let items=allEntries.filter(x=>[x.title,x.reference_code,x.full_name].some(v=>String(v||'').toLowerCase().includes(q)));
 if(galleryFilter==='no-feedback')items=items.filter(x=>!String(x.my_feedback?.message||'').trim()||x.my_feedback?.visibility!=='published');
 if(galleryFilter==='top')items=items.filter(x=>Number(x.average_score)>=80);
 if(galleryFilter==='rejected')items=items.filter(x=>!!Number(x.is_rejected)||['rejected','not_selected'].includes(String(x.official_decision||x.decision||'').toLowerCase()));
 
 const score=x=>Number(x.average_score??(x.reviews?.length?x.reviews.reduce((a,r)=>a+(Number(r.total_score)||0),0)/x.reviews.length:0))||0;
 if(galleryFilter==='top'||sort==='highest')items.sort((a,b)=>score(b)-score(a));
 else if(sort==='lowest')items.sort((a,b)=>score(a)-score(b));
 else if(sort==='newest')items.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
 else if(sort==='oldest')items.sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
 const pageCount=Math.max(1,Math.ceil(items.length/ENTRIES_PER_PAGE));entryPage=Math.min(entryPage,pageCount);
 const start=(entryPage-1)*ENTRIES_PER_PAGE,visible=items.slice(start,start+ENTRIES_PER_PAGE);
 $('#galleryCount').textContent=`Showing ${visible.length} of ${items.length} entries`;
 $('#judgeEntries').innerHTML=visible.map(x=>`<article class="gallery-card reviewer-entry-card"><button class="gallery-art-open" type="button" data-review="${esc(x.id)}" aria-label="Open ${esc(x.reference_code)}"><div class="gallery-image"><img loading="lazy" src="/api/judge/file/${encodeURIComponent(x.id)}" alt="Artwork ${esc(x.reference_code)}"><span class="gallery-ref">${esc(x.reference_code)}</span></div></button><div class="gallery-card-body"><h3>${esc(x.title||'Untitled entry')}</h3><p class="reviewer-card-reference">${esc(x.reference_code)}<br><strong class="reviewer-card-contestant">${esc(x.full_name||'Contestant name unavailable')}</strong></p>${Number(x.is_rejected)?`<p class="reviewer-rejected-badge">Rejected by reviewer${Number(x.rejection_count)>1?'s':''}</p>`:''}<div class="reviewer-card-meta">${renderMyStarStrip(x)}</div><button class="button button-primary reviewer-open-button" type="button" data-review="${esc(x.id)}">${hasMyReview(x)?'View / update your review':(hasAnyReview(x)?'Add your review':'Review entry')}</button></div></article>`).join('')||'<p class="gallery-empty">No entries match your search or filter.</p>';
 $('#reviewerPagination').classList.toggle('hidden',items.length<=ENTRIES_PER_PAGE);
 $('#reviewerPageLabel').textContent=`Page ${entryPage} of ${pageCount} · ${items.length} entries`;
 $('#reviewerPrevPage').disabled=entryPage<=1;$('#reviewerNextPage').disabled=entryPage>=pageCount;
 document.querySelectorAll('[data-review]').forEach(b=>b.onclick=()=>openReview(b.dataset.review));
 document.querySelectorAll('.reviewer-entry-card .gallery-image img').forEach(img=>loadImage(img,img.closest('.reviewer-entry-card').querySelector('[data-review]').dataset.review));
}
function renderShared(x){
 const reviews=x.reviews||[];
 const avg=reviews.length?(sharedAverage(x)/20).toFixed(1):'—';
 $('#reviewCount').textContent=reviews.length?`${reviews.length} reviewer${reviews.length===1?'':'s'} · Average ${avg}/5`:'No assessments yet';
 $('#sharedReviews').innerHTML=reviews.length?`<div class="reviewer-shared-list">${reviews.map(r=>{
  const stars=ratingFromReview(r),reason=r.review_reason||r.overwrite_reason||'';
  return `<article class="reviewer-shared-item"><div class="reviewer-shared-top"><strong>${esc(r.reviewer_name||'Reviewer')}${r.judge_id===x.my_review?.judge_id?' · You':''}</strong><span class="reviewer-shared-stars" aria-label="${stars} out of 5 stars">${'★'.repeat(stars)}${'☆'.repeat(5-stars)} <small>${stars}/5</small></span></div>${r.comments?`<p class="reviewer-shared-note">${esc(r.comments)}</p>`:''}${reason?`<p class="reviewer-shared-reason"><b>${r.overwrite_reason?'Reason for rating change':'Reason for this assessment'}:</b> ${esc(reason)}</p>`:''}</article>`
 }).join('')}</div>`:'<p class="reviewer-no-shared">No ratings have been submitted for this entry yet.</p>';
 if(x.revisions?.length)$('#sharedReviews').innerHTML+=`<details class="reviewer-history"><summary>View rating change history (${x.revisions.length})</summary>${x.revisions.map(r=>`<p><b>${esc(r.reviewer_name||'Reviewer')}</b> · Previous rating ${Math.round(Number(r.previous_total_score)/20)}/5<br>${esc(r.reason)}</p>`).join('')}</details>`;
}
function openReview(id){
 activeEntryIndex=allEntries.findIndex(x=>String(x.id)===String(id));
 activeEntry=activeEntryIndex>=0?allEntries[activeEntryIndex]:null;if(!activeEntry)return;
 const x=activeEntry,own=ownReview(x),any=hasAnyReview(x);
 $('#dialogReference').textContent=x.reference_code;
 $('#detailReference').textContent=x.reference_code;
 $('#detailContestant').textContent=x.full_name||'Contestant name unavailable';
 $('#detailStatus').textContent=x.status||'Submitted';
 $('#dialogStatus').textContent=renderSharedSummary(x);
 $('#rejectEntryBtn').textContent=Number(x.my_rejection)?'Withdraw my rejection':'Reject this work';
 $('#rejectEntryState').textContent=Number(x.is_rejected)?`Rejected by ${Number(x.rejection_count)||1} reviewer(s)`:'Not rejected';
 $('#rejectEntryBtn').classList.toggle('is-rejected',!!Number(x.my_rejection));
 $('#dialogTitle').textContent=x.title||'Untitled entry';
 $('#dialogRationale').textContent=x.rationale||'No description was provided with this entry.';
 $('#dialogImage').removeAttribute('src');$('#dialogImage').alt=`Artwork ${x.reference_code}`;loadImage($('#dialogImage'),x.id);
 renderShared(x);
 const f=$('#reviewForm');f.elements.submissionId.value=x.id;f.elements.overwriteReason.value='';
 $('#scoreHeading').textContent=own?'Update your rating':(any?'Add your independent rating':'Rate this entry');
 $('#overwriteWrap').classList.toggle('hidden',!any);
 const reasonLabel=$('#reviewReasonLabel'),reasonHelp=$('#reviewReasonHelp'),reasonInput=f.elements.overwriteReason;
 if(reasonLabel)reasonLabel.textContent=own?'Reason for updating your previous rating':'Why are you adding an independent assessment?';
 if(reasonHelp)reasonHelp.textContent=own?'Required when changing your previous rating. Previous scores are retained in the review history.':'Required because this entry already has an assessment from another reviewer. Visible to authorised reviewers only.';
 if(reasonInput)reasonInput.placeholder=own?'Explain why you are changing your previous rating…':'Explain why you are adding another independent assessment…';
 $('#contestantFeedbackForm').elements.message.value=x.my_feedback?.message||'';
 $('#contestantFeedbackState').textContent=x.my_feedback?.visibility==='published'?'Previously published · You can update it':'Not yet shared';
 msg($('#reviewSaveMsg'),'');msg($('#contestantFeedbackMsg'),'');
 renderStarPicker(own?ratingFromReview(own):0);
 const dialog=$('#reviewDialog');
 if(!dialog.open)dialog.showModal();
 updateEntryNavigation();
}
function updateEntryNavigation(){if(activeEntryIndex<0||String(allEntries[activeEntryIndex]?.id)!==String(activeEntry?.id))activeEntryIndex=allEntries.findIndex(x=>String(x.id)===String(activeEntry?.id));const i=activeEntryIndex,prev=$('#previousEntry'),next=$('#nextEntry');$('#entryPosition').textContent=i>=0?`Entry ${i+1} of ${allEntries.length}`:'';prev.disabled=i<=0;next.disabled=i<0||i>=allEntries.length-1}
function moveEntry(delta){updateEntryNavigation();const targetIndex=activeEntryIndex+delta;if(activeEntryIndex<0||targetIndex<0||targetIndex>=allEntries.length)return;const target=allEntries[targetIndex];if(!target)return;openReview(target.id);updateEntryNavigation()}
$('#previousEntry').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();moveEntry(-1)});$('#nextEntry').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();moveEntry(1)});
document.addEventListener('keydown',e=>{if(!$('#reviewDialog').open)return;if(e.key==='ArrowLeft')moveEntry(-1);if(e.key==='ArrowRight')moveEntry(1)});
$('#dialogClose').onclick=()=>$('#reviewDialog').close();$('#reviewDialog').addEventListener('click',e=>{if(e.target===$('#reviewDialog'))$('#reviewDialog').close()});
$('#rejectEntryBtn').onclick=async()=>{if(!activeEntry)return;const rejected=!Number(activeEntry.my_rejection);if(rejected&&!confirm('Reject this entry? Other reviewers will see that it has been rejected. You can withdraw your rejection later.'))return;const b=$('#rejectEntryBtn');b.disabled=true;const old=b.textContent;b.textContent=rejected?'Rejecting…':'Updating…';try{const r=await api('/api/judge/rejection',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({submissionId:activeEntry.id,rejected})});activeEntry.my_rejection=rejected?1:0;activeEntry.is_rejected=r.isRejected?1:0;activeEntry.rejection_count=Number(r.rejectionCount||0);allEntries=allEntries.map(x=>x.id===activeEntry.id?activeEntry:x);$('#rejectEntryBtn').textContent=rejected?'Withdraw my rejection':'Reject this work';$('#rejectEntryBtn').classList.toggle('is-rejected',rejected);$('#rejectEntryState').textContent=activeEntry.is_rejected?`Rejected by ${activeEntry.rejection_count} reviewer(s)`:'Not rejected';renderGallery()}catch(err){alert(err.message);b.textContent=old}finally{b.disabled=false}};
$('#reviewForm').onsubmit=async e=>{
 e.preventDefault();
 const f=e.currentTarget,b=f.querySelector('button[type=submit]'),rating=Number($('#overallRating').value),reason=f.elements.overwriteReason.value.trim(),submissionId=f.elements.submissionId.value;
 if(!submissionId||!activeEntry||String(activeEntry.id)!==String(submissionId)){msg($('#reviewSaveMsg'),'The selected entry could not be identified. Close this window and open the entry again.',true);return}
 if(!Number.isInteger(rating)||rating<1||rating>5){msg($('#reviewSaveMsg'),'Please select an overall rating from 1 to 5 stars.',true);return}
 if(hasAnyReview(activeEntry)&&!reason){msg($('#reviewSaveMsg'),'Please explain why you are adding or updating an assessment for an already-reviewed entry.',true);return}
 const data={submissionId,comments:'',reviewReason:reason,overwriteReason:reason};
 criteria.forEach(k=>data[k]=rating*20);
 b.disabled=true;b.textContent='Saving…';msg($('#reviewSaveMsg'),'Saving your assessment…');
 try{
  const saved=await api('/api/judge/evaluate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
  const judgeId=saved.judgeId||reviewerId;
  if(!judgeId)throw new Error('The rating was accepted but the reviewer identity could not be confirmed. Please refresh and sign in again.');
  const existing=(activeEntry.reviews||[]).filter(r=>String(r.judge_id)!==String(judgeId));
  const identityName=$('#reviewerIdentity')?.querySelector('.reviewer-identity-name')?.textContent||'Reviewer';
  const review={submission_id:submissionId,judge_id:judgeId,reviewer_name:identityName,originality:rating*20,relevance:rating*20,symbolism:rating*20,visual_quality:rating*20,versatility:rating*20,comments:'',total_score:Number(saved.total??rating*20),review_reason:reason||null,overwrite_reason:reason||null,submitted_at:new Date().toISOString()};
  activeEntry.reviews=[...existing,review];activeEntry.my_review=review;
  activeEntry.average_score=activeEntry.reviews.reduce((sum,r)=>sum+Number(r.total_score||0),0)/activeEntry.reviews.length;
  allEntries=allEntries.map(x=>String(x.id)===String(submissionId)?activeEntry:x);reviewerId=judgeId;
  renderGallery();renderShared(activeEntry);$('#dialogStatus').textContent=renderSharedSummary(activeEntry);
  $('#scoreHeading').textContent='Update your rating';$('#overwriteWrap').classList.remove('hidden');
  $('#reviewReasonLabel').textContent='Reason for updating your previous rating';
  $('#reviewReasonHelp').textContent='Required when changing your previous rating. Previous scores are retained in the review history.';
  f.elements.overwriteReason.value='';renderStarPicker(rating);
  msg($('#reviewSaveMsg'),'Your assessment has been saved and shared with the reviewer team.');updateEntryNavigation();
  try{
   const fresh=await api('/api/judge/entries'),refreshed=fresh.entries||[],latest=refreshed.find(x=>String(x.id)===String(submissionId));
   if(latest){allEntries=refreshed;activeEntry=latest;activeEntryIndex=allEntries.findIndex(x=>String(x.id)===String(submissionId));renderGallery();renderShared(activeEntry);$('#dialogStatus').textContent=renderSharedSummary(activeEntry);renderStarPicker(rating);updateEntryNavigation()}
  }catch(refreshError){console.warn('Assessment saved; shared list refresh deferred:',refreshError)}
 }catch(err){console.error('Reviewer rating save failed:',err);msg($('#reviewSaveMsg'),err.message||'The rating could not be saved. Please try again.',true)}
 finally{b.disabled=false;b.textContent=hasMyReview(activeEntry)?'Update rating':'Save rating'}
};
$('#contestantFeedbackForm').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button[type=submit]'),message=f.elements.message.value.trim();if(!message){msg($('#contestantFeedbackMsg'),'No comment entered. Your rating can be saved without contestant feedback.');return}b.disabled=true;b.textContent='Publishing…';try{const r=await api('/api/judge/feedback',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({submissionId:activeEntry.id,message,publish:true})});msg($('#contestantFeedbackMsg'),r.emailSent?'Feedback published and email notification sent.':'Feedback published.');$('#contestantFeedbackState').textContent='Published to contestant'}catch(err){msg($('#contestantFeedbackMsg'),err.message,true)}finally{b.disabled=false;b.textContent='Publish feedback'}};
async function load(){const d=await api('/api/judge/entries');allEntries=d.entries||[];entryPage=1;$('#judgeLogin').classList.add('hidden');$('#judgeArea').classList.remove('hidden');$('#reviewerNav').classList.remove('hidden');renderGallery()}
function showSessionLoadError(error){$('#judgeLogin').classList.add('hidden');$('#judgeArea').classList.remove('hidden');$('#reviewerNav').classList.remove('hidden');$('#galleryCount').textContent='Your session is still active';$('#judgeEntries').innerHTML=`<div class="gallery-empty reviewer-load-error"><p>We could not load the entries just now.</p><p>Your sign-in has been kept. Please try again.</p><button class="button button-primary" id="retryReviewerLoad" type="button">Try again</button></div>`;$('#retryReviewerLoad').onclick=async()=>{const b=$('#retryReviewerLoad');b.disabled=true;b.textContent='Loading…';try{await load()}catch(e){showSessionLoadError(e)}}}
async function restoreReviewerSession(){
 if(!token)return;
 $('#judgeLogin').classList.add('hidden');
 $('#judgeArea').classList.remove('hidden');
 $('#reviewerNav').classList.remove('hidden');
 $('#galleryCount').textContent='Restoring your session…';
 try{
  const renewed=await api('/api/judge/session',{method:'POST'});
  if(!renewed?.token)throw new Error('Your reviewer session could not be renewed.');
  token=renewed.token;
  reviewerId=renewed.user?.sub||reviewerId;
  setReviewerIdentity(renewed.user);
  localStorage.setItem('mka50judge',token);
  await load();
 }catch(error){
  if(error.status===401||error.status===403){
   logout();
   msg($('#judgeLoginMsg'),'Please sign in again to continue.',true);
  }else{
   showSessionLoadError(error);
  }
 }
}
$('#entrySearch').oninput=()=>{entryPage=1;renderGallery()};$('#gallerySort').onchange=()=>{entryPage=1;renderGallery()};document.querySelectorAll('[data-gallery-filter]').forEach(b=>b.onclick=()=>{galleryFilter=b.dataset.galleryFilter;entryPage=1;document.querySelectorAll('[data-gallery-filter]').forEach(x=>{const active=x===b;x.classList.toggle('is-active',active);x.setAttribute('aria-pressed',String(active))});renderGallery()});
$('#reviewerPrevPage').onclick=()=>{if(entryPage>1){entryPage--;renderGallery();window.scrollTo({top:0,behavior:'smooth'})}};
$('#reviewerNextPage').onclick=()=>{entryPage++;renderGallery();window.scrollTo({top:0,behavior:'smooth'})};const refreshEntriesButton=$('#refreshEntries');if(refreshEntriesButton)refreshEntriesButton.onclick=async()=>{const b=refreshEntriesButton;b.disabled=true;b.textContent='Refreshing…';try{await load()}catch(e){alert(e.message)}finally{b.disabled=false;b.textContent='Refresh'}};restoreReviewerSession();