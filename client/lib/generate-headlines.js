import { generateText } from './workers-ai.js'
import { styles } from './headline-options.js'

export async function generateHeadlines({ topic: rawTopic, count: rawCount, style: rawStyle }) {
  const topic = typeof rawTopic === 'string' ? rawTopic.trim() : ''
  const count = Number(rawCount)
  const style = typeof rawStyle === 'string' ? rawStyle.trim() : 'Любой стиль'

  if (topic.length < 2 || topic.length > 180) {
    return { status: 400, body: { error: 'Тема должна содержать от 2 до 180 символов.' } }
  }

  if (![5, 8, 10].includes(count)) {
    return { status: 400, body: { error: 'Выберите 5, 8 или 10 вариантов.' } }
  }

  if (!styles.includes(style)) {
    return { status: 400, body: { error: 'Выберите стиль из списка.' } }
  }

  const instruction = `Ты — редактор и автор цепляющих заголовков на русском языке. Предложи ровно ${count} разных заголовков для статьи. Стиль: ${style}. Каждый заголовок — не более 10 слов, ясный, естественный и вовлекающий. Не добавляй нумерацию, кавычки, пояснения или Markdown. Верни каждый заголовок с новой строки.`
  const result = await generateText(instruction, `Тема статьи: ${topic}`, 1200, 30_000)
  if (result.status !== 200) return result

  const headlines = result.body.text
    .split('\n')
    .map((line) => line.replace(/^\s*(?:\d+[.)]|[-•])\s*/, '').replace(/^['"«»]+|['"«»]+$/g, '').trim())
    .filter((line) => line && line.split(/\s+/).length <= 10)
  const uniqueHeadlines = [...new Set(headlines)].slice(0, count)

  if (uniqueHeadlines.length < count) {
    return { status: 502, body: { error: 'ИИ вернул недостаточно разных коротких заголовков. Попробуйте ещё раз.' } }
  }

  return { status: 200, body: { headlines: uniqueHeadlines } }
}
