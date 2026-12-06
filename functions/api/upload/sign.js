import { getBucket, getExt, sanitizeName } from '../../_media.js'

export async function onRequestGet(context) {
  const url = new URL(context.request.url)
  const fileName = url.searchParams.get('name') || ''
  const fileSize = parseInt(url.searchParams.get('size') || '', 10)

  if (!fileName || !fileSize) {
    return json({ code: 400, msg: 'missing name or size param' }, 400)
  }

  try {
    const result = await signUpload(context.env, { fileName, fileSize })
    return json({ code: 0, msg: 'ok', data: result })
  } catch (e) {
    const message = e && e.message ? e.message : 'unknown error'
    return json({ code: 500, msg: 'get upload signature failed', data: { message } }, 500)
  }
}

function randomId() {
  return (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).slice(0, 14)
}

async function requestSign(env, type, name, size) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 60000)
  try {
    return await fetch('https://api.cnb.cool/' + (env.SLUG_IMG || 'wujinpai/cnbimg') + '/-/upload/' + type, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: 'Bearer ' + (env.TOKEN_IMG || ''),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, size }),
    })
  } finally {
    clearTimeout(timeoutId)
  }
}

async function signUpload(env, { fileName, fileSize }) {
  const type = getBucket(fileName)
  const ext = getExt(fileName)

  // 1) 优先保留原文件名：<随机前缀>~<清洗后的原名>
  const keepName = randomId() + '~' + sanitizeName(fileName)
  let safeFileName = keepName
  let resp = await requestSign(env, type, safeFileName, fileSize)

  // 2) 若 CNB 拒绝该文件名，回退为纯 ASCII 随机名（展示名会丢失）
  if (!resp.ok && resp.status >= 400 && resp.status < 500) {
    safeFileName = ext ? randomId() + '.' + ext.replace(/[^a-z0-9]/g, '').slice(0, 10) : randomId()
    resp = await requestSign(env, type, safeFileName, fileSize)
  }

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '')
    throw new Error('get upload signature failed: ' + resp.status + ' ' + resp.statusText + ' ' + errText)
  }

  const result = await resp.json()
  return Object.assign({}, result, { safeFileName, bucket: type })
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}
