// Iteration 20261201: interface text only; user content is never translated.
export const iterationStudioMessages: Record<string, [string, string]> = {
    "草稿保留在本机": [
        "Draft kept on this device",
        "Черновик сохранён на устройстве"
    ],
    "正在保存…": [
        "Saving…",
        "Сохранение…"
    ],
    "已保存": [
        "Saved",
        "Сохранено"
    ],
    "草稿无法保存，请保留本页并复制文字": [
        "Draft could not be saved. Keep this page open and copy the text.",
        "Не удалось сохранить черновик. Не закрывайте страницу и скопируйте текст."
    ],
    "该字段已在另一处修改，两个版本均已保留": [
        "This field changed elsewhere. Both versions are preserved.",
        "Поле изменено в другом месте. Обе версии сохранены."
    ],
    "当前已保存内容": [
        "Currently saved text",
        "Текущий сохранённый текст"
    ],
    "以当前版本为基础保留草稿": [
        "Keep draft against this version",
        "Сохранить черновик на основе этой версии"
    ],
    "使用已保存内容": [
        "Use saved text",
        "Использовать сохранённый текст"
    ],
    "其他页面保留的草稿": [
        "Draft preserved by another page",
        "Черновик с другой страницы"
    ],
    "恢复该草稿": [
        "Restore this draft",
        "Восстановить черновик"
    ],
    "输入法组合输入尚未结束，请先完成输入": [
        "Finish the current composition before continuing.",
        "Завершите ввод через редактор ввода перед продолжением."
    ],
    "生成草稿格式或身份无法核对，原记录保留": [
        "Generation draft identity or format could not be verified. The record is preserved.",
        "Не удалось проверить формат или владельца черновика генерации. Запись сохранена."
    ],
    "生成草稿尚未保存，请保留本页": [
        "Generation draft is not saved yet. Keep this page open.",
        "Черновик генерации пока не сохранён. Не закрывайте страницу."
    ],
    "恢复生成草稿": [
        "Restore generation draft",
        "Восстановить черновик генерации"
    ],
    "已恢复本机草稿，请核对当前模型、规格、参考原件和到期时间；尚未上传或生成": [
        "Local draft restored. Review the current model, preset, references and expiry. Nothing has been uploaded or generated.",
        "Локальный черновик восстановлен. Проверьте модель, параметры, исходники и сроки. Загрузка и генерация не запускались."
    ],
    "返回结构不属于本次操作，原内容保留": [
        "The response contains changes outside this action. Original content is preserved.",
        "Ответ содержит изменения вне этой операции. Исходный контент сохранён."
    ],
    "返回结构缺少本次操作所需字段，原内容保留": [
        "The response is missing fields required for this action. Original content is preserved.",
        "В ответе отсутствуют обязательные поля операции. Исходный контент сохранён."
    ],
    "文字服务无法连接，请检查地址、网络、浏览器混合内容与服务端 CORS 设置": [
        "Cannot connect to the writing service. Check its URL, network, mixed content and server CORS settings.",
        "Нет связи с текстовым сервисом. Проверьте адрес, сеть, смешанный контент и настройки CORS сервера."
    ],
    "文字服务未返回 JSON，请检查兼容接口地址": [
        "The writing service did not return JSON. Check the compatible API URL.",
        "Текстовый сервис вернул не JSON. Проверьте адрес совместимого API."
    ],
    "请核对文字 Key、模型权限和服务地址": [
        "Check the writing key, model permissions and service URL.",
        "Проверьте текстовый ключ, доступ к модели и адрес сервиса."
    ],
    "文字服务限流，请稍后手动重试": [
        "The writing service is rate limited. Retry manually later.",
        "Лимит текстового сервиса исчерпан. Повторите вручную позже."
    ],
    "请检查文字服务状态": [
        "Check the writing service status.",
        "Проверьте состояние текстового сервиса."
    ],
    "文字连接测试通过，尚未保存设置": [
        "Writing connection test passed. Settings are not saved yet.",
        "Проверка текстового подключения пройдена. Настройки ещё не сохранены."
    ],
    "保存设置不会发送请求。测试会向填写的文字地址发送一条固定确认消息，可能计费，不包含你的作品。": [
        "Saving settings sends no request. Testing sends one fixed confirmation to the writing URL and may incur a charge. It includes no work content.",
        "Сохранение настроек не отправляет запрос. Проверка отправляет одно фиксированное сообщение по текстовому адресу и может быть платной. Работы не передаются."
    ],
    "测试文字连接？": [
        "Test writing connection?",
        "Проверить текстовое подключение?"
    ],
    "发送固定确认消息，可能计费。不会生成或修改作品。": [
        "Send a fixed confirmation message, which may incur a charge. No work will be created or changed.",
        "Отправить фиксированное сообщение, возможно платное. Работы не будут созданы или изменены."
    ],
    "测试连接": [
        "Test connection",
        "Проверить подключение"
    ],
    "建议依据版本：{{revision}}": [
        "Based on workspace revision {{revision}}",
        "На основе версии пространства {{revision}}"
    ],
    "应用后更新标题与完整创作计划，状态改为草稿；可撤销。": [
        "Apply updates the title and complete plan, and sets status to Draft. This can be undone.",
        "Применение обновит заголовок и весь план, установит статус «Черновик». Действие можно отменить."
    ],
    "已修改": [
        "Changed",
        "Изменено"
    ],
    "未修改": [
        "Unchanged",
        "Без изменений"
    ],
    "原内容": [
        "Original",
        "Исходное"
    ],
    "建议内容": [
        "Proposed",
        "Предложение"
    ],
    "保留原内容": [
        "Keep original",
        "Сохранить исходное"
    ],
    "统计数据已变化，请保留建议并重新复盘": [
        "Metrics changed. Keep the proposal and request a new review.",
        "Данные изменились. Сохраните предложение и повторите анализ."
    ],
    "统计数据已变化，请重新预览导入": [
        "Metrics changed. Preview the import again.",
        "Данные изменились. Повторите предпросмотр импорта."
    ],
    "统计口径": [
        "Metric basis",
        "Основа показателей"
    ],
    "录入口径": [
        "Record basis",
        "Основа записи"
    ],
    "当日增量": [
        "Daily increment",
        "Прирост за день"
    ],
    "累计快照": [
        "Cumulative snapshot",
        "Накопительный снимок"
    ],
    "口径未知": [
        "Unknown basis",
        "Неизвестная основа"
    ],
    "统计口径无法识别，请使用 daily、cumulative 或 unknown": [
        "Unknown metric basis. Use daily, cumulative or unknown.",
        "Неизвестная основа показателей. Используйте daily, cumulative или unknown."
    ],
    "口径未知记录：{{count}}": [
        "Records with unknown basis: {{count}}",
        "Записей с неизвестной основой: {{count}}"
    ],
    "日增量按日期相加；累计快照仅取范围内每条内容和平台的最新记录，不跨日累加。未知口径不合计，零播放的互动率显示未知。": [
        "Daily increments are added by date. Cumulative totals use only the latest record per content and platform in the selected range. Unknown records are not totalled; a zero view count has no defined interaction ratio.",
        "Дневной прирост суммируется по датам. Для накопительных итогов берётся последняя запись контента и платформы в диапазоне. Неизвестные записи не суммируются; при нуле просмотров доля взаимодействий не определена."
    ],
    "互动率为点赞、评论、分享和收藏之和除以播放/阅读，不代表平台认证指标。": [
        "Interaction ratio is likes, comments, shares and saves divided by views/reads. It is not a platform-certified metric.",
        "Доля взаимодействий — сумма лайков, комментариев, репостов и сохранений, делённая на просмотры/чтения. Это не официальный показатель платформы."
    ],
    "核对 CSV 导入": [
        "Review CSV import",
        "Проверить импорт CSV"
    ],
    "确认导入": [
        "Confirm import",
        "Подтвердить импорт"
    ],
    "导入 {{count}} 条，替换 {{replace}} 条，口径未知 {{unknown}} 条": [
        "Import {{count}} records, replacing {{replace}}; {{unknown}} have unknown basis.",
        "Импорт {{count}} записей, замена {{replace}}; у {{unknown}} основа неизвестна."
    ],
    "basis 列使用 daily、cumulative、unknown；旧文件缺少该列时保留为未知口径。": [
        "The basis column accepts daily, cumulative or unknown. Older files without it retain an unknown basis.",
        "Столбец basis принимает daily, cumulative или unknown. У старых файлов без него основа остаётся неизвестной."
    ],
    "计划保存为同一 UTC 时刻，按本机时区显示；切换时区不会改写记录。取消排期会让待发布内容返回草稿，已发布日期单独保留。": [
        "Plans retain the same UTC instant and display in your device timezone. Changing timezone does not rewrite records. Cancelling a ready item returns it to Draft; publication dates are retained separately.",
        "План хранит тот же момент UTC и отображается в часовом поясе устройства. Смена пояса не меняет записи. Отмена плана готового материала возвращает его в черновик; дата публикации сохраняется отдельно."
    ],
    "画布保留首次复制的快照；后续编辑不会自动覆盖画布。": [
        "The canvas keeps the initial snapshot. Later edits never overwrite it automatically.",
        "Холст хранит первоначальный снимок. Позднейшие правки не перезаписывают его автоматически."
    ],
    "预览画布更新": [
        "Preview canvas update",
        "Предпросмотр обновления холста"
    ],
    "更新选中节点": [
        "Update selected nodes",
        "Обновить выбранные узлы"
    ],
    "只更新选中且未被人工修改的关联文字节点，原任务与原件保持原记录。": [
        "Update only selected linked text nodes without manual changes. Original tasks and files are preserved.",
        "Обновляются только выбранные связанные текстовые узлы без ручных правок. Исходные задачи и файлы сохраняются."
    ],
    "没有需要更新的节点": [
        "No nodes need updating.",
        "Нет узлов для обновления."
    ],
    "人工修改已保留": [
        "Manual changes preserved",
        "Ручные изменения сохранены"
    ],
    "删除关联文字节点": [
        "Remove linked text node",
        "Удалить связанный текстовый узел"
    ],
    "新增文字节点": [
        "Add text node",
        "Добавить текстовый узел"
    ],
    "更新文字节点": [
        "Update text node",
        "Обновить текстовый узел"
    ],
    "当前内容": [
        "Current text",
        "Текущий текст"
    ],
    "内容或画布已改变，请重新预览": [
        "Content or canvas changed. Preview again.",
        "Контент или холст изменился. Повторите предпросмотр."
    ],
    "画布人工修改已保留，请手工核对冲突节点": [
        "Manual canvas changes are preserved. Review conflicting nodes manually.",
        "Ручные правки холста сохранены. Проверьте конфликтующие узлы вручную."
    ],
    "画布已更新，内容关联请重新核对": [
        "Canvas updated. Review the content link again.",
        "Холст обновлён. Повторно проверьте связь с контентом."
    ],
    "这个关联画布没有可核对的初始快照，请在画布中手工继续": [
        "This canvas has no verifiable initial snapshot. Continue manually in the canvas.",
        "У холста нет проверяемого исходного снимка. Продолжите работу вручную на холсте."
    ],
    "版本 {{count}}": [
        "Version {{count}}",
        "Версия {{count}}"
    ],
    "为此素材创建新版本": [
        "Create a new version of this asset",
        "Создать новую версию материала"
    ],
    "将为选中素材新建独立任务并占用额度；旧版本和未知提交均保留。": [
        "This creates a separate task and uses quota for the selected asset. Old versions and uncertain submissions are preserved.",
        "Будет создана отдельная задача с расходом квоты для выбранного материала. Старые версии и неопределённые отправки сохраняются."
    ],
    "返回原任务": [
        "Return to original task",
        "Вернуться к исходной задаче"
    ],
    "捕捉原件": [
        "Captured originals",
        "Сохранённые исходники"
    ],
    "暂无捕捉原件": [
        "No captured originals yet.",
        "Сохранённых исходников пока нет."
    ],
    "引用捕捉原件": [
        "Attach captured originals",
        "Прикрепить исходники"
    ],
    "移除引用不会删除原件；完整文件可在捕捉原件中管理。": [
        "Removing a reference does not delete the file. Manage full files in Captured originals.",
        "Удаление ссылки не удаляет файл. Управляйте файлами в разделе исходников."
    ],
    "共 {{count}} 个原件，占用 {{bytes}} 字节": [
        "{{count}} originals, {{bytes}} bytes",
        "Исходников: {{count}}, объём: {{bytes}} байт"
    ],
    "当前引用：{{count}}": [
        "Current references: {{count}}",
        "Текущих ссылок: {{count}}"
    ],
    "未引用，原件继续保留": [
        "Unreferenced; original retained",
        "Нет ссылок; исходник сохранён"
    ],
    "移除引用不会删除文件。未引用文件仍可能用于撤销或未保存编辑，因此继续保留并包含在完整备份中；没有自动清理期限。": [
        "Removing a reference never deletes a file. Unreferenced originals may still support undo or drafts; they remain in full backups with no automatic expiry.",
        "Удаление ссылки не удаляет файл. Неиспользуемые исходники могут требоваться для отмены или черновиков; они остаются в полных копиях без автоматического срока удаления."
    ],
    "核对工作台备份": [
        "Review workspace backup",
        "Проверить резервную копию"
    ],
    "完整结构和全部原件已通过校验，确认后新增副本，不覆盖已有作品。": [
        "The structure and every original have been verified. Confirmation adds new copies without overwriting existing work.",
        "Структура и все исходники проверены. Подтверждение добавляет новые копии без перезаписи работ."
    ],
    "内容 {{ideas}} · 原件 {{files}} · 规则 {{rules}} · 指标 {{metrics}}": [
        "Content {{ideas}} · Originals {{files}} · Rules {{rules}} · Metrics {{metrics}}",
        "Материалы {{ideas}} · Исходники {{files}} · Правила {{rules}} · Показатели {{metrics}}"
    ],
    "新增副本": [
        "Add new copies",
        "Добавить новые копии"
    ],
    "同时应用备份中的首页布局": [
        "Also apply the backed-up home layout",
        "Применить также сохранённую главную страницу"
    ],
    "原任务关联仅供核对，不会自动上传或补发生成。": [
        "Original task links are for reconciliation. Import never uploads or resubmits generation.",
        "Связи с исходными задачами нужны для сверки. Импорт не загружает файлы и не повторяет генерацию."
    ],
    "压缩包文件名重复，尚未打包": [
        "Duplicate archive filename. Nothing was packed.",
        "Повтор имени файла в архиве. Упаковка не выполнена."
    ],
    "文件处理失败，已有内容保留": [
        "File processing failed. Existing content is preserved.",
        "Обработка файлов не удалась. Существующий контент сохранён."
    ],
    "文件处理已停止，已有内容保留": [
        "File processing stopped. Existing content is preserved.",
        "Обработка файлов остановлена. Существующий контент сохранён."
    ],
    "文件处理进度": [
        "File processing progress",
        "Ход обработки файлов"
    ],
    "文件打包": [
        "Packing files",
        "Упаковка файлов"
    ],
    "文件解包": [
        "Unpacking files",
        "Распаковка файлов"
    ],
    "准备文件": [
        "Preparing files",
        "Подготовка файлов"
    ],
    "正在处理文件": [
        "Processing files",
        "Обработка файлов"
    ],
    "文件处理完成": [
        "File processing complete",
        "Обработка файлов завершена"
    ],
    "文件处理已停止": [
        "File processing stopped",
        "Обработка файлов остановлена"
    ],
    "文件处理失败": [
        "File processing failed",
        "Обработка файлов не удалась"
    ],
    "解包完成后仍须核对全部原件；确认导入后才保存内容。": [
        "All originals are checked after unpacking. Content is saved only after import confirmation.",
        "После распаковки проверяются все исходники. Контент сохраняется только после подтверждения импорта."
    ],
    "处理中 {{active}} · 失败 {{errors}} · 记录 {{total}}": [
        "Active {{active}} · Failed {{errors}} · Records {{total}}",
        "В работе {{active}} · Ошибок {{errors}} · Записей {{total}}"
    ],
    "收起传输": [
        "Collapse transfers",
        "Свернуть передачи"
    ],
    "展开传输": [
        "Expand transfers",
        "Развернуть передачи"
    ],
    "从灵感到作品": [
        "From idea to finished work",
        "От идеи к готовой работе"
    ],
    "先记录或手工编辑，无需 Key。": [
        "Start by capturing or editing manually. No key is needed.",
        "Начните с записи или ручного редактирования. Ключ не нужен."
    ],
    "文字 AI 设置用于成稿；连接服务用于媒体生成，两把 Key 独立。": [
        "Writing AI settings power drafting. Service connection powers media generation. Their keys are separate.",
        "Настройки текстового ИИ нужны для текста, подключение сервиса — для медиа. Ключи независимы."
    ],
    "先审核创作计划，再送到画布或明确生成素材。示例输入不会自动生成。": [
        "Review the plan, then send it to the canvas or explicitly generate media. Example inputs never generate automatically.",
        "Проверьте план, затем отправьте его на холст или явно запустите генерацию медиа. Примеры не запускают генерацию автоматически."
    ],
    "工作台和画布分别导出备份；云端期限不影响本机原件。": [
        "Export workspace and canvas backups separately. Cloud expiry does not affect local originals.",
        "Экспортируйте копии рабочего пространства и холста отдельно. Облачный срок не влияет на локальные исходники."
    ],
    "浏览创作案例": [
        "Browse creative examples",
        "Посмотреть примеры"
    ],
    "正在打开工作区…": [
        "Opening workspace…",
        "Открытие рабочего пространства…"
    ],
    "原有": [
        "Existing",
        "Имеется"
    ],
    "保留或新增": [
        "Keep or add",
        "Сохранить или добавить"
    ],
    "草稿格式无法识别，原记录已保留": ["Draft format is not recognized. The original record is preserved.", "Формат черновика не распознан. Исходная запись сохранена."],
    "画布快照无法识别，原内容保留": ["Canvas snapshot is not recognized. Original content is preserved.", "Снимок холста не распознан. Исходный контент сохранён."],
    "AI 审核来源无法识别，原内容保留": ["AI review provenance is not recognized. Original content is preserved.", "Источник проверки ИИ не распознан. Исходный контент сохранён."],
    "统计数据已变化，请重新核对录入": ["Metrics changed. Review your entry again.", "Данные изменились. Повторно проверьте ввод."],
    "只有待发布内容出现在排期中；已发布日期保留。取消排期可返回草稿。": ["Only ready content appears in the schedule. Publication dates are retained. Cancelling a plan returns ready content to Draft.", "В плане отображаются только готовые материалы. Даты публикации сохраняются. Отмена плана возвращает готовый материал в черновик."],
    "历史版本": ["Previous versions", "Предыдущие версии"],
    "原描述见已保存请求": ["Original prompt is in the saved request.", "Исходный запрос находится в сохранённой заявке."],
    "草稿参考原件不可读取，请重新选择": ["The draft reference is unreadable. Select an original again.", "Исходник черновика недоступен. Выберите файл снова."],
    "草稿参考已到期，请明确选择新原件": ["The draft reference has expired. Explicitly select a new original.", "Срок исходника черновика истёк. Явно выберите новый файл."],
    "将新增风格并关联当前内容，可撤销。": ["Add a new style and link it to the current content. This can be undone.", "Добавить новый стиль и связать с текущим материалом. Действие можно отменить."],
    "将新增并启用以下写作规则，可撤销。": ["Add and enable these writing rules. This can be undone.", "Добавить и включить эти правила текста. Действие можно отменить."],
    "复盘范围：{{platform}} · {{from}} — {{to}} · {{basis}}": ["Review range: {{platform}} · {{from}} — {{to}} · {{basis}}", "Область анализа: {{platform}} · {{from}} — {{to}} · {{basis}}"]
};
