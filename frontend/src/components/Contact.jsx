import { useState } from 'react'
import { Copy, Github, Linkedin, Mail, Send } from 'lucide-react'
import { useToast } from './ui/Toast'
import { Section, Reveal } from './ui/Section'
import SpotlightButton from './ui/SpotlightButton'
import CvDownload from './CvDownload'
import { contactSchema } from '../data/validators'
import { isDemo, useRequestMutation } from '../features/api'

export default function Contact({ p, cv }) {
  const [request, { isLoading }] = useRequestMutation()
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const toast = useToast()
  async function copy() {
    try {
      await navigator.clipboard.writeText(p.email)
      toast('Email address copied')
    } catch {
      const range = document.createRange()
      range.selectNodeContents(document.getElementById('address'))
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      toast('Email selected. Use your device’s Copy command.')
    }
  }
  async function send(event) {
    event.preventDefault()
    const form = event.currentTarget
    if (isLoading) return
    setDone(false)
    const parsed = contactSchema.safeParse(Object.fromEntries(new FormData(form)))
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      form.elements.namedItem(issue.path[0])?.focus()
      setError('Check the ' + issue.path[0] + ' field. ' + issue.message)
      return
    }
    setError('')
    try {
      await request({ url: 'messages', method: 'POST', body: parsed.data }).unwrap()
      form.reset()
      setDone(true)
      toast(isDemo ? 'Message saved to the local demo inbox' : 'Message sent')
    } catch (err) {
      setError(err.data?.message || 'Unable to send. Please try again.')
    }
  }
  return (
    <Section id="contact" title="Contact">
      <div className="contact-grid">
        <Reveal>
          <h3>Let’s work together.</h3>
          <p className="body-copy">
            Have a project in mind or a role to discuss? Tell me what you’re building.
          </p>
          <div className="contact-links">
            <div>
              <a href={'mailto:' + p.email}>
                <Mail size={19} />
                <span id="address">{p.email}</span>
              </a>
              <button className="square-btn" onClick={copy} aria-label="Copy email address">
                <Copy size={16} />
              </button>
            </div>
            <a href={p.github} target="_blank" rel="noreferrer">
              <Github size={19} />
              GitHub
            </a>
            <a href={p.linkedin} target="_blank" rel="noreferrer">
              <Linkedin size={19} />
              LinkedIn
            </a>
            <CvDownload cv={cv} variant="link" />
          </div>
        </Reveal>
        <form
          className="contact-form"
          onSubmit={send}
          onChange={() => {
            setDone(false)
            setError('')
          }}
        >
          <label>
            Name
            <input required maxLength={100} name="name" autoComplete="name" />
          </label>
          <label>
            Email
            <input required maxLength={254} type="email" name="email" autoComplete="email" />
          </label>
          <label>
            Subject
            <input required maxLength={180} name="subject" />
          </label>
          <label>
            Message
            <textarea required maxLength={4000} name="message" rows={5} />
          </label>
          {isDemo && <small>This demo saves messages in this browser’s admin inbox only.</small>}
          {error && <p role="alert">{error}</p>}
          {done && (
            <p role="status">
              {isDemo
                ? 'Saved locally. Open Admin to view the message.'
                : 'Thank you. Your message reached my inbox.'}
            </p>
          )}
          <SpotlightButton as="button" type="submit" disabled={isLoading}>
            <Send size={17} /> {isLoading ? 'Sending…' : 'Send Message'}
          </SpotlightButton>
        </form>
      </div>
    </Section>
  )
}
