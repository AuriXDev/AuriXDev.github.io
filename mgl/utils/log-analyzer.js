/* Local, signature-based diagnostics. Log contents are always rendered as text. */
(function (root) {
  const rules = [
    ['memory', 'Не хватает памяти Java', /OutOfMemoryError|Java heap space|GC overhead limit exceeded|Could not reserve enough space/i, 'Проверь выделенную память в настройках запуска. Закрой лишние программы; увеличь лимит, если есть свободная ОЗУ. Для большого лимита нужна 64-битная Java.'],
    ['java', 'Несовместимая версия Java', /UnsupportedClassVersionError|class file version \d|only recognizes class file versions/i, 'Выбери Java, подходящую версии Minecraft и сборке. Если в ошибке указана версия класса: 52 — Java 8, 60 — Java 16, 61 — Java 17, 65 — Java 21.'],
    ['deps', 'Не выполнены требования модов', /Incompatible mod set|ModResolutionException|requires .+ (?:version|which is missing)|Missing mandatory dependencies|Missing or unsupported mandatory dependencies|requires.*not installed/i, 'Найди в строках ниже название мода и требуемую зависимость. Установи указанную версию библиотеки или исправь версию мода, Minecraft и загрузчика.'],
    ['duplicate', 'Дублирующиеся моды', /DuplicateModsFoundException|DuplicateModsException|duplicate mod(?:s| id)?/i, 'Проверь папку mods: оставь одну подходящую версию каждого мода. Перед изменениями сохрани копию сборки.'],
    ['mixin', 'Ошибка применения модификации', /MixinApplyError|MixinTransformerError|InvalidMixinException|Mixin apply .*failed|InjectionError/i, 'Проверь упомянутый mixin и мод в строках ошибки. Частая причина — несовместимые версии или конфликт модов. Попробуй обновить связанный мод либо временно убрать его из копии сборки.'],
    ['graphics', 'Ошибка графики или OpenGL', /GLFW error 6554[23]|WGL:.*(?:support|context)|Failed to create (?:window|GL context)|Pixel format not accelerated/i, 'Обнови драйвер видеокарты с сайта её производителя и проверь требования этой версии Minecraft. На ноутбуке выбери дискретную видеокарту для Java.'],
    ['native', 'Не удалось загрузить нативную библиотеку', /UnsatisfiedLinkError|no lwjgl in java.library.path|Can't load.*(?:\.dll|\.so|\.dylib)/i, 'Проверь разрядность Java и системы. Восстанови библиотеки версии через лаунчер; посмотри, не переместил ли антивирус нужный файл в карантин.'],
    ['network', 'Ошибка соединения', /UnknownHostException|ConnectException|SocketTimeoutException|SSLHandshakeException|Connection timed out/i, 'Проверь доступность указанного адреса, интернет, DNS и время системы. Эта ошибка может мешать загрузке файлов или входу на сервер и сама по себе не доказывает причину краша.'],
    ['disk', 'Не хватает места на диске', /No space left on device|There is not enough space on the disk|Недостаточно места на диске/i, 'Освободи место на диске с игрой и во временной папке системы, затем повтори запуск.'],
    ['access', 'Нет доступа к файлу', /AccessDeniedException|Permission denied|Access is denied|Отказано в доступе/i, 'Проверь путь в ошибке, права на папку и не открыт ли файл другой программой. Используй доступную для записи папку игры.'],
    ['class', 'Не найден класс или метод', /NoClassDefFoundError|ClassNotFoundException|NoSuchMethodError|NoSuchFieldError/i, 'Возможны отсутствующая библиотека или несовместимость версий. Проверь имя класса, зависимости мода и соответствие сборки загрузчику.'],
    ['zip', 'Повреждён архив', /ZipException|zip END header not found|Invalid or corrupt jarfile/i, 'Заново скачай указанный JAR или ZIP из его исходного источника. Если это библиотека игры, восстанови файлы версии в лаунчере.']
  ];
  function analyze(text) {
    const lines = text.split(/\r?\n/);
    return rules.flatMap(([id, title, pattern, advice]) => {
      const evidence = [];
      lines.forEach((line, i) => { if (evidence.length < 3 && pattern.test(line)) evidence.push({line: i + 1, text: line.slice(0, 900)}); });
      return evidence.length ? [{id, title, advice, evidence}] : [];
    });
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {analyze};
  if (!root.document) return;
  const $ = id => document.getElementById(id);
  const input = $('log-text'), output = $('log-results'), status = $('log-status');
  if (!input) return;
  const limit = 5 * 1024 * 1024;
  let generation = 0;
  function resetResult(message) { output.replaceChildren(); status.textContent = message; }
  input.addEventListener('input', () => { generation++; resetResult('Текст изменён. Нажми «Разобрать лог».'); });
  $('log-file').addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    const current = ++generation;
    if (file.size > limit) { resetResult('Файл больше 5 МБ. Выбери crash-report или более короткий лог.'); event.target.value = ''; return; }
    resetResult('Читаю файл…');
    try {
      const text = await file.text();
      if (current !== generation) return;
      input.value = text;
      $('log-filename').textContent = file.name;
      resetResult('Загружен ' + file.name + '. Нажми «Разобрать лог».');
    } catch { if (current === generation) resetResult('Не удалось прочитать файл. Попробуй вставить текст.'); }
    event.target.value = '';
  });
  $('log-clear').addEventListener('click', () => { generation++; input.value = ''; $('log-filename').textContent = 'Файл не выбран'; resetResult('Загрузи файл или вставь текст лога.'); input.focus(); });
  $('log-run').addEventListener('click', () => {
    output.replaceChildren();
    if (!input.value.trim()) { status.textContent = 'Сначала загрузи файл или вставь текст лога.'; return; }
    if (input.value.length > limit) { status.textContent = 'Текст слишком большой. Оставь не больше 5 миллионов символов.'; return; }
    const findings = analyze(input.value);
    status.textContent = findings.length ? 'Найдено признаков: ' + findings.length + '. Это возможные причины; несколько сообщений могут быть следствием одной ошибки.' : 'Знакомых признаков не найдено. Это не означает, что ошибок нет. Проверь последние строки и блок «Caused by» или передай полный лог в поддержку.';
    findings.forEach(finding => {
      const card = document.createElement('article'); card.className = 'log-finding';
      const title = document.createElement('h3'); title.textContent = finding.title;
      const advice = document.createElement('p'); advice.textContent = finding.advice;
      const details = document.createElement('details');
      const summary = document.createElement('summary'); summary.textContent = 'Совпадения в логе';
      const pre = document.createElement('pre'); pre.textContent = finding.evidence.map(e => 'Строка ' + e.line + ': ' + e.text).join('\n');
      details.append(summary, pre); card.append(title, advice, details); output.append(card);
    });
  });
})(globalThis);
