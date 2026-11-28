async function loadBrief(){
  try{
    const response=await fetch('/api/public/settings');
    if(!response.ok)return;
    const settings=await response.json();
    const theme=document.querySelector('#theme');
    const brief=document.querySelector('#briefText');
    if(theme && typeof settings.theme==='string' && settings.theme.trim()) theme.textContent=settings.theme;
    if(brief && typeof settings.brief==='string' && settings.brief.trim()) brief.textContent=settings.brief;
  }catch(error){
    // Keep the approved/pending fallback copy visible if settings cannot load.
  }
}
loadBrief();
const menuToggle=document.querySelector('#menuToggle');
const mainNav=document.querySelector('#mainNav');
if(menuToggle && mainNav){
  menuToggle.addEventListener('click',()=>mainNav.classList.toggle('open'));
}
