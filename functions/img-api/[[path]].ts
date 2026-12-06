import { getBucket, getExt, safeDecode, MIME, INLINE_DOC } from '../_media.js'

const SKIP_HEADERS = ['content-encoding', 'transfer-encoding', 'connection', 'keep-alive', 'content-disposition', 'content-security-policy', 'set-cookie']

function jsonErr(status: number, msg: string) {
  return new Response(JSON.stringify({ error: msg }), {
    status,
    headers: { 'content-type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  })
}

export async function onRequest(context: any) {
  const { request, env } = context

  // 用原始（未解码）路径转发给 CNB，避免二次编码问题；解码后的名字仅用于判断类型/下载名
  const url = new URL(request.url)
  const rawPath = url.pathname.slice('/img-api/'.length)
  if (!rawPath) return jsonErr(400, 'No path provided')
  const decodedPath = safeDecode(rawPath)
  const ext = getExt(decodedPath)

  const reqHeaders: Record<string, string> = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36',
    Referer: 'https://cnb.cool/',
    Origin: 'https://cnb.cool',
    Accept: '*/*',
  }
  const range = request.headers.get('range')
  if (range) reqHeaders['Range'] = range

  const first = getBucket(decodedPath)
  const second = first === 'imgs' ? 'files' : 'imgs'

  try {
    // 先按后缀猜桶，404 再试另一个桶（兼容旧数据）
    let resp = await fetch(`https://cnb.cool/${env.SLUG_IMG}/-/${first}/${rawPath}`, { method: 'GET', headers: reqHeaders })
    if (resp.status === 404) {
      resp.body?.cancel()
      resp = await fetch(`https://cnb.cool/${env.SLUG_IMG}/-/${second}/${rawPath}`, { method: 'GET', headers: reqHeaders })
    }

    const headers = new Headers()
    for (const [k, v] of resp.headers.entries()) {
      if (!SKIP_HEADERS.includes(k.toLowerCase())) headers.set(k, v)
    }
    headers.set('Access-Control-Allow-Origin', '*')
    headers.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS')
    headers.set('Access-Control-Allow-Headers', 'Range, Content-Type')
    headers.set('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges')
    headers.set('Cache-Control', 'public, max-age=31536000')
    headers.set('X-Content-Type-Options', 'nosniff')

    // 内容类型与展示策略
    const fileName = (decodedPath.split('/').pop() || 'file').replace(/^[a-z0-9]{8,16}~/, '')
    const asciiName = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_')
    const disp = (kind: 'inline' | 'attachment') =>
      `${kind}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`

    if (MIME[ext]) {
      // 图片 / 音视频：内联展示
      headers.set('Content-Type', MIME[ext])
      if (ext === 'svg') headers.set('Content-Security-Policy', 'sandbox; default-src \'none\'; style-src \'unsafe-inline\'')
      if (url.searchParams.get('download') === '1') headers.set('Content-Disposition', disp('attachment'))
    } else if (INLINE_DOC[ext] && url.searchParams.get('download') !== '1') {
      // pdf / 纯文本：可在浏览器内预览
      headers.set('Content-Type', INLINE_DOC[ext])
      headers.set('Content-Disposition', disp('inline'))
    } else {
      // 其他任意文件：强制下载，防止 html/js 等在本站域名下被执行
      headers.set('Content-Type', 'application/octet-stream')
      headers.set('Content-Disposition', disp('attachment'))
    }

    return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers })
  } catch (e: any) {
    return jsonErr(502, e?.message || String(e))
  }
}
