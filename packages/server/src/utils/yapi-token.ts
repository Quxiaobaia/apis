/**
 * YApi 项目 Token 加密工具
 * 100% 对齐 YApi server/utils/token.js
 *
 * 用于 Open API 的 Token 认证：AES-192 加密 uid|projectToken 格式
 */
import crypto from 'crypto';

// 对齐 YApi: yapi.WEBCONFIG.passsalt || 'abcde'
const DEFAULT_SALT = 'abcde';

/**
 * AES-192 加密
 * 对齐 YApi token.js aseEncode()
 *
 * 注意：使用废弃的 createCipher API 以匹配 YApi 的加密结果
 */
function aseEncode(data: string, password: string): string {
  // @ts-expect-error - 使用废弃 API 对齐 YApi 加密行为
  const cipher = crypto.createCipher('aes192', password);
  let crypted = cipher.update(data, 'utf-8', 'hex');
  crypted += cipher.final('hex');
  return crypted;
}

/**
 * AES-192 解密
 * 对齐 YApi token.js aseDecode()
 *
 * 注意：使用废弃的 createDecipher API 以匹配 YApi 的解密行为
 */
function aseDecode(data: string, password: string): string {
  // @ts-expect-error - 使用废弃 API 对齐 YApi 解密行为
  const decipher = crypto.createDecipher('aes192', password);
  let decrypted = decipher.update(data, 'hex', 'utf-8');
  decrypted += decipher.final('utf-8');
  return decrypted;
}

/**
 * 加密 Token（用于输出给用户）
 * 对齐 YApi token.js getToken()
 *
 * @param token 项目 token
 * @param uid 用户 uid
 * @param passsalt AES 密钥，默认 'abcde'
 * @returns AES-192 加密后的 base64 token
 */
export function getToken(token: string, uid: string | number, passsalt?: string): string {
  if (!token) throw new Error('token 不能为空');
  const salt = passsalt || DEFAULT_SALT;
  return aseEncode(uid + '|' + token, salt);
}

/**
 * 解析 Token
 * 对齐 YApi token.js parseToken()
 *
 * @param token AES-192 加密的 token 字符串
 * @param passsalt AES 密钥，默认 'abcde'
 * @returns { uid, projectToken } 或 false（解析失败）
 */
export function parseToken(
  token: string,
  passsalt?: string,
): { uid: string; projectToken: string } | false {
  if (!token) throw new Error('token 不能为空');
  const salt = passsalt || DEFAULT_SALT;
  let tokens: string;
  try {
    tokens = aseDecode(token, salt);
  } catch (e) {
    return false;
  }
  if (tokens && typeof tokens === 'string' && tokens.indexOf('|') > 0) {
    const parts = tokens.split('|');
    return {
      uid: parts[0],
      projectToken: parts[1],
    };
  }
  return false;
}
