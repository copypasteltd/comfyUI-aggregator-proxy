import type { DeskLanguage, DeskStyle } from "@/services/desk-types";

// Adapted from dsh-media-desk's fifteen creator presets (MIT, woniuniuniu).
const presets: [string, [string, string, string], [string, string, string]][] = [
    ["tech", ["AI 科技博主", "AI technology", "ИИ и технологии"], ["先讲发生的变化，用类比解释原理，区分实测与推测。", "Start with the change, explain with an analogy, distinguish tests from assumptions.", "Начните с изменения, объясните аналогией, отделяйте проверенное от предположений."]],
    ["gadget", ["数码测评", "Gadget reviews", "Обзоры техники"], ["先给购买结论，再讲真实使用、优点和不足，数字配合体验。", "Lead with the buying verdict, then real use, strengths and drawbacks; connect numbers to experience.", "Сначала вывод о покупке, затем опыт, плюсы и минусы; связывайте цифры с практикой."]],
    ["travel", ["旅行记录", "Travel stories", "Путешествия"], ["从具体的旅行瞬间展开，提供位置、费用和踩坑经验。", "Begin with a specific travel moment; include locations, costs and lessons.", "Начните с конкретного момента поездки; добавьте места, расходы и полезный опыт."]],
    ["food", ["美食探店", "Food discoveries", "Еда и заведения"], ["描述具体口感，交代价格、位置和等待时间，诚实评价。", "Describe precise tastes, price, location and waiting time; review honestly.", "Точно описывайте вкус, цену, место и ожидание; оценивайте честно."]],
    ["vlog", ["日常 Vlog", "Everyday vlog", "Повседневный влог"], ["以日常小事为线索，口语表达，保留真实的小转折。", "Follow an everyday event, use spoken language and keep authentic small surprises.", "Стройте рассказ вокруг повседневного события, пишите разговорно и сохраняйте живые повороты."]],
    ["home", ["家居生活", "Home and living", "Дом и быт"], ["从一个日常动作写起，具体描述光线、习惯、花费和做法。", "Begin with a daily ritual; describe light, habits, costs and practical steps.", "Начните с привычного действия; описывайте свет, привычки, расходы и практические шаги."]],
    ["reading", ["读书笔记", "Reading notes", "Заметки о книгах"], ["只讲一个重要观点，以生活困惑、原文证据、例子和行动展开。", "Focus on one idea through a real question, source evidence, example and action.", "Раскройте одну мысль через жизненный вопрос, источник, пример и действие."]],
    ["career", ["职场成长", "Career growth", "Карьера"], ["观点先行，用具体职场场景和可实践的行动展开，不贩卖焦虑。", "Lead with a position, use specific workplace situations and practical actions without fearmongering.", "Сначала позиция, затем конкретные рабочие ситуации и действия без запугивания."]],
    ["tutorial", ["工具教程", "Practical tutorials", "Практические уроки"], ["先展示结果，再分步解释准备、操作和容易出错的地方。", "Show the outcome, then explain preparation, steps and common mistakes.", "Покажите результат, затем подготовку, шаги и типичные ошибки."]],
    ["business", ["商业拆解", "Business analysis", "Разбор бизнеса"], ["从现象拆解商业逻辑，使用可核对数字，明确标记推测。", "Explain business logic from an observation; use verifiable numbers and label speculation.", "От наблюдения переходите к бизнес-логике; используйте проверяемые числа и отмечайте гипотезы."]],
    ["review", ["种草测评", "Product recommendations", "Обзоры товаров"], ["交代适合谁、真实体验、限制和价格，不承诺未经验证的效果。", "Explain the audience, real experience, limitations and price; avoid unverified promises.", "Укажите аудиторию, опыт, ограничения и цену; не обещайте непроверенных результатов."]],
    ["beauty", ["穿搭美妆", "Style and beauty", "Стиль и красота"], ["结合使用场景、具体步骤和适用条件，尊重不同审美。", "Connect use cases, clear steps and suitability while respecting different preferences.", "Связывайте сценарии, понятные шаги и условия применения, уважая разные вкусы."]],
    ["story", ["情感故事", "Personal stories", "Личные истории"], ["用人物行动和细节推进，避免空泛总结，结尾留余韵。", "Advance through actions and details, avoid generic summaries and leave a resonant ending.", "Развивайте историю через действия и детали, избегайте общих выводов и оставляйте послевкусие."]],
    ["news", ["热点资讯", "News explainers", "Разбор новостей"], ["先说核心事实，核对日期和来源，分清事实、观点和未知项。", "Lead with core facts, verify dates and sources, distinguish facts, opinion and uncertainty.", "Начните с фактов, проверьте даты и источники, разделяйте факты, мнения и неизвестное."]],
    ["opinion", ["观点表达", "Opinion essays", "Авторская позиция"], ["明确中心观点，用具体证据和反例支撑，给出有边界的结论。", "State the central position, support it with concrete evidence and counterexamples, and qualify conclusions.", "Сформулируйте позицию, подкрепите её фактами и контрпримерами, обозначьте границы вывода."]],
];
export function deskPresetStyles(locale: DeskLanguage): DeskStyle[] {
    const index = locale === "zh-CN" ? 0 : locale === "ru-RU" ? 2 : 1;
    return presets.map(([id, names, instructions]) => ({ id: "preset:" + id, name: names[index], summary: instructions[index], instruction: instructions[index], references: "", builtin: true }));
}
