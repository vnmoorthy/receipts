// Photon iMessage sidecar: `node send.mjs <phone-or-email> <text>`
// Requires macOS, Messages signed in, and Full Disk Access for the terminal running Receipts.
import { IMessageSDK } from '@photon-ai/imessage-kit'
const [to, ...rest] = process.argv.slice(2)
const sdk = new IMessageSDK()
try {
  await sdk.send({ to, text: rest.join(' ') })
} catch (e) {
  console.error('imessage send failed:', e?.message || e)
  process.exitCode = 1
} finally {
  await sdk.close?.()
}
