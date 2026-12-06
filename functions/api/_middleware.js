import { isAuthed } from '../_auth.js'

// 除登录接口外，所有 /api/* 都必须带有效登录 cookie
// （原版这些接口无鉴权，任何人都能上传/列出/删除，put 接口还是开放代理）
export async function onRequest(context) {
  const { request, env, next } = context
  const path = new URL(request.url).pathname
  if (path === '/api/auth/verify') return next()

  if (!(await isAuthed(request, env.UPLOAD_PASSWORD))) {
    return new Response(JSON.stringify({ code: 401, msg: 'unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    })
  }
  return next()
}
