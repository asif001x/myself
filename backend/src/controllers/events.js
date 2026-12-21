// Only resource names cross this stream. Clients fetch the actual content
// through the regular endpoints with draft and inbox visibility rules intact.
export function createEventStream() {
  const clients = new Set()

  function subscribe(_req, res) {
    if (clients.size >= 512) {
      return res.status(503).json({ message: 'Live updates are temporarily unavailable.' })
    }
    res.set({
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    })
    res.write('retry: 5000\n\n')
    clients.add(res)
    const heartbeat = setInterval(() => {
      if (!res.write(': keep-alive\n\n')) res.end()
    }, 20_000)
    heartbeat.unref()
    res.once('close', () => {
      clearInterval(heartbeat)
      clients.delete(res)
    })
  }

  function publish(resource) {
    if (resource === 'messages') return
    const event = 'data: ' + JSON.stringify({ resource }) + '\n\n'
    for (const client of clients) {
      if (!client.write(event)) client.end()
    }
  }

  function close() {
    for (const client of clients) client.end()
    clients.clear()
  }

  return { subscribe, publish, close }
}
