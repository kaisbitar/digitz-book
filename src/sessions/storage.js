// Where study sessions are kept. Today: this browser. A server can take its place
// later by offering the same functions; everything else goes through them.
const KEY = "RusulSessions"
const ACTIVE = "RusulSessionActive"
const OFF = "RusulSessionsOff"

const KEYS = [KEY, ACTIVE, OFF]

// Without a login nothing is written down: the session lives in memory, and ends
// with the page. Each account on this browser has its own sessions.
let owner = null
let memory = {}
const nameOf = (key) => `${key}:${owner}`
const get = (key) => (owner ? localStorage.getItem(nameOf(key)) : memory[key] ?? null)
const set = (key, value) => {
  if (owner) localStorage.setItem(nameOf(key), value)
  else memory[key] = value
}
const drop = (key) => {
  if (owner) localStorage.removeItem(nameOf(key))
  else delete memory[key]
}

const read = () => {
  try {
    const list = JSON.parse(get(KEY))
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}
const write = (list) => set(KEY, JSON.stringify(list))

export const sessionStorageAdapter = {
  getOwner: () => owner,
  // `email`: the account to save for, or null for nobody.
  setOwner(email) {
    owner = email || null
    memory = {}
    if (!owner) return
    // Sessions saved before accounts go to the first one that logs in here.
    for (const key of KEYS) {
      const old = localStorage.getItem(key)
      if (old === null) continue
      if (get(key) === null) set(key, old)
      localStorage.removeItem(key)
    }
  },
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
    drop(KEY)
  },
  // Whether the reader wants sessions at all.
  async getEnabled() {
    return get(OFF) !== "1"
  },
  async setEnabled(enabled) {
    if (enabled) drop(OFF)
    else set(OFF, "1")
  },
  // Calls back when another browser tab changed something.
  onChange(callback) {
    const listener = ({ key }) =>
      owner && (key === null || KEYS.some((name) => nameOf(name) === key)) && callback()
    window.addEventListener("storage", listener)
    return () => window.removeEventListener("storage", listener)
  },
  // Which session is open on this device.
  async getActive() {
    return get(ACTIVE)
  },
  async setActive(id) {
    if (id) set(ACTIVE, id)
    else drop(ACTIVE)
  },
}
