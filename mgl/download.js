// Resolve the current Windows installer when the visitor clicks download.
const releaseApi = 'https://api.github.com/repos/AuriXDev/Magma-Launcher/releases/latest';
document.querySelectorAll('[data-download]').forEach(link => {
  link.addEventListener('click', async event => {
    event.preventDefault();
    if (link.dataset.loading) return;
    link.dataset.loading = 'true';
    link.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(releaseApi, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error('Release unavailable');
      const release = await response.json();
      const assets = Array.isArray(release.assets) ? release.assets : [];
      const installer = assets.find(asset => /setup.*\.exe$/i.test(asset.name))
        || assets.find(asset => /\.exe$/i.test(asset.name));
      if (installer && /^https:\/\/github\.com\/AuriXDev\/Magma-Launcher\/releases\/download\//.test(installer.browser_download_url)) {
        link.href = installer.browser_download_url;
      }
    } catch { /* Use the last verified installer if GitHub is unavailable. */ }
    delete link.dataset.loading;
    link.removeAttribute('aria-busy');
    window.location.assign(link.href);
  });
});
