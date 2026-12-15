// Пункт «Найти в Яндекс.Картинках» в контекстном меню картинки.

const SEARCH_URL = 'https://yandex.ru/images/search?rpt=imageview';
const UPLOAD_API =
  'https://yandex.ru/images/search?rpt=imageview&format=json&request=' +
  encodeURIComponent('{"blocks":[{"block":"b-page_type_search-by-image__link"}]}');

const MENU_ID = 'yandex-image-search';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: 'Найти в Яндекс.Картинках',
      contexts: ['image'],
    });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID) return;
  const src = info.srcUrl || '';
  if (!src) return;

  const newTabIndex = tab && typeof tab.index === 'number' ? tab.index + 1 : undefined;

  if (/^https?:/i.test(src)) {
    // обычный случай: отдаём Яндексу ссылку на картинку
    chrome.tabs.create({
      url: SEARCH_URL + '&url=' + encodeURIComponent(src),
      index: newTabIndex,
    });
  } else if (tab && tab.id) {
    // data:/blob: — картинку не скормить ссылкой, загружаем копию
    uploadAndOpen(src, tab, newTabIndex, info.frameId);
  } else {
    chrome.tabs.create({ url: src, index: newTabIndex });
  }
});

function extOf(mime) {
  const m = /^image\/(jpeg|jpg|png|gif|webp|bmp|avif|svg\+xml)$/i.exec(mime || '');
  if (!m) return 'jpg';
  return m[1].toLowerCase().replace('jpeg', 'jpg').replace('svg+xml', 'svg');
}

async function grabFromPage(src, tab, frameId) {
  const target = { tabId: tab.id };
  if (typeof frameId === 'number') target.frameIds = [frameId];
  const [res] = await chrome.scripting.executeScript({
    target,
    args: [src],
    func: async (u) => {
      const r = await fetch(u, { credentials: 'include' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const b = await r.blob();
      const data = await new Promise((ok, no) => {
        const f = new FileReader();
        f.onload = () => ok(f.result);
        f.onerror = () => no(new Error('не удалось прочитать картинку'));
        f.readAsDataURL(b);
      });
      return { data, type: b.type };
    },
  });
  if (!res || !res.result) throw new Error('картинка недоступна со страницы');
  return res.result;
}

async function uploadAndOpen(src, tab, index, frameId) {
  try {
    const { data, type } = await grabFromPage(src, tab, frameId);
    const blob = await (await fetch(data)).blob();
    const fd = new FormData();
    fd.append('upfile', blob, 'image.' + extOf(type || blob.type));
    const resp = await fetch(UPLOAD_API, { method: 'POST', body: fd });
    const json = await resp.json();
    const cbir = json && json.blocks && json.blocks[0] && json.blocks[0].params && json.blocks[0].params.cbirId;
    if (!cbir) throw new Error('Яндекс не вернул cbir_id');
    chrome.tabs.create({
      url: SEARCH_URL + '&cbir_id=' + encodeURIComponent(cbir),
      index,
    });
  } catch (e) {
    console.error('[yandex-image-search]', e);
    // запасной путь: открыть саму картинку, чтобы её можно было сохранить и искать вручную
    chrome.tabs.create({ url: src, index });
  }
}
