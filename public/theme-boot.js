(function () {
  var themes = [
    'auto',
    'navy',
    'light',
    'contrast',
    'blossom',
    'lilac',
    'forest',
    'dragon',
    'wizarding',
    'demigod',
    'regency',
  ];
  var theme = 'auto';
  try {
    var saved = JSON.parse(localStorage.getItem('homelab-ui.preferences') || 'null') || {};
    if (themes.indexOf(saved.theme) >= 0) theme = saved.theme;
  } catch {
    theme = 'auto';
  }
  document.documentElement.setAttribute('data-theme', theme);
})();
