# Яндекс.Картинки — поиск по картинке

Минимальное расширение для Chrome / Brave / Edge: добавляет в контекстное меню картинки пункт **«Найти в Яндекс.Картинках»**.

Правый клик по любой картинке → «Найти в Яндекс.Картинках» → результаты поиска по картинке и похожие открываются в новой вкладке.

## Установка

Из [Releases](https://github.com/kridlas-ops/yandex-image-search/releases/latest):

1. Скачайте `yandex-image-search-<версия>.zip` и распакуйте — внутри только нужные браузеру файлы: `manifest.json`, `background.js`, `icons/`.
2. Откройте `chrome://extensions` (в Brave — `brave://extensions`, в Edge — `edge://extensions`).
3. Включите **Режим разработчика**.
4. Нажмите **Загрузить распакованное** и выберите распакованную папку `yandex-image-search`.

Пункт меню появится сразу, перезапуск браузера не нужен.

Из исходников: `git clone`, дальше те же шаги 2–4, папка репозитория.

Архив для релиза собирается из трёх элементов — `manifest.json`, `background.js`, `icons/`:

```powershell
$stage = Join-Path $env:TEMP 'yis\yandex-image-search'
New-Item -ItemType Directory "$stage\icons" -Force | Out-Null
Copy-Item manifest.json, background.js $stage
Copy-Item 'icons\*.png' "$stage\icons"
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($stage, "$PWD\dist\yandex-image-search-1.0.0.zip", 'Optimal', $true)
```

## Как работает

| Источник картинки | Что делает расширение |
| --- | --- |
| `http(s)://…` | Открывает `https://yandex.ru/images/search?rpt=imageview&url=<ссылка>` — Яндекс сам забирает картинку по ссылке. |
| `data:` / `blob:` (Google Картинки, canvas, аватары в веб-приложениях) | Забирает копию картинки со страницы, отправляет её в Яндекс и открывает результаты по полученному `cbir_id`. |

Разрешения: `contextMenus` (пункт в меню), `activeTab` + `scripting` (доступ к странице только в момент клика по пункту меню), `host_permissions` на `yandex.ru` (загрузка картинки).

Никакой телеметрии, никаких внешних серверов — только запросы к `yandex.ru`.

## Ограничения

- Работает на обычных страницах сайтов; на служебных страницах браузера (`brave://…`) меню недоступно.
- Ссылочный путь не срабатывает для картинок, закрытых от чужих запросов (hotlink protection, авторизация). Для таких случаев надёжнее искать копию — сейчас это делается автоматически только для `data:`/`blob:`.
- Если Яндекс изменит внутренний JSON-эндпоинт загрузки, перестанет работать только путь с загрузкой копии.

## Структура

```
manifest.json   — манифест MV3
background.js   — service worker: пункт меню, поиск по ссылке, загрузка копии
icons/          — иконки 16/32/48/128
```

## Лицензия

MIT — см. [LICENSE](LICENSE).
