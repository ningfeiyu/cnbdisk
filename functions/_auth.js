// 共享的签名工具：用 UPLOAD_PASSWORD 作为 HMAC 密钥，签发/校验登录 cookie
const COOKIE = 'cnb_auth'
const MAX_AGE = 60 * 60 * 24 * 30 // 30 天

async function hmac(secret, msg) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}

export async function makeAuthCookie(secret) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE
  const sig = await hmac(secret, 'cnb:' + exp)
  return `${COOKIE}=${exp}.${sig}; Max-Age=${MAX_AGE}; Path=/; HttpOnly; Secure; SameSite=Lax`
}

export async function isAuthed(request, secret) {
  if (!secret) return false
  const m = (request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]+)'))
  if (!m) return false
  const [exp, sig] = m[1].split('.')
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false
  return safeEqual(sig, await hmac(secret, 'cnb:' + exp))
}

export { safeEqual }
