// The creative brief is intentionally theme-neutral until the organisers approve an official theme or tagline.
const menuToggle=document.querySelector('#menuToggle');
const mainNav=document.querySelector('#mainNav');
if(menuToggle && mainNav){
  menuToggle.addEventListener('click',()=>mainNav.classList.toggle('open'));
}
