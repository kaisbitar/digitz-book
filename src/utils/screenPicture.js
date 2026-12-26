// A picture of the screen, for a report. The browser asks the reader first, each time.
// Every picture is drawn anew: what a file says of its place and time stays behind.
const LONGEST = 1800
const PATIENCE = 6000 // milliseconds until a screen that shows nothing is given up
const MOST_BYTES = 2.8 * 1024 * 1024 // the server takes 3 MB

export const canTakePicture = () => !!navigator.mediaDevices?.getDisplayMedia

const toJpeg = async (source, width, height) => {
  const scale = Math.min(1, LONGEST / Math.max(width, height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const context = canvas.getContext("2d")
  context.fillStyle = "#fff"
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(source, 0, 0, canvas.width, canvas.height)
  for (const quality of [0.88, 0.7, 0.5]) {
    const blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", quality))
    if (blob && blob.size <= MOST_BYTES) return blob
  }
  throw new Error("unreadable")
}

// `hide` clears the way before the picture is taken. Null when the reader said no.
export const takePicture = async (hide) => {
  let stream
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { displaySurface: "browser" },
      audio: false,
      preferCurrentTab: true,
      selfBrowserSurface: "include",
    })
  } catch (error) {
    if (error.name === "NotAllowedError") return null
    throw new Error("unreadable")
  }
  try {
    await hide?.()
    const video = document.createElement("video")
    video.srcObject = stream
    video.muted = true
    const [track] = stream.getVideoTracks()
    // Sharing stopped, or a window that is minimised: then no picture ever comes.
    await Promise.race([
      video.play(),
      new Promise((_, fail) => {
        track.addEventListener("ended", () => fail(new Error("unreadable")))
        setTimeout(() => fail(new Error("unreadable")), PATIENCE)
      }),
    ])
    // The first pictures can still show what was just hidden.
    await new Promise((done) => setTimeout(done, 400))
    if (!video.videoWidth) throw new Error("unreadable")
    return await toJpeg(video, video.videoWidth, video.videoHeight)
  } finally {
    stream.getTracks().forEach((track) => track.stop())
  }
}

export const pictureFrom = async (file) => {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return await toJpeg(image, image.naturalWidth, image.naturalHeight)
  } catch {
    throw new Error("unreadable")
  } finally {
    URL.revokeObjectURL(url)
  }
}
