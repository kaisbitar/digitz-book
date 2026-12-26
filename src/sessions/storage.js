// Where study sessions are kept. Today: this browser. A server can take its place
// later by offering the same functions; everything else goes through them.
const KEY = "RusulSessions"
const ACTIVE = "RusulSessionActive"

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
  // Which session is open on this device.
  async getActive() {
    return localStorage.getItem(ACTIVE)
  },
  async setActive(id) {
    if (id) localStorage.setItem(ACTIVE, id)
    else localStorage.removeItem(ACTIVE)
  },
}
