import React, { useEffect, useState } from 'react'
import { ActionForm, Brand, Field } from './components'
import { api } from './api'

const sections = {
  posts: { label: 'Campus feed', action: 'Publish post', fields: [['title', 'Post title'], ['content', 'What would you like to share?', 'textarea']], empty: 'No campus posts yet.' },
  notes: { label: 'Study notes', action: 'Add note', fields: [['subject', 'Subject'], ['title', 'Note title'], ['fileName', 'PDF file name']], empty: 'No study notes yet.' },
  messages: { label: 'Student chat', action: 'Send message', fields: [['message', 'Message', 'textarea']], empty: 'No messages yet. Start the conversation.' },
  events: { label: 'Campus events', action: 'Add event', fields: [['title', 'Event title'], ['description', 'Description', 'textarea'], ['date', 'Event date', 'date']], empty: 'No events yet.' },
  profile: { label: 'My profile' },
}

function currentSection() {
  const key = window.location.hash.slice(1)
  return Object.hasOwn(sections, key) ? key : 'posts'
}

function Entry({ section, item, remove }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function handleDelete() {
    if (!window.confirm('Delete this ' + (section === 'posts' ? 'post' : 'note') + '?')) return
    setBusy(true)
    setError('')
    try {
      await remove(item.id)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return <article className="entry">
    {section === 'posts' && <><small>{item.author || 'Campus member'}</small><h3>{item.title}</h3><p>{item.content}</p></>}
    {section === 'notes' && <><small>{item.subject}</small><h3>{item.title}</h3><p>File · {item.fileName}</p></>}
    {section === 'messages' && <><strong>{item.sender}</strong><p>{item.message}</p></>}
    {section === 'events' && <><small><time dateTime={item.date}>{item.date}</time></small><h3>{item.title}</h3><p>{item.description}</p></>}
    {(section === 'posts' || section === 'notes') && <button className="delete" disabled={busy} onClick={handleDelete}>Delete</button>}
    {error && <p className="error" role="alert">{error}</p>}
  </article>
}

function Profile({ data }) {
  return <div className="panel profile"><h2>{data.profile.name}</h2><p>{data.profile.email}</p><h3>Campus activity</h3>
    <dl>{Object.entries(sections).filter(([key]) => key !== 'profile').map(([key, value]) =>
      <div key={key}><dt>{value.label}</dt><dd>{data[key].length}</dd></div>
    )}</dl>
  </div>
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [section, setSection] = useState(currentSection)
  const [chatError, setChatError] = useState('')
  const config = sections[section]

  useEffect(() => {
    api('dashboard').then(setData).catch(err => setError(err.message))
    const navigate = () => setSection(currentSection())
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => {
    if (section !== 'messages') return
    let active = true
    let timer
    async function poll() {
      try {
        const messages = await api('messages')
        if (active) {
          setData(current => {
            if (!current) return current
            const merged = new Map([...current.messages, ...messages].map(item => [item.id, item]))
            return { ...current, messages: Array.from(merged.values()) }
          })
          setChatError('')
        }
      } catch (err) {
        if (active) setChatError(err.message)
      } finally {
        if (active) timer = window.setTimeout(poll, 5000)
      }
    }
    poll()
    return () => { active = false; window.clearTimeout(timer) }
  }, [section])

  async function create(values) {
    const item = await api(section, 'POST', values)
    setData(current => ({ ...current, [section]: [...current[section].filter(row => row.id !== item.id), item] }))
  }

  async function remove(id) {
    await api(section + '/' + id, 'DELETE')
    setData(current => ({ ...current, [section]: current[section].filter(item => item.id !== id) }))
  }

  async function logout() {
    try {
      await api('auth/logout', 'POST', {})
      window.location.replace('/login')
    } catch (err) {
      setError(err.message)
    }
  }

  const rows = data && section !== 'profile' ? [...data[section]].sort((a, b) => b.id - a.id) : []
  return <>
    <header className="mast"><Brand />{data && <button className="navlink" onClick={logout}>Log out</button>}</header>
    <main className="workspace">
      {error && <p className="error" role="alert">{error} <button className="navlink" onClick={() => window.location.reload()}>Retry</button></p>}
      {!data && !error && <p role="status">Loading your dashboard…</p>}
      {data && <>
        <div className="dashboard-title"><p>Student dashboard</p><h1>Welcome, <em>{data.profile.name}.</em></h1></div>
        <nav aria-label="Dashboard sections" className="tabs">
          {Object.entries(sections).map(([key, { label }]) => <a key={key} href={'#' + key} aria-current={section === key ? 'page' : undefined}>{label}</a>)}
        </nav>
        <h2 className="section-title">{config.label}</h2>
        {section === 'profile' ? <Profile data={data} /> : <div className="columns">
          <div className="panel composer"><h3>{config.action}</h3>
            <ActionForm key={section} submit={config.action} action={create}>
              {config.fields.map(([name, label, type]) => <Field key={name} name={name} label={label} type={type} />)}
            </ActionForm>
          </div>
          <div className="entries">
            {section === 'messages' && chatError && <p className="error" role="alert">{chatError}</p>}
            {rows.length === 0 && <p className="empty">{config.empty}</p>}
            {rows.map(item => <Entry key={section + item.id} section={section} item={item} remove={remove} />)}
          </div>
        </div>}
      </>}
    </main>
  </>
}
