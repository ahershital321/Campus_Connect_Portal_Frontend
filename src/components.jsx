import React, { useState } from 'react'

export function Brand() {
  return <a className="brand" href="/"><span className="monogram" aria-hidden="true">cc</span>Campus Connect</a>
}

export function Field({ name, label, type = 'text', ...props }) {
  const common = { name, required: true, ...(type === 'file' ? {} : { maxLength: 255 }), ...props }
  return <label>{label}{type === 'textarea'
    ? <textarea rows="3" {...common} />
    : <input type={type} {...(type === 'file' ? { accept: 'application/pdf,image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm' } : {})} {...common} />}
  </label>
}

export function ActionForm({ children, submit, action }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function handleSubmit(event) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    setPending(true)
    setError('')
    try {
      await action(Object.fromEntries(new FormData(form)))
      form.reset()
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }
  return <form onSubmit={handleSubmit}>
    <fieldset disabled={pending}>{children}
      {error && <p role="alert" className="error">{error}</p>}
      <button className="primary" type="submit">{pending ? 'Please wait…' : submit}</button>
    </fieldset>
  </form>
}
