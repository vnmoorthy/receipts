// Receipts × Photon iMessage sidecar.
//  - POST http://127.0.0.1:8788/send {text}  → sends an iMessage to MY_PHONE
//  - GET  http://127.0.0.1:8788/health
//  - watches chat.db for your replies from MY_PHONE ("YES", "NO", "cancel my gym")
//    and forwards them to the Receipts backend (POST /api/imessage/inbound).
// Requires macOS, Messages signed in to iMessage, and Full Disk Access for the
// app that launches Receipts (Terminal / iTerm / Claude).
import http from 'node:http'
import { execFile } from 'node:child_process'
import { IMessageSDK } from '@photon-ai/imessage-kit'

const PHONE = process.env.MY_PHONE
const BACKEND = process.env.RECEIPTS_BACKEND || 'http://127.0.0.1:8787'
const PORT = Number(process.env.IMESSAGE_SIDECAR_PORT || 8788)
const MARK = '🧾'
if (!PHONE) { console.error('MY_PHONE not set'); process.exit(1) }

const digits = (s) => String(s || '').replace(/[^\d]/g, '').slice(-10)
const me = PHONE.includes('@') ? PHONE.toLowerCase() : digits(PHONE)
const isMine = (handle) => {
  if (!handle) return false
  return PHONE.includes('@') ? String(handle).toLowerCase().includes(me) : digits(handle) === me
}

const seen = new Set()
let watching = false
let lastError = null
let sdk = null
try {
  sdk = new IMessageSDK()
} catch (e) {
  lastError = `chat.db unavailable (grant Full Disk Access): ${e?.code || e?.message || e}`
  console.error('[imessage]', lastError)
}

// Send without chat.db access: AppleScript to Messages.app (needs only Automation permission).
const osaSend = (to, text) => new Promise((resolve, reject) => {
  const script = `on run argv
  tell application "Messages"
    set svc to 1st account whose service type = iMessage
    send (item 2 of argv) to participant (item 1 of argv) of svc
  end tell
end run`
  execFile('osascript', ['-e', script, to, text], (err, _o, stderr) => err ? reject(new Error(stderr || err.message)) : resolve())
})
const sendText = (text) => sdk ? sdk.send({ to: PHONE, text }) : osaSend(PHONE, text)

async function forward(msg) {
  const key = msg.id ?? msg.guid ?? `${msg.chatId}:${msg.text}:${msg.date}`
  if (seen.has(key)) return
  seen.add(key)
  const text = (msg.text || '').trim()
  if (!text || text.startsWith(MARK)) return            // ignore the agent's own sends
  if (!isMine(msg.participant) && !isMine(msg.chatId)) return
  try {
    const r = await fetch(`${BACKEND}/api/imessage/inbound`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }),
    })
    console.log(`[imessage] inbound "${text}" → ${r.status}`)
  } catch (e) {
    console.error('[imessage] forward failed', e?.message || e)
  }
}

if (sdk) try {
  await sdk.startWatching({
    onDirectMessage: forward,
    onFromMeMessage: forward,   // texting your own number: replies typed on your phone are "from me"
    onError: (e) => { lastError = String(e?.message || e); console.error('[imessage] watch error', lastError) },
  })
  watching = true
  console.log(`[imessage] watching replies from ${PHONE}`)
} catch (e) {
  lastError = String(e?.message || e)
  console.error('[imessage] cannot watch chat.db (grant Full Disk Access):', lastError)
}

http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' })
    return res.end(JSON.stringify({ ok: true, watching, lastError, to: PHONE }))
  }
  if (req.method === 'POST' && req.url === '/send') {
    let body = ''
    req.on('data', (c) => (body += c))
    req.on('end', async () => {
      try {
        const { text } = JSON.parse(body || '{}')
        await sendText(`${MARK} ${text}`)
        res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"ok":true}')
      } catch (e) {
        lastError = String(e?.message || e)
        console.error('[imessage] send failed', lastError)
        res.writeHead(500, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: lastError }))
      }
    })
    return
  }
  res.writeHead(404); res.end()
}).listen(PORT, '127.0.0.1', () => console.log(`[imessage] sidecar on 127.0.0.1:${PORT}`))

const stop = async () => { try { await sdk?.stopWatching?.(); await sdk?.close?.() } finally { process.exit(0) } }
process.on('SIGTERM', stop); process.on('SIGINT', stop)
