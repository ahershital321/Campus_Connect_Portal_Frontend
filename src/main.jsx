import React from 'react'
import { createRoot } from 'react-dom/client'
import { Brand, Field, ActionForm } from './components'
import { api } from './api'
import Dashboard from './Dashboard'
import './styles.css'

function Home() {
  return <>
    <header className="mast"><Brand /><a className="navlink" href="/login">Student login ↗</a></header>
    <main className="landing">
      <section className="hero">
        <div className="hero-copy">
          <h1>Your campus,<br /><em>connected.</em></h1>
          <p>Share study notes, join the student conversation and keep up with campus events.</p>
          <div className="actions"><a className="primary" href="/register">Create an account</a><a className="secondary" href="/login">Log in</a></div>
        </div>
        <aside className="board" aria-label="Campus directory">
          <h2>Campus directory</h2>
          <ul>{[['Study notes', 'Browse the library'], ['Student chat', 'Join the conversation'], ['Campus events', 'See the calendar']].map(([label, detail]) =>
            <li key={label}><strong>{label}</strong><span>{detail}</span></li>
          )}</ul>
        </aside>
      </section>
    </main>
  </>
}

function Auth({ register }) {
  const params = new URLSearchParams(window.location.search)
  async function submit(data) {
    await api(register ? 'auth/register' : 'auth/login', 'POST', data)
    window.location.assign(register ? '/login?registered' : '/dashboard')
  }
  return <>
    <header className="mast"><Brand /><a className="navlink" href="/">Back to home</a></header>
    <main className="auth panel">
      <h1>{register ? 'Create an account' : 'Student login'}</h1>
      {!register && params.has('registered') && <p role="status">Account created. Log in to open your dashboard.</p>}
      {!register && params.has('expired') && <p role="status">Log in to open your dashboard.</p>}
      <ActionForm key={register} action={submit} submit={register ? 'Register' : 'Log in'}>
        {register && <Field name="name" label="Full name" autoComplete="name" />}
        <Field name="email" type="email" label="Email address" autoComplete="email" />
        <Field name="password" type="password" label="Password" autoComplete={register ? 'new-password' : 'current-password'} />
      </ActionForm>
      <p>{register ? 'Already registered?' : 'New to Campus Connect?'} <a href={register ? '/login' : '/register'}>{register ? 'Log in' : 'Create an account'}</a></p>
    </main>
  </>
}

function App() {
  switch (window.location.pathname.replace(/\/$/, '') || '/') {
    case '/': return <Home />
    case '/register': return <Auth register />
    case '/login': return <Auth />
    case '/dashboard': return <Dashboard />
    default: return <main className="auth panel"><h1>Page not found</h1><a href="/">Return to Campus Connect</a></main>
  }
}

createRoot(document.getElementById('root')).render(<App />)
