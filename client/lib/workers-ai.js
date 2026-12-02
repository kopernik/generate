import process from 'node:process'

export async function generateText(instruction, prompt, maxTokens, timeoutMs) {
  const accountId = process.env.CF_ACCOUNT_ID
  const apiToken = process.env.CF_API_TOKEN
  if (!accountId || !apiToken) {
    return { status: 503, body: { error: 'Сервер пока не настроен: добавьте CF_ACCOUNT_ID и CF_API_TOKEN.' } }
  }

  try {
    const model = process.env.CF_AI_MODEL || '@cf/qwen/qwen3.8-27b'
    const aiResponse = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${model.split('/').map(encodeURIComponent).join('/')}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: instruction },
          { role: 'user', content: prompt },
        ],
        max_tokens: maxTokens,
        reasoning_effort: 'low',
        temperature: 0.9,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    })

    if (!aiResponse.ok) {
      const details = await aiResponse.json().catch(() => ({}))
      const providerMessage = details.errors?.[0]?.message || details.error?.message || 'unknown error'
      console.error('Cloudflare Workers AI error:', aiResponse.status, providerMessage)
      if (aiResponse.status === 429) {
        return { status: 429, body: { error: 'Cloudflare AI временно перегружен или исчерпан дневной лимит. Попробуйте позже.' } }
      }
      if ([401, 403].includes(aiResponse.status)) {
        return { status: 502, body: { error: 'Cloudflare отклонил доступ. Проверьте Account ID, API-токен и его права Workers AI.' } }
      }
      if (aiResponse.status >= 500) {
        return { status: 502, body: { error: 'Cloudflare AI временно недоступен. Попробуйте ещё раз позже.' } }
      }
      return { status: 502, body: { error: 'Cloudflare AI не принял запрос. Проверьте модель и настройки API.' } }
    }

    const data = await aiResponse.json()
    if (data.success === false) {
      const providerMessage = data.errors?.[0]?.message || 'unknown error'
      console.error('Cloudflare Workers AI error:', providerMessage)
      return { status: 502, body: { error: 'Cloudflare AI не смог обработать запрос. Попробуйте ещё раз.' } }
    }

    const outputText = data.result?.response || data.result?.choices?.[0]?.message?.content || ''
    if (typeof outputText !== 'string' || !outputText.trim()) {
      return { status: 502, body: { error: 'Сервис ИИ вернул пустой ответ. Попробуйте ещё раз.' } }
    }
    return { status: 200, body: { text: outputText.trim() } }
  } catch (error) {
    console.error('Text generation failed:', error.message)
    const message = error.name === 'TimeoutError'
      ? 'Запрос занял слишком много времени. Попробуйте ещё раз.'
      : 'Не удалось связаться с сервисом ИИ. Проверьте подключение и попробуйте снова.'
    return { status: 502, body: { error: message } }
  }
}
