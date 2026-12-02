import { useState } from 'react'
import { styles } from '../lib/headline-options.js'
import './App.css'


function SparkleIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 1.8 7.2L21 11l-7.2 1.8L12 20l-1.8-7.2L3 11l7.2-1.8L12 2Z" /><path d="m19 15 .9 3.1L23 19l-3.1.9L19 23l-.9-3.1L15 19l3.1-.9L19 15Z" /></svg>
}

function App() {
  const [topic, setTopic] = useState('')
  const [style, setStyle] = useState('Любой стиль')
  const [count, setCount] = useState('10')
  const [headlines, setHeadlines] = useState([])
  const [copied, setCopied] = useState(-1)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const [sourceTopic, setSourceTopic] = useState('')
  const [selectedHeadline, setSelectedHeadline] = useState('')
  const [article, setArticle] = useState('')
  const [articleError, setArticleError] = useState('')
  const [writing, setWriting] = useState(false)

  async function writeArticle() {
    if (!selectedHeadline || writing) return
    setWriting(true)
    setArticleError('')
    try {
      const result = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/generate-article`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: sourceTopic, headlines, selectedHeadline }),
      })
      const data = await result.json().catch(() => ({}))
      if (!result.ok || !data.article) throw new Error(data.error || 'Не удалось получить статью. Попробуйте ещё раз.')
      setArticle(data.article)
    } catch (error) {
      setArticleError(error.message)
    } finally {
      setWriting(false)
    }
  }

  function selectHeadline(title) {
    setSelectedHeadline(title)
    setArticle('')
    setArticleError('')
  }

  const canGenerate = topic.trim().length >= 2 && !isLoading && !writing

  async function generate(event) {
    event?.preventDefault()
    if (!canGenerate) return
    selectHeadline('')
    setIsLoading(true)
    setError('')

    try {
      const apiBase = import.meta.env.VITE_API_URL || ''
      const result = await fetch(`${apiBase}/api/generate-headlines`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.trim(), count: Number(count), style }),
      })
      const data = await result.json()
      if (!result.ok) throw new Error(data.error || 'Не удалось сгенерировать заголовки.')
      if (!Array.isArray(data.headlines) || data.headlines.length === 0) {
        throw new Error('ИИ не вернул заголовки. Попробуйте ещё раз.')
      }
      setSourceTopic(topic.trim())
      setHeadlines(data.headlines)
    } catch (requestError) {
      setError(requestError.message || 'Не удалось связаться с сервером. Попробуйте ещё раз.')
      setHeadlines([])
    } finally {
      setIsLoading(false)
    }
  }

  async function copyHeadline(text, index) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(index)
      window.setTimeout(() => setCopied(-1), 1600)
    } catch {
      setCopied(-1)
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="СимСлог — на главную">
          <img src="/favicon.svg" width="32" height="32" alt="" />
          <span>СимСлог</span>
        </a>
        {article && <nav aria-label="Разделы редактора"><a href="#article">Статья</a></nav>}
      </header>

      <section className="hero" id="top">
        <div className="cover">
          <div className="cover-pattern" aria-hidden="true">{Array.from({ length: 30 }, (_, index) => <i key={index} />)}</div>
          <h1>Генератор заголовков и статей</h1>
          <p className="hero-copy">Получите варианты заголовков, выберите подходящий и разверните его в статью.</p>
        </div>

        <form className="generator" onSubmit={generate}>
          <div className="form-intro">
            <label className="field-label" htmlFor="topic">Тема статьи</label>
            <p>Укажите предмет и аудиторию статьи.</p>
          </div>
          <div className="form-controls">
          <div className="topic-field">
            <span className="topic-icon"><SparkleIcon /></span>
            <input id="topic" value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="Например, как ИИ меняет образование" maxLength={180} />
            <span className="char-count">{topic.length}/180</span>
          </div>
          <div className="form-bottom">
            <div className="options">
              <label className="select-wrap">
                <span className="sr-only">Стиль заголовков</span>
                <select value={style} onChange={(event) => setStyle(event.target.value)}>{styles.map((item) => <option key={item}>{item}</option>)}</select>
              </label>
              <span className="option-divider" />
              <label className="count-wrap"><span>Вариантов</span>
                <select value={count} onChange={(event) => setCount(event.target.value)} aria-label="Количество вариантов">
                  <option value="5">5</option><option value="8">8</option><option value="10">10</option>
                </select>
              </label>
            </div>
            <button className="generate-button" type="submit" disabled={!canGenerate}>
              <SparkleIcon /> <span>{isLoading ? 'Ищем идеи…' : 'Придумать заголовки'}</span> {!isLoading && <span className="button-arrow">↗</span>}
            </button>
          </div>
          </div>
        </form>
      </section>

      <div id="ideas">
      {error ? (
        <section className="error-state" role="alert">
          <span className="error-symbol">!</span><p>{error}</p>
          <button onClick={generate} disabled={!canGenerate}>{isLoading ? 'Пробуем ещё…' : 'Повторить'}</button>
        </section>
      ) : !isLoading && headlines.length > 0 ? (
        <section className="results" aria-live="polite">
          <div className="results-heading"><div><h2>Выберите заголовок для статьи</h2></div><span className="results-count">{headlines.length} вариантов</span></div>
          <div className="headline-list">
            {headlines.map((headline, index) => <article className="headline-card" key={`${headline}-${index}`}>
              <span className="headline-number">{String(index + 1).padStart(2, '0')}</span><label className="headline-choice">
                <input type="radio" name="headline" checked={selectedHeadline === headline} disabled={writing} onChange={() => selectHeadline(headline)} />
                {headline}
              </label>
              <button className={`copy-button ${copied === index ? 'is-copied' : ''}`} onClick={() => copyHeadline(headline, index)} aria-label="Скопировать заголовок">{copied === index ? 'Готово ✓' : <><span>Копировать</span><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="7" width="9" height="10" rx="2"/><path d="M12 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/></svg></>}</button>
            </article>)}
          </div>
          <div className="article-actions">
            <button type="button" className="generate-button" disabled={!selectedHeadline || writing} onClick={writeArticle}>
              {writing ? 'Пишем статью…' : 'Сгенерировать статью'}
            </button>
          </div>
          {articleError && <p role="alert">{articleError}</p>}
          {article && <article className="article-output" id="article"><h2>{selectedHeadline}</h2><p>{article}</p></article>}
          <button className="again-button" disabled={!canGenerate} onClick={generate}><SparkleIcon /> Попробовать ещё</button>
        </section>
      ) : isLoading ? (
        <section className="loading-state" aria-live="polite"><span className="loading-spinner" /><p>Подбираем точные слова…</p><span>Сейчас появятся свежие идеи</span></section>
      ) : (
        <section className="empty-state">
          <p>Предложенные заголовки</p>
          <span>После генерации выберите заголовок для статьи.</span>
        </section>
      )}

      </div>

      <footer className="footer"><span>СимСлог</span><a href="#top">Наверх ↑</a></footer>
    </main>
  )
}

export default App
