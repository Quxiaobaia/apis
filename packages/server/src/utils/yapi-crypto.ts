/**
 * YApi 鍔犲瘑宸ュ叿鍑芥暟
 * 100% 瀵归綈 YApi server/utils/commons.js
 */
import sha1 from 'sha1';

/**
 * 瀵嗙爜鍝堝笇鍑芥暟
 * 绠楁硶: SHA1(password + SHA1(passsalt))
 * 瀵归綈 YApi commons.generatePassword()
 *
 * @param password 鏄庢枃瀵嗙爜
 * @param passsalt 瀵嗙爜鐩愬€? */
export function generatePassword(password: string, passsalt: string): string {
  return sha1(password + sha1(passsalt));
}

/**
 * 鐢熸垚闅忔満瀛楃涓? * 瀵归綈 YApi commons.randStr()
 */
export function randStr(): string {
  return Math.random()
    .toString(36)
    .substring(2);
}

/**
 * 鑾峰彇褰撳墠 Unix 鏃堕棿鎴筹紙绉掞級
 * 瀵归綈 YApi commons.time()
 */
export function yapiTime(): number {
  return Math.floor(Date.parse(new Date().toString()) / 1000);
}

/**
 * 璁＄畻 Cookie 杩囨湡鏃ユ湡
 * 瀵归綈 YApi commons.expireDate()
 *
 * @param day 澶╂暟
 */
export function expireDate(day: number): Date {
  const date = new Date();
  date.setTime(date.getTime() + day * 86400000);
  return date;
}
