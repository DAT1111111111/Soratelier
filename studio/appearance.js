/* Read before the first style sheet. Theme settings live on this device,
   independently of the painting, history, palette, and export renderer. */
const Appearance = (() => {
  const root = document.documentElement;
  const key = 'Soratelier.appearance';
  const themes = {system:'System', light:'Light', dark:'Dark'};
  const accents = {iris:'Iris', ocean:'Ocean', jade:'Jade', orchid:'Orchid', rose:'Rose', amber:'Amber'};
  const backgrounds = {dots:'Dot grid', plain:'Plain', gray:'Gray'};
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const mobile = root.hasAttribute('data-mobile');
  const valid = (list, value) => typeof value === 'string' && Object.prototype.hasOwnProperty.call(list,value);
  let prefs, mounted = false, temporary = false;
  function parse(raw) {
    let value;
    try { value = JSON.parse(raw); } catch {}
    return {
      mode: valid(themes,value?.mode) ? value.mode : 'system',
      accent: valid(accents,value?.accent) ? value.accent : 'iris',
      space: valid(backgrounds,value?.space) ? value.space : 'dots'
    };
  }
  let initial;
  try { initial = localStorage.getItem(key); } catch {}
  prefs = parse(initial);
  function isDark() {
    if (prefs.mode !== 'system') return prefs.mode === 'dark';
    // The Android shell can tell us the OS preference even with a light WebView host.
    try {
      if (mobile && window.SoraFiles?.systemDark) return !!SoraFiles.systemDark();
    } catch {}
    return media.matches;
  }
  let nativeMode, settle;
  function apply() {
    const mode = prefs.mode;
    if (mode !== nativeMode) {
      nativeMode = mode;
      try {
        if (mobile) window.SoraFiles?.appearance?.(mode);
        else window.soraDesktop?.appearance?.(mode);
      } catch {}
    }
    const dark = isDark();
    // A dark background transitioning under newly light text (and vice versa)
    // can make controls unreadable. Swap color tokens together for this paint.
    const theme = dark ? 'dark' : 'light';
    if (mounted && (root.dataset.theme !== theme || root.dataset.accent !== prefs.accent)) {
      root.classList.add('changingAppearance');
      cancelAnimationFrame(settle);
      settle = requestAnimationFrame(()=>{
        settle = requestAnimationFrame(()=>root.classList.remove('changingAppearance'));
      });
    }
    root.dataset.theme = theme;
    root.dataset.mode = mode;
    root.dataset.accent = prefs.accent;
    root.dataset.space = prefs.space;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark ? '#1c1e29' : '#ffffff');
    if (!mounted) return;
    for (const b of document.querySelectorAll('[data-toggle-theme]')) updateButton(b,dark);
    for (const b of document.querySelectorAll('[data-appearance-option]')) {
      b.setAttribute('aria-pressed',String(prefs[b.dataset.appearanceOption] === b.dataset.value));
    }
    for (const el of document.querySelectorAll('.currentAccent')) el.textContent = accents[prefs.accent];
    for (const el of document.querySelectorAll('.appearanceState')) {
      el.textContent = temporary ? 'Changes apply to this session only.' :
        mode === 'system' ? 'Following your device · ' + (dark ? 'Dark' : 'Light') : 'Saved on this device';
    }
  }
  function set(field, value) {
    if (prefs[field] === value) return;
    prefs[field] = value;
    try { localStorage.setItem(key, JSON.stringify(prefs)); temporary = false; }
    catch { temporary = true; }
    apply();
  }
  function toggle() {
    set('mode', isDark() ? 'light' : 'dark');
  }
  function updateButton(b,dark) {
    const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
    b.setAttribute('aria-label',label);
    b.title = label + (mobile ? '' : ' (Ctrl+Shift+L)');
    b.innerHTML = ic(dark ? 'daylight' : 'moon',b.id === 'homeTheme' ? 20 : 18);
  }
  function switcher(id,cls='') {
    const button = btn('', '', toggle, id, '', 'themeSwitch '+cls);
    button.dataset.toggleTheme = '';
    updateButton(button,isDark());
    return button;
  }
  function group(parent,label,id,field,options) {
    const row = node('div','lookLabel',label);
    if (field === 'accent') row.append(node('span','currentAccent',accents[prefs.accent]));
    const group = node('div',id);
    group.setAttribute('role','group');
    group.setAttribute('aria-label',label);
    for (const [value,name] of Object.entries(options)) {
      const b = btn('',name,()=>set(field,value),'look-'+value);
      b.dataset.appearanceOption = field;
      b.dataset.value = value;
      b.setAttribute('aria-pressed',String(prefs[field] === value));
      if (field === 'mode') {
        const preview = node('span','miniStudio');
        preview.setAttribute('aria-hidden','true');
        preview.innerHTML = '<i></i><i></i><b></b>';
        b.append(preview);
      }
      if (field === 'accent') {
        const chip = node('span','lookChip');
        chip.dataset.accent = value;
        chip.innerHTML = ic('check',17);
        b.append(chip);
      } else {
        const text = node('span','optionLabel',name);
        if (field === 'mode') text.insertAdjacentHTML('afterbegin',ic(({system:'display',light:'daylight',dark:'moon'})[value],16));
        if (field === 'space') text.prepend(node('i','spaceSample'));
        b.append(text);
      }
      group.append(b);
    }
    parent.append(row,group);
  }
  function panel(compact=false) {
    const box = node('section','appearanceSet'+(compact?' compact':''));
    box.setAttribute('aria-label','Appearance');
    group(box,compact?'Appearance':'Theme','themeOptions','mode',themes);
    group(box,'Accent color','accentOptions','accent',accents);
    group(box,'Canvas surround','spaceOptions','space',backgrounds);
    const state = node('small','appearanceState',temporary ? 'Changes apply to this session only.' :
      prefs.mode === 'system' ? 'Following your device · ' + (isDark()?'Dark':'Light') : 'Saved on this device');
    state.setAttribute('role','status');
    box.append(state);
    return box;
  }
  function open() {
    modal('Appearance',panel(),'Done');
  }
  function mount() {
    Object.assign(glyphs,{
      daylight:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z',
      moon:'M21 13.1A9.25 9.25 0 1 1 10.9 3a7.4 7.4 0 0 0 10.1 10.1ZM17 2.5v5m-2.5-2.5h5',
      display:'M4 4h16a2 2 0 0 1 2 2v10H2V6a2 2 0 0 1 2-2ZM12 16v4m-5 0h10',
      appearance:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 3v18M12 6h6.5M12 10h8.5M12 14h8.5M12 18h6.5'
    });
    mounted = true;
    if (mobile) {
      $('viewbar').append(switcher('themeSwitch'));
    } else {
      const group = node('div','themeActions');
      group.append(switcher('themeSwitch'),btn('chevron','Appearance',open,'appearanceOptions','','',13));
      $('headBtns').prepend(group);
    }
    apply();
  }
  function shortcut(e,key,ctrl) {
    if (!ctrl || !e.shiftKey || e.altKey || key !== 'l' || e.isComposing ||
        e.target.closest?.('input:not([type=range]),textarea,select,[contenteditable]')) return false;
    e.preventDefault();
    if (!e.repeat && !busy && !gesture && !dialog.open && !$('replay').open) toggle();
    return true;
  }

  apply();
  const systemChanged = () => { if (prefs.mode === 'system') apply(); };
  if (media.addEventListener) media.addEventListener('change',systemChanged);
  else media.addListener(systemChanged);
  window.addEventListener('sora-color-scheme',systemChanged);
  window.addEventListener('pageshow',systemChanged);
  window.addEventListener('storage',e=>{
    if (e.key !== key && e.key !== null) return;
    prefs = parse(e.newValue);
    temporary = false;
    apply();
  });
  return {mount, open, panel, switcher, shortcut};
})();
