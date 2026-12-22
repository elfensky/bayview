if (document.querySelector('ix-root') && document.querySelector('#main-page-title')) {
  const key = 'layout:' + location.origin;
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'Enclosure Map');
  dialog.style.cssText = 'background:#202020;color:#eee;width:min(820px,94vw);max-height:90vh;padding:8px;border:1px solid #444';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close map';
  close.style.cssText = 'background:#333;color:white;padding:8px;border:1px solid #666;margin:0 0 8px;cursor:pointer';
  close.onclick = () => dialog.close();
  dialog.append(close);
  const launch = document.createElement('button');
  launch.type = 'button';
  launch.textContent = 'Enclosure Map';
  launch.style.cssText = 'position:fixed;bottom:18px;right:22px;z-index:1100;padding:9px 14px;font:14px system-ui;color:white;background:#007da8;border:1px solid #00aadd;border-radius:3px;cursor:pointer';
  launch.onclick = () => {
    const panel = document.createElement('section');
    dialog.replaceChildren(close, panel);
    mount(panel, library, {
      get: () => GM_getValue(key, ''),
      set: value => GM_setValue(key, value),
    });
    dialog.showModal();
  };
  document.body.append(dialog, launch);
}
