// Where study sessions are kept. Today: this browser. A server can take its place
// later by offering the same functions; everything else goes through them.
const KEY = "RusulSessions"
const ACTIVE = "RusulSessionActive"
const OFF = "RusulSessionsOff"

const read = () => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}
const write = (list) => localStorage.setItem(KEY, JSON.stringify(list))

export const sessionStorageAdapter = {
  async list() {
    return read()
  },
  // Each save rereads the list, so another tab's sessions are not lost.
  async save(session) {
    write([session, ...read().filter((item) => item.id !== session.id)])
  },
  async remove(id) {
    write(read().filter((item) => item.id !== id))
  },
  async clear() {
    localStorage.removeItem(KEY)
  },
  // Whether the reader wants sessions at all.
  async getEnabled() {
    return localStorage.getItem(OFF) !== "1"
  },
  async setEnabled(enabled) {
    if (enabled) localStorage.removeItem(OFF)
    else localStorage.setItem(OFF, "1")
  },
  // Calls back when another browser tab changed something.
  onChange(callback) {
    const listener = ({ key }) => [KEY, ACTIVE, OFF, null].includes(key) && callback()
    window.addEventListener("storage", listener)
    return () => window.removeEventListener("storage", listener)
  },
  // Which session is open on this device.
  async getActive() {
    return localStorage.getItem(ACTIVE)
  },
  async setActive(id) {
    if (id) localStorage.setItem(ACTIVE, id)
    else localStorage.removeItem(ACTIVE)
  },
}
