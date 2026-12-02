import { round165Messages } from "./studio-round165-messages";
import { round166Messages } from "./studio-round166-messages";
import { round167Messages } from "./studio-round167-messages";
import { round168Messages } from "./studio-round168-messages";
import { reviewStudioMessages } from "./studio-review-messages";
import { workspaceStudioMessages } from "./studio-workspace-messages";
import { iterationStudioMessages } from "./studio-iteration-messages";
import { legacyStudioMessages } from "./studio-legacy-messages";
import { extraStudioMessages } from "./studio-extra-messages";
// Canonical interface messages. User content and published API descriptions are never rewritten.
export const studioMessages: Record<string, [string, string]> = {
    ...workspaceStudioMessages, ...round165Messages, ...round166Messages, ...round167Messages, ...round168Messages, ...reviewStudioMessages,
    ...legacyStudioMessages, ...extraStudioMessages, ...iterationStudioMessages,
    "散落": ["Scattered", "Россыпь"],
    "文件": ["Files", "Файлы"], "选择素材文件": ["Choose media files", "Выбрать медиафайлы"],
    "灵感中心": ["Inspiration", "Идеи"], "内容": ["Content", "Контент"], "排期": ["Schedule", "План"], "复盘": ["Insights", "Аналитика"], "风格": ["Styles", "Стиль"],
    "让每个想法，都有下一步。": ["Give every idea a next step.", "Дайте каждой идее продолжение."],
    "记录、创作、安排，再从结果里找到新灵感。": ["Capture, create, schedule, and learn from what you publish.", "Сохраняйте идеи, создавайте, планируйте и учитесь на результатах."],
    "记下一个灵感…": ["Capture an idea…", "Запишите идею…"], "记下灵感": ["Capture idea", "Записать идею"], "新建灵感": ["New idea", "Новая идея"],
    "想法": ["Idea", "Идея"], "笔记": ["Note", "Заметка"], "金句": ["Quote", "Цитата"], "链接": ["Link", "Ссылка"], "本机文件": ["Local files", "Файлы"],
    "标题": ["Title", "Заголовок"], "正文": ["Body", "Текст"], "来源链接": ["Source link", "Источник"], "标签": ["Tags", "Теги"], "用逗号分隔": ["Separate with commas", "Через запятую"],
    "全部": ["All", "Все"], "搜索灵感、标签或正文": ["Search ideas, tags or text", "Поиск идей, тегов или текста"], "散落视图": ["Canvas view", "Холст"], "信息流": ["Feed", "Лента"],
    "自定义首页": ["Customize home", "Настроить главную"], "首页区块": ["Home sections", "Блоки главной"], "快速记录": ["Quick capture", "Быстрая запись"], "最近画布": ["Recent canvases", "Недавние холсты"], "下一条发布": ["Next scheduled", "Ближайшая публикация"], "灵感统计": ["Idea overview", "Обзор идей"], "创作助理": ["Creative assistant", "Творческий помощник"],
    "向上移动": ["Move up", "Выше"], "向下移动": ["Move down", "Ниже"], "重置布局": ["Reset layout", "Сбросить расположение"], "显示区块": ["Visible sections", "Видимые блоки"],
    "置顶": ["Pin", "Закрепить"], "取消置顶": ["Unpin", "Открепить"], "打开": ["Open", "Открыть"], "编辑": ["Edit", "Изменить"], "删除": ["Delete", "Удалить"], "保存": ["Save", "Сохранить"], "取消": ["Cancel", "Отмена"], "关闭": ["Close", "Закрыть"],
    "撤销上一步": ["Undo last change", "Отменить действие"], "操作已保存": ["Change saved", "Изменения сохранены"], "本机保存失败": ["Local save failed", "Ошибка сохранения"],
    "开始记录你的第一个灵感": ["Capture your first idea", "Запишите первую идею"], "没有匹配内容": ["No matching content", "Ничего не найдено"], "相关灵感": ["Related ideas", "Похожие идеи"], "按关键词关联": ["Keyword matching", "По ключевым словам"],
    "灵感": ["Idea", "Идея"], "大纲": ["Outline", "План текста"], "草稿": ["Draft", "Черновик"], "待发布": ["Ready", "Готово"], "已发布": ["Published", "Опубликовано"],
    "状态": ["Status", "Статус"], "平台": ["Platform", "Платформа"], "全部平台": ["All platforms", "Все платформы"], "内容看板": ["Content board", "Доска контента"], "内容列表": ["Content list", "Список контента"],
    "脚本": ["Script", "Сценарий"], "文章": ["Article", "Статья"], "封面文字": ["Cover text", "Текст обложки"], "封面描述": ["Cover prompt", "Описание обложки"], "配图": ["Illustrations", "Иллюстрации"], "分镜": ["Storyboard", "Раскадровка"], "画面": ["Visual", "Кадр"], "旁白": ["Voiceover", "Закадровый текст"], "时长（秒）": ["Duration (seconds)", "Длительность (сек.)"],
    "添加配图": ["Add illustration", "Добавить иллюстрацию"], "添加分镜": ["Add shot", "Добавить кадр"], "在画布继续": ["Continue on canvas", "Продолжить на холсте"], "送到画布": ["Send to canvas", "На холст"], "生成素材": ["Generate visuals", "Создать изображения"],
    "导出内容包": ["Export content package", "Экспорт контента"], "复制正文": ["Copy text", "Копировать текст"], "已复制": ["Copied", "Скопировано"], "标记已发布": ["Mark published", "Отметить публикацию"], "删除这条灵感？": ["Delete this idea?", "Удалить идею?"], "可用撤销恢复，原画布和任务保留。": ["Undo can restore it. Existing canvases and jobs are retained.", "Действие можно отменить. Холсты и задачи сохранятся."],
    "排期时间": ["Scheduled time", "Время публикации"], "安排发布": ["Schedule", "Запланировать"], "取消排期": ["Unschedule", "Убрать из плана"], "未安排": ["Unscheduled", "Без даты"], "本机时区：{{zone}}": ["Local time zone: {{zone}}", "Часовой пояс: {{zone}}"],
    "今天": ["Today", "Сегодня"], "上一月": ["Previous month", "Предыдущий месяц"], "下一月": ["Next month", "Следующий месяц"], "选择日期安排内容": ["Choose a day to schedule content", "Выберите дату для публикации"], "暂无排期": ["No scheduled content", "Публикаций в плане нет"], "排期只作计划，不会自动发布到平台。": ["Scheduling is a local plan; it does not publish to platforms.", "Это план: автоматической публикации на платформах нет."],
    "录入数据": ["Add metrics", "Добавить показатели"], "导入 CSV": ["Import CSV", "Импорт CSV"], "下载 CSV 模板": ["CSV template", "Шаблон CSV"], "账号资料": ["Accounts", "Аккаунты"], "添加账号": ["Add account", "Добавить аккаунт"],
    "播放/阅读": ["Views", "Просмотры"], "点赞": ["Likes", "Лайки"], "评论": ["Comments", "Комментарии"], "分享": ["Shares", "Репосты"], "收藏": ["Saves", "Сохранения"], "互动率": ["Engagement rate", "Вовлечённость"], "日期": ["Date", "Дата"], "表现最好的内容": ["Top content", "Лучший контент"], "数据明细": ["Metric details", "Данные"],
    "暂无统计数据": ["No metrics yet", "Данных пока нет"], "数据来自你的手工记录或导入文件。": ["Metrics come from your entries or imported files.", "Показатели взяты из ваших записей и импортированных файлов."], "转为写作规则": ["Use as writing rule", "В правило для текста"], "账号名称": ["Account name", "Название аккаунта"], "粉丝数": ["Followers", "Подписчики"], "账号链接": ["Account URL", "Ссылка на аккаунт"], "备注": ["Notes", "Примечания"],
    "风格预设": ["Style presets", "Пресеты стиля"], "自定义风格": ["Custom style", "Свой стиль"], "风格名称": ["Style name", "Название стиля"], "风格说明": ["Style instructions", "Описание стиля"], "参考正文": ["Reference writing", "Образцы текстов"], "写作规则": ["Writing rules", "Правила текста"], "新增规则": ["Add rule", "Добавить правило"], "规则内容": ["Rule", "Правило"], "导出规则": ["Export rules", "Экспорт правил"], "启用": ["Enabled", "Включено"], "未选择风格": ["No style selected", "Стиль не выбран"],
    "智能成稿": ["Create with AI", "Создать с ИИ"], "对话改稿": ["Revise with AI", "Правка с ИИ"], "提炼风格": ["Extract style", "Извлечь стиль"], "复盘建议": ["Review insights", "Анализ с ИИ"], "发送": ["Send", "Отправить"], "停止": ["Stop", "Остановить"], "你的要求": ["Your instructions", "Ваши указания"], "例如：把开场写得更直接": ["For example: make the opening more direct", "Например: сделай начало более прямым"],
    "文字 AI 设置": ["Writing AI settings", "Настройки текстового ИИ"], "文字 API 地址": ["Writing API URL", "Адрес текстового API"], "文字 API Key": ["Writing API Key", "Ключ текстового API"], "文字模型": ["Writing model", "Текстовая модель"], "仅在可信设备保存 Key": ["Remember Key on trusted devices only", "Сохранить ключ на доверенном устройстве"],
    "文字模型单独配置，不会复用媒体 Key。": ["Configure the writing model separately. Your media Key is never reused.", "Текстовая модель настраивается отдельно. Ключ медиа API не используется."], "文字 AI 尚未配置": ["Writing AI is not configured", "Текстовый ИИ не настроен"], "配置后可生成脚本、修改内容、提炼风格和复盘。": ["Configure it to draft, revise, extract styles and review metrics.", "После настройки доступны сценарии, правки, стили и анализ показателей."],
    "创作语言": ["Writing language", "Язык контента"], "应用建议": ["Apply suggestion", "Применить"], "结果待确认": ["Review result", "Проверьте результат"], "正在思考…": ["Thinking…", "Обдумываю…"], "已停止，原内容保留": ["Stopped; original content retained", "Остановлено. Исходный текст сохранён"], "模型返回内容无法解析，原内容保留": ["The model response could not be parsed. Original content retained.", "Не удалось разобрать ответ модели. Исходный текст сохранён."],
    "工作台备份": ["Desk backup", "Резервная копия"], "导出完整备份": ["Export full backup", "Экспорт полной копии"], "导入备份": ["Import backup", "Импорт копии"], "备份包含工作台和捕捉原件，不包含 API Key。关联画布请另行导出画布 ZIP。": ["Includes desk data and captured originals, without API Keys. Export linked canvases separately.", "Включает данные и исходные файлы без ключей API. Связанные холсты экспортируйте отдельно."],
    "只保存在当前浏览器": ["Stored in this browser", "Хранится в этом браузере"], "本机工作台正在读取…": ["Opening your desk…", "Открытие рабочего стола…"], "重试读取": ["Reload", "Загрузить снова"], "输入不能为空": ["Enter some text", "Введите текст"], "请选择内容": ["Select content", "Выберите контент"], "请填写有效的链接": ["Enter a valid link", "Введите корректную ссылку"],
};

export const studioResources = {
    "zh-CN": Object.fromEntries(Object.keys(studioMessages).map((key) => [key, key])),
    "en-US": Object.fromEntries(Object.entries(studioMessages).map(([key, value]) => [key, value[0]])),
    "ru-RU": Object.fromEntries(Object.entries(studioMessages).map(([key, value]) => [key, value[1]])),
};
