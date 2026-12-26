// The assistant lives behind our API, which holds the provider's key. The
// answer arrives as server-sent events.
const url = () => `${import.meta.env.VITE_APP_API_URL}api/assistant`

export async function fetchAssistantStatus() {
  const response = await fetch(url())
  if (!response.ok) throw new Error("unreachable")
  return response.json()
}

// Calls onEvent for each event. Throws an Error whose message is an error code.
export async function askAssistant({ messages, locale, token, signal, onEvent }) {
  let response
  try {
    response = await fetch(url(), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ messages, locale }),
      signal,
    })
  } catch (error) {
    throw signal.aborted ? error : new Error("unreachable")
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.error || "unreachable")
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let finished = false
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const events = buffer.split("\n\n")
    buffer = events.pop()
    for (const line of events) {
      if (!line.startsWith("data: ")) continue
      const event = JSON.parse(line.slice(6))
      if (event.type === "error") throw new Error(event.error)
      if (event.type === "done") finished = true
      onEvent(event)
    }
  }
  if (!finished) throw new Error("unreachable")
}
