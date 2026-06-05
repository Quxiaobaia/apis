/**
 * YApi LDAP 宸ュ叿
 * 100% 瀵归綈 YApi server/utils/ldap.js
 *
 * 璇存槑锛歀DAP 妯″潡涓哄彲閫夊姛鑳斤紝閫氳繃 process.env.LDAP_ENABLE 鎺у埗
 */
import ldap from 'ldapjs';

interface LdapConfig {
  server: string;
  baseDn: string;
  bindPassword?: string;
  searchDn: string;
  searchStandard: string;
  emailKey?: string;
  usernameKey?: string;
  emailPostfix?: string;
}

interface LdapResult {
  type: boolean;
  message: string;
  info?: any;
}

export function ldapQuery(username: string, password: string): Promise<LdapResult> {
  const ldapConfig: LdapConfig = {
    server: process.env.LDAP_SERVER || '',
    baseDn: process.env.LDAP_BASE_DN || '',
    bindPassword: process.env.LDAP_BIND_PASSWORD,
    searchDn: process.env.LDAP_SEARCH_DN || '',
    searchStandard: process.env.LDAP_SEARCH_STANDARD || 'cn',
  };

  // LDAP 鏌ヨ
  return new Promise((resolve, reject) => {
    const client = ldap.createClient({ url: ldapConfig.server });

    client.once('error', (err: Error) => {
      reject({ type: false, message: `once: ${err.message}` });
    });

    const ldapSearch = (err: Error | null, search: any) => {
      const users: any[] = [];
      if (err) {
        reject({ type: false, message: `ldapSearch: ${err.message}` });
        return;
      }

      search.on('searchEntry', (entry: any) => {
        if (entry) {
          users.push(entry.object);
        }
      });

      search.on('error', (e: Error) => {
        reject({ type: false, message: `searchErr: ${e.message}` });
      });

      search.on('searchReference', (referral: any) => {
        // 瀵归綈 YApi锛氫粎 log
        console.log('referral: ' + referral.uris.join());
      });

      search.on('end', () => {
        if (users.length > 0) {
          client.bind(users[0].dn, password, (e: Error | null) => {
            if (e) {
              reject({ type: false, message: `鐢ㄦ埛鍚嶆垨瀵嗙爜涓嶆纭? ${e.message}` });
            } else {
              resolve({
                type: true,
                message: '楠岃瘉鎴愬姛',
                info: users[0],
              });
            }
            client.unbind();
          });
        } else {
          reject({ type: false, message: '鐢ㄦ埛鍚嶄笉瀛樺湪' });
          client.unbind();
        }
      });
    };

    // 缁戝畾绠＄悊鍛樿处鍙凤紙濡傛灉鏈夛級
    new Promise<void>((resolveBind, rejectBind) => {
      if (ldapConfig.bindPassword) {
        client.bind(ldapConfig.baseDn, ldapConfig.bindPassword, (err: Error | null) => {
          if (err) {
            rejectBind(new Error(`LDAP server缁戝畾澶辫触: ${err.message}`));
            return;
          }
          resolveBind();
        });
      } else {
        resolveBind();
      }
    })
      .then(() => {
        const searchDn = ldapConfig.searchDn;
        const searchStandard = ldapConfig.searchStandard;
        let customFilter: string;

        if (/^(&|\|)/gi.test(searchStandard)) {
          customFilter = searchStandard.replace(/%s/g, username);
        } else {
          customFilter = `${searchStandard}=${username}`;
        }

        const opts = {
          filter: `(${customFilter})`,
          scope: 'sub' as const,
        };

        client.search(searchDn, opts, ldapSearch);
      })
      .catch((err: Error) => {
        reject({ type: false, message: err.message });
      });
  });
}
