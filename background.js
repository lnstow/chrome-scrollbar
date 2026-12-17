// Keep the original storage key so each browser profile retains its own exclusions.
const features = {
  scrollbar: {
    key: 'transparentScrollbarBlockedDomains',
    defaults: [],
    js: ['overlayscrollbars.browser.es6.min.js', 'content.js'],
    css: ['overlayscrollbars.min.css', 'custom-scrollbar.css']
  },
  eye: {
    key: 'eyeBlockedDomains',
    defaults: ['app.notion.com'],
    js: ['eye.js']
  }
};

async function getLists() {
  const stored = await chrome.storage.local.get(Object.values(features).map(f => f.key));
  return Object.fromEntries(Object.entries(features).map(([id, f]) =>
    [id, stored[f.key] ?? f.defaults]
  ));
}

async function applyRules(lists) {
  const registered = await chrome.scripting.getRegisteredContentScripts();
  for (const [id, domains] of Object.entries(lists)) {
    const { js, css } = features[id];
    const rule = {
      id, js, css,
      matches: ['<all_urls>'],
      excludeMatches: domains.map(host => host ? `*://${host}/*` : 'file:///*'),
      runAt: 'document_start'
    };
    if (registered.some(script => script.id === id)) {
      await chrome.scripting.updateContentScripts([rule]);
    } else {
      await chrome.scripting.registerContentScripts([rule]);
    }
  }
}

const syncRules = async () => applyRules(await getLists());
chrome.runtime.onInstalled.addListener(syncRules);
chrome.runtime.onStartup.addListener(syncRules);

async function handleMessage({ id, host, enabled }) {
  const lists = await getLists();
  if (!id) return lists;

  const blocked = new Set(lists[id]);
  if (enabled) blocked.delete(host);
  else blocked.add(host);

  const domains = [...blocked];
  await applyRules({ [id]: domains });
  await chrome.storage.local.set({ [features[id].key]: domains });
  return { ...lists, [id]: domains };
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  handleMessage(message).then(reply, error => reply({ error: error.message }));
  return true;
});
