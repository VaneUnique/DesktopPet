import './target.css'

export function mountTarget(): void {
  document.body.classList.add('target-view')
  const root = document.getElementById('app')
  if (!root) return
  root.innerHTML = `
  <div class="snack-marker" aria-hidden="true">
    <span class="snack-ping"></span>
    <span class="snack-reticle"></span>
    <svg class="snack-cookie" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" focusable="false">
      <circle cx="24" cy="24" r="20" fill="#e6b45f" stroke="#120c1c" stroke-width="4"/>
      <circle cx="16" cy="16.5" r="3.4" fill="#5b2f28"/>
      <circle cx="31" cy="18.5" r="3" fill="#5b2f28"/>
      <circle cx="25" cy="30" r="3.7" fill="#5b2f28"/>
      <circle cx="14" cy="29" r="2.6" fill="#5b2f28"/>
      <circle cx="34" cy="31" r="2.4" fill="#5b2f28"/>
      <path d="M12 21 Q14 12 22 9.5" fill="none" stroke="#f5ecd8" stroke-width="3" stroke-linecap="round" opacity=".55"/>
    </svg>
    <svg class="snack-chevron" viewBox="0 0 16 10" xmlns="http://www.w3.org/2000/svg" focusable="false">
      <path d="M2 1.5 L8 7.5 L14 1.5" fill="none" stroke="#d8ff4f" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  </div>`
}
