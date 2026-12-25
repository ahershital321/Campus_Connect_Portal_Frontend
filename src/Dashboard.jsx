import React, { useEffect, useState } from 'react'
import { ActionForm, Brand, Field } from './components'
import { api } from './api'

const sections = {
  posts: { label: 'Campus feed', action: 'Publish post', fields: [['title', 'Post title'], ['content', 'What would you like to share?', 'textarea']], empty: 'No campus posts yet.' },
  notes: { label: 'Study notes', action: 'Add note', fields: [['subject', 'Subject'], ['title', 'Note title'], ['file', 'Choose a PDF (up to 10 MB)', 'file']], empty: 'No study notes yet.' },
  messages: { label: 'Student chat', action: 'Send to all students', fields: [['message', 'Message (optional with attachment)', 'textarea', { required: false }], ['file', 'Share an image, video or PDF (up to 25 MB)', 'file', { required: false }]], empty: 'No messages yet. Start the conversation.' },
  events: { label: 'Campus events', action: 'Add event', fields: [['title', 'Event title'], ['description', 'Description', 'textarea'], ['date', 'Event date', 'date']], empty: 'No events yet.' },
  profile: { label: 'My profile' },
}

function currentSection() {
  const key = window.location.hash.slice(1)
  return Object.hasOwn(sections, key) ? key : 'posts'
}

function Entry({ section, item, remove, profile, updatePost }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [comments, setComments] = useState([])
  const [comment, setComment] = useState('')
  const [liked, setLiked] = useState(false)
  const [commentError, setCommentError] = useState('')
  useEffect(() => {
    if (section === 'posts') api('posts/' + item.id + '/comments').then(setComments).catch(err => setCommentError(err.message))
  }, [item.id, section])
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
  async function likePost() {
    setBusy(true)
    try {
      updatePost(await api('posts/' + item.id + '/like', 'POST', {}))
      setLiked(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  async function addComment(event) {
    event.preventDefault()
    setCommentError('')
    try {
      const saved = await api('posts/' + item.id + '/comments', 'POST', { content: comment })
      setComments(current => [...current, saved])
      setComment('')
    } catch (err) {
      setCommentError(err.message)
    }
  }
  return <article className="entry">
    {section === 'posts' && <><div className="post-author"><span aria-hidden="true">{(item.author || 'C').slice(0, 1).toUpperCase()}</span><div><strong>{item.author || 'Campus member'}</strong><small>Campus community</small></div></div><h3>{item.title}</h3><p>{item.content}</p><div className="post-actions"><button disabled={busy || liked} aria-pressed={liked} onClick={likePost}>♥ <span>{liked ? 'Liked' : 'Like'}</span> · {item.likes || 0}</button><a href={'#comments-' + item.id}>Comment · {comments.length}</a>{item.ownerId === profile.id && <button className="delete" disabled={busy} onClick={handleDelete}>Delete post</button>}</div><div className="post-comments" id={'comments-' + item.id}>{comments.map(entry => <p key={entry.id}><strong>{entry.author}</strong> {entry.content}</p>)}<form className="comment-form" onSubmit={addComment}><input aria-label="Write a comment" maxLength="1000" required placeholder="Write a thoughtful comment…" value={comment} onChange={event => setComment(event.target.value)} /><button className="comment-submit" type="submit">Send</button></form>{commentError && <p className="error" role="alert">{commentError}</p>}</div></>}
    {section === 'notes' && <><small>{item.subject}</small><h3>{item.title}</h3><p>PDF · {item.fileName}</p>{item.storedFileName && <a className="download-note" href={'/api/notes/' + item.id + '/file'}>Download PDF ↓</a>}</>}
    {section === 'messages' && <><div className="chat-sender">{item.sender}</div>{item.message && <p>{item.message}</p>}{item.storedFileName && item.mediaType?.startsWith('image/') && <img className="chat-image" src={'/api/messages/' + item.id + '/file'} alt={item.fileName} />}{item.storedFileName && item.mediaType?.startsWith('video/') && <video className="chat-video" controls preload="metadata" src={'/api/messages/' + item.id + '/file'} />}{item.storedFileName && item.mediaType === 'application/pdf' && <a className="download-note" href={'/api/messages/' + item.id + '/file'}>{item.fileName} · Download PDF ↓</a>}</>}
    {section === 'events' && <><small><time dateTime={item.date}>{item.date}</time></small><h3>{item.title}</h3><p>{item.description}</p></>}
    {section === 'notes' && <button className="delete" disabled={busy} onClick={handleDelete}>Delete</button>}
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
    let body = values
    if (section === 'notes' || section === 'messages') {
      body = new FormData()
      Object.entries(values).forEach(([key, value]) => body.append(key, value))
    }
    const item = await api(section, 'POST', body)
    setData(current => ({ ...current, [section]: [...current[section].filter(row => row.id !== item.id), item] }))
  }

  async function remove(id) {
    await api(section + '/' + id, 'DELETE')
    setData(current => ({ ...current, [section]: current[section].filter(item => item.id !== id) }))
  }

  function updatePost(post) {
    setData(current => ({ ...current, posts: current.posts.map(item => item.id === post.id ? post : item) }))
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
              {config.fields.map(([name, label, type, options]) => <Field key={name} name={name} label={label} type={type} {...options} />)}
            </ActionForm>
          </div>
          <div className="entries">
            {section === 'messages' && chatError && <p className="error" role="alert">{chatError}</p>}
            {rows.length === 0 && <p className="empty">{config.empty}</p>}
            {rows.map(item => <Entry key={section + item.id} section={section} item={item} profile={data.profile} updatePost={updatePost} remove={remove} />)}
          </div>
        </div>}
      </>}
    </main>
  </>
}
