// Login lives in our API. There is no sign-up: accounts are made on the server.
const url = (path) => `${import.meta.env.VITE_APP_API_URL}api/${path}`

// Throws an Error whose message is an error code.
const request = async (path, options) => {
  let response
  try {
    response = await fetch(url(path), options)
  } catch {
    throw new Error("unreachable")
  }
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error || "unreachable")
  return body
}

export const requestLogin = (email, password) =>
  request("login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  })

export const fetchMe = (token) =>
  request("me", { headers: { Authorization: `Bearer ${token}` } })
