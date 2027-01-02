const section = document.querySelector('[data-recording]')
if (section) {
  const audio = section.querySelector('audio')
  const tracks = [...section.querySelectorAll('[data-track]')]
  const title = section.querySelector('[data-track-title]')
  const error = section.querySelector('[data-play-error]')
  let current = 0
  function select(index, play = true) {
    tracks[current].setAttribute('aria-current', 'false')
    current = index
    tracks[index].setAttribute('aria-current', 'true')
    title.textContent = tracks[index].textContent
    error.hidden = true
    audio.src = tracks[index].href
    if (!play) return
    audio.play().catch(reason => {
      if (current === index && reason.name !== 'AbortError') error.hidden = false
    })
  }
  // A guide can cue the relevant commentary. Playback always waits for the reader.
  const linked = tracks.findIndex(track => '#' + track.parentElement.id === location.hash)
  if (linked >= 0) select(linked, false)
  tracks.forEach((track, index) => track.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    select(index)
  }))
  audio.addEventListener('error', () => { error.hidden = false })
  audio.addEventListener('playing', () => { error.hidden = true })
  audio.addEventListener('ended', () => { if (current + 1 < tracks.length) select(current + 1) })
}
