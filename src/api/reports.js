// A fault or a wish goes to our API, which makes an issue of it on GitHub and holds the
// token for that. Only with a login.
const url = (path = "reports") => `${import.meta.env.VITE_APP_API_URL}api/${path}`

const read = async (request) => {
  let response
  try {
    response = await request
  } catch {
    throw new Error("unreachable")
  }
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error || "unreachable")
  return body
}

export const fetchReportStatus = () => read(fetch(url()))

// Gives { number, url }. Throws an Error whose message is an error code.
export const sendReport = ({ kind, text, about, image, mark, token }) =>
  read(
    fetch(url(), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ kind, text, about, image, mark }),
    }),
  )

const sendFile = (path, blob, token) =>
  read(fetch(url(path), { method: "POST", headers: { "Content-Type": blob.type, Authorization: `Bearer ${token}` }, body: blob }))

// A picture for the next report. Gives its name.
export const sendPicture = async (blob, token) => (await sendFile("reports/images", blob, token)).image

// The words of a recording. Without a language the model hears for itself which it is.
export const writeDown = async (blob, language, token) =>
  (await sendFile(`transcribe${language ? `?language=${language}` : ""}`, blob, token)).text
