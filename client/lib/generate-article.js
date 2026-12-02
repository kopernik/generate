import { generateText } from './workers-ai.js'

export async function generateArticle({ topic, headlines, selectedHeadline }) {
  if (typeof topic !== 'string' || topic.trim().length < 2 || topic.length > 180) {
    return { status: 400, body: { error: 'Укажите исходную тему статьи.' } }
  }

  if (!Array.isArray(headlines) || ![5, 8, 10].includes(headlines.length) ||
      headlines.some(title => typeof title !== 'string' || !title.trim() || title.length > 1000) ||
      !headlines.includes(selectedHeadline)) {
    return { status: 400, body: { error: 'Выберите заголовок из полученного списка.' } }
  }

  const instruction = 'Напиши законченную статью на русском языке для выбранного заголовка selectedHeadline. Раскрой его смысл с учётом темы topic. Остальные заголовки headlines дают контекст. Подбери объём по теме. Верни только текст статьи без повтора заголовка и Markdown, раздели абзацы пустой строкой. Не выдумывай статистику, исследования и цитаты.'
  const result = await generateText(instruction, JSON.stringify({ topic, headlines, selectedHeadline }), 3000, 55_000)
  if (result.status !== 200) return result
  return { status: 200, body: { article: result.body.text } }
}
