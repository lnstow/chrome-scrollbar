const statusText = document.querySelector('footer');
const toggles = document.querySelectorAll('input');

function showError(error) {
  console.error(error);
  statusText.textContent = '设置失败，请重新打开扩展再试';
}

async function request(message) {
  const result = await chrome.runtime.sendMessage(message);
  if (result.error) throw new Error(result.error);
  return result;
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = new URL(tab.url || 'about:blank');
  if (!['http:', 'https:', 'file:'].includes(url.protocol) ||
      url.hostname === 'chromewebstore.google.com' ||
      (url.hostname === 'microsoftedge.microsoft.com' && url.pathname.startsWith('/addons'))) {
    statusText.textContent = '此页面不支持扩展';
    return;
  }

  const host = url.hostname;
  const title = document.querySelector('#host');
  title.textContent = title.title = host || '本地文件';
  if (!host) statusText.textContent = '对所有本地文件生效，切换后刷新当前页';

  const lists = await request({});
  for (const toggle of toggles) {
    toggle.checked = !lists[toggle.id].includes(host);
    toggle.disabled = false;
    toggle.onchange = async () => {
      toggles.forEach(input => input.disabled = true);
      try {
        await request({ id: toggle.id, host, enabled: toggle.checked });
        await chrome.tabs.reload(tab.id);
        window.close();
      } catch (error) {
        showError(error);
      }
    };
  }
}

init().catch(showError);
