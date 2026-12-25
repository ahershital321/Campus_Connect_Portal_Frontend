import React, { useEffect, useState } from 'react'
import { ActionForm, Brand, Field } from './components'
import { api } from './api'

const sections = {
  posts: { label: 'Campus feed', action: 'Publish post', fields: [['title', 'Post title (optional)', 'text', { required: false }], ['content', 'Caption', 'textarea', { required: false }], ['media', 'Add a photo or video (up to 25 MB)', 'file', { required: false, accept: 'image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm' }]], empty: 'No campus posts yet.' },
  notes: { label: 'Study notes', action: 'Add note', fields: [['subject', 'Subject'], ['title', 'Note title'], ['file', 'Choose a PDF (up to 10 MB)', 'file']], empty: 'No study notes yet.' },
  messages: { label: 'Student chat', action: 'Send to all students', fields: [['message', 'Message (optional with attachment)', 'textarea', { required: false }], ['file', 'Share an image, video or PDF (up to 25 MB)', 'file', { required: false }]], empty: 'No messages yet. Start the conversation.' },
  events: { label: 'Campus events', action: 'Add event', fields: [['title', 'Event title'], ['description', 'Description', 'textarea'], ['date', 'Event date', 'date'], ['media', 'Add a photo or video (up to 25 MB)', 'file', { required: false, accept: 'image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm' }]], empty: 'No events yet.' },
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
    {section === 'posts' && <><div className="post-author"><span aria-hidden="true">{(item.author || 'C').slice(0, 1).toUpperCase()}</span><div><strong>{item.author || 'Campus member'}</strong><small>Campus community</small></div></div><h3>{item.title}</h3>{item.content && <p>{item.content}</p>}{item.storedMediaFileName && item.mediaType?.startsWith('image/') && <img className="post-media" src={'/api/posts/' + item.id + '/media'} alt={item.mediaFileName || item.title} />}{item.storedMediaFileName && item.mediaType?.startsWith('video/') && <video className="post-media" controls preload="metadata" src={'/api/posts/' + item.id + '/media'} />}{item.storedMediaFileName && <small className="post-media-name">{item.mediaFileName}</small>}<div className="post-actions"><button className={liked ? 'like-pop' : ''} disabled={busy || liked} aria-pressed={liked} onClick={likePost}>♥ <span>{liked ? 'Liked' : 'Like'}</span> · {item.likes || 0}</button><a href={'#comments-' + item.id}>Comment · {comments.length}</a>{item.ownerId === profile.id && <button className="delete" disabled={busy} onClick={handleDelete}>Delete post</button>}</div><div className="post-comments" id={'comments-' + item.id}>{comments.map(entry => <p key={entry.id}><strong>{entry.author}</strong> {entry.content}</p>)}<form className="comment-form" onSubmit={addComment}><input aria-label="Write a comment" maxLength="1000" required placeholder="Write a thoughtful comment…" value={comment} onChange={event => setComment(event.target.value)} /><button className="comment-submit" type="submit">Send</button></form>{commentError && <p className="error" role="alert">{commentError}</p>}</div></>}
    {section === 'notes' && <><div className="note-author"><span aria-hidden="true">{(item.ownerName || 'C').slice(0, 1).toUpperCase()}</span><div><strong>{item.ownerName || 'Campus member'}</strong><small>{item.subject}</small></div></div><h3>{item.title}</h3><p>PDF · {item.fileName}</p>{item.storedFileName && <a className="download-note" href={'/api/notes/' + item.id + '/file'}>Download PDF ↓</a>}{item.ownerId === profile.id && <button className="delete" disabled={busy} onClick={handleDelete}>Delete note</button>}</>}
    {section === 'messages' && <><div className="chat-sender">{item.sender}</div>{item.message && <p>{item.message}</p>}{item.storedFileName && item.mediaType?.startsWith('image/') && <img className="chat-image" src={'/api/messages/' + item.id + '/file'} alt={item.fileName} />}{item.storedFileName && item.mediaType?.startsWith('video/') && <video className="chat-video" controls preload="metadata" src={'/api/messages/' + item.id + '/file'} />}{item.storedFileName && item.mediaType === 'application/pdf' && <a className="download-note" href={'/api/messages/' + item.id + '/file'}>{item.fileName} · Download PDF ↓</a>}</>}
    {section === 'events' && <><small><time dateTime={item.date}>{item.date}</time></small><h3>{item.title}</h3><p>{item.description}</p>{item.storedFileName && item.mediaType?.startsWith('image/') && <img className="post-media" src={'/api/events/' + item.id + '/media'} alt={item.fileName || item.title} />}{item.storedFileName && item.mediaType?.startsWith('video/') && <video className="post-media" controls preload="metadata" src={'/api/events/' + item.id + '/media'} />}{item.storedFileName && <small className="post-media-name">{item.fileName}</small>}</>}
    {error && <p className="error" role="alert">{error}</p>}
  </article>
}

function Profile({ data }) {
  const ownPosts = data.posts.filter(item => item.ownerId === data.profile.id
    || (item.ownerId == null && item.author === data.profile.name))
  const ownNotes = data.notes.filter(item => item.ownerId === data.profile.id)
  const ownMessages = data.messages.filter(item => item.senderId === data.profile.id
    || (item.senderId == null && item.sender === data.profile.name))
  const activity = [
    ...ownPosts.map(item => ({ id: 'post-' + item.id, kind: 'Campus post', title: item.title, detail: item.content, link: '#posts' })),
    ...ownNotes.map(item => ({ id: 'note-' + item.id, kind: 'Shared study note · ' + item.subject, title: item.title, detail: item.fileName, link: '#notes' })),
    ...ownMessages.map(item => ({ id: 'message-' + item.id, kind: 'Group chat message', title: item.message || item.fileName || 'Shared attachment', detail: item.fileName || '', link: '#messages' })),
  ]
  return <div className="profile">
    <section className="panel profile-card"><div className="profile-identity"><span aria-hidden="true">{data.profile.name.slice(0, 1).toUpperCase()}</span><div><h2>{data.profile.name}</h2><p>{data.profile.email}</p></div></div>
      <div className="profile-stats"><div><strong>{ownPosts.length}</strong><span>Posts</span></div><div><strong>{ownNotes.length}</strong><span>Study notes</span></div><div><strong>{ownMessages.length}</strong><span>Chat messages</span></div></div>
    </section>
    <section className="profile-activities"><h3>Your activity</h3>
      {activity.length === 0 ? <p className="empty">Your posts, shared notes and chat messages will appear here.</p> : <div className="activity-list">
        {[...activity].reverse().map(item => <a className="activity-item" href={item.link} key={item.id}><span className="activity-mark" aria-hidden="true">{item.kind.startsWith('Campus post') ? 'P' : item.kind.startsWith('Shared') ? 'N' : 'C'}</span><span className="activity-copy"><small>{item.kind}</small><strong>{item.title}</strong>{item.detail && <span>{item.detail}</span>}</span><span className="activity-open" aria-hidden="true">→</span></a>)}
      </div>}
    </section>
  </div>
}

function ChatRoom({ rows, profile, error, send }) {
  const [message, setMessage] = useState('')
  const [file, setFile] = useState(null)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const feed = React.useRef(null)

  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight
  }, [rows.length])

  async function submit(event) {
    event.preventDefault()
    if ((!message.trim() && !file) || sending) return
    const formElement = event.currentTarget
    setSending(true)
    setSendError('')
    const form = new FormData()
    form.append('message', message)
    if (file) form.append('file', file)
    try {
      await send(form)
      setMessage('')
      setFile(null)
      formElement.reset()
    } catch (err) {
      setSendError(err.message)
    } finally {
      setSending(false)
    }
  }

  return <section className="chat-room" aria-label="Student group chat">
    <header className="chat-room-header">
      <span className="chat-room-avatar" aria-hidden="true">CC</span>
      <div><h3>Campus students</h3><p>Shared group chat · everyone can join</p></div>
      <span className="chat-live"><i /> Live</span>
    </header>
    {error && <p className="error chat-error" role="alert">{error}</p>}
    <div className="chat-feed" ref={feed} aria-live="polite">
      {rows.length === 0 && <p className="chat-welcome">Welcome to the group. Say hello to everyone 👋</p>}
      {rows.map(item => {
        const own = item.sender === profile.name
        return <article className={'chat-bubble' + (own ? ' chat-bubble-own' : '')} key={item.id}>
          {!own && <strong className="chat-sender">{item.sender}</strong>}
          {item.message && <p>{item.message}</p>}
          {item.storedFileName && item.mediaType?.startsWith('image/') && <a href={'/api/messages/' + item.id + '/file'} target="_blank" rel="noreferrer"><img className="chat-image" src={'/api/messages/' + item.id + '/file'} alt={item.fileName} /></a>}
          {item.storedFileName && item.mediaType?.startsWith('video/') && <video className="chat-video" controls preload="metadata" src={'/api/messages/' + item.id + '/file'} />}
          {item.storedFileName && item.mediaType === 'application/pdf' && <a className="chat-attachment" href={'/api/messages/' + item.id + '/file'}>▤ <span>{item.fileName}<small>PDF · Download</small></span><b>↓</b></a>}
          <span className="chat-time">{own ? 'You' : item.sender}</span>
        </article>
      })}
    </div>
    <form className="chat-compose" onSubmit={submit}>
      {file && <div className="chat-file-preview"><span>{file.name}</span><button type="button" onClick={() => { setFile(null); document.getElementById('chat-file').value = '' }}>Remove</button></div>}
      {sendError && <p className="error chat-send-error" role="alert">{sendError}</p>}
      <label className="chat-attach-button" htmlFor="chat-file" title="Attach a photo, video or PDF" aria-label="Attach a photo, video or PDF">＋</label>
      <input className="chat-file-input" id="chat-file" type="file" accept="application/pdf,image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm" onChange={event => setFile(event.target.files[0] || null)} />
      <input className="chat-compose-input" aria-label="Message" placeholder="Type a message…" value={message} onChange={event => setMessage(event.target.value)} />
      <button className="chat-send" type="submit" disabled={sending || (!message.trim() && !file)} aria-label="Send message">{sending ? '…' : '➤'}</button>
    </form>
  </section>
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [section, setSection] = useState(currentSection)
  const [chatError, setChatError] = useState('')
  const [showComposer, setShowComposer] = useState(false)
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
    if (section === 'notes' || section === 'posts' || section === 'events') {
      body = new FormData()
      Object.entries(values).forEach(([key, value]) => body.append(key, value))
    }
    const item = await api(section, 'POST', body)
    setData(current => ({ ...current, [section]: [...current[section].filter(row => row.id !== item.id), item] }))
    if (section === 'posts' || section === 'notes') setShowComposer(false)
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

  const rows = data && section !== 'profile' ? [...data[section]].sort((a, b) => section === 'messages' ? a.id - b.id : b.id - a.id) : []
  return <>
    <header className="mast"><Brand />{data && <div className="account-menu"><div className="account-profile"><span aria-hidden="true">{data.profile.name.slice(0, 1).toUpperCase()}</span><strong>{data.profile.name}</strong></div><button className="navlink" onClick={logout}>Log out</button></div>}</header>
    <main className="workspace">
      {error && <p className="error" role="alert">{error} <button className="navlink" onClick={() => window.location.reload()}>Retry</button></p>}
      {!data && !error && <p role="status">Loading your dashboard…</p>}
      {data && <>
        <nav aria-label="Dashboard sections" className="tabs">
          {Object.entries(sections).map(([key, { label }]) => <a key={key} href={'#' + key} aria-current={section === key ? 'page' : undefined}>{label}</a>)}
        </nav>
        <h2 className="section-title" key={section}>{config.label}</h2>
        {section === 'profile' ? <Profile data={data} /> : section === 'messages' ? <ChatRoom rows={rows} profile={data.profile} error={chatError} send={create} /> : section === 'posts' || section === 'notes' ? <div className="entries feed-list">
          {rows.length === 0 && <p className="empty">{config.empty}</p>}
          {rows.map(item => <Entry key={section + item.id} section={section} item={item} profile={data.profile} updatePost={updatePost} remove={remove} />)}
        </div> : <div className="columns">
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
        {(section === 'posts' || section === 'notes') && <button className="new-post-button" onClick={() => setShowComposer(true)} aria-label={config.action}><span aria-hidden="true">+</span><span>{config.action}</span></button>}
        {(section === 'posts' || section === 'notes') && showComposer && <div className="post-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setShowComposer(false) }}>
          <section className="panel post-modal" role="dialog" aria-modal="true" aria-labelledby="post-modal-title">
            <button className="post-modal-close" onClick={() => setShowComposer(false)} aria-label="Close form">×</button>
            <h3 id="post-modal-title">{config.action}</h3>
            <ActionForm key={section + '-modal'} submit={config.action} action={create}>
              {config.fields.map(([name, label, type, options]) => <Field key={name} name={name} label={label} type={type} {...options} />)}
            </ActionForm>
          </section>
        </div>}
      </>}
    </main>
  </>
}
