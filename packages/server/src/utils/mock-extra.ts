/**
 * Mock.js 变量替换增强
 * 移植自 YApi common/mock-extra.js
 *
 * 支持 ${query.name} / ${body.xxx} / ${params.xxx} 变量引用
 * 支持 key|regexp 过滤器
 */
import Mock from 'mockjs';

// 扩展 Mock.Random — 添加时间戳生成
Mock.Random.extend({
  timestamp() {
    const time = String(Date.now());
    return Number(time.substring(0, time.length - 3));
  },
});

// 匹配 ${xxx.yyy} 模板变量
const STR_REGEX = /\${([a-zA-Z]+)\.?([a-zA-Z0-9_.]*)\}/i;
const VAR_SPLIT = '.';
const MOCK_SPLIT = '|';

/**
 * 递归遍历 JSON 对象，处理变量替换和过滤器
 * 从 YApi mock-extra.js 移植，逻辑 100% 一致
 */
function mock(mockJSON: any, context?: Record<string, any>): any {
  context = context || {};
  const filtersMap: Record<string, (item: string) => any> = {
    regexp: handleRegexp,
  };

  if (!mockJSON || typeof mockJSON !== 'object') {
    return mockJSON;
  }

  return parse(mockJSON);

  function parse(p: any, c?: any): any {
    if (!c) {
      c = Array.isArray(p) ? [] : {};
    }

    for (const i in p) {
      if (!Object.prototype.hasOwnProperty.call(p, i)) {
        continue;
      }
      if (p[i] && typeof p[i] === 'object') {
        c[i] = Array.isArray(p[i]) ? [] : {};
        parse(p[i], c[i]);
      } else if (p[i] && typeof p[i] === 'string') {
        p[i] = handleStr(p[i]);
        const filters = i.split(MOCK_SPLIT);
        const newFilters = [].concat(filters);
        c[i] = p[i];
        if (filters.length > 1) {
          for (let f = 1, l = filters.length, index; f < l; f++) {
            filters[f] = filters[f].toLowerCase();
            if (filters[f] in filtersMap) {
              index = newFilters.indexOf(filters[f]);
              if (index !== -1) {
                newFilters.splice(index, 1);
              }
              delete c[i];
              c[newFilters.join(MOCK_SPLIT)] = filtersMap[filters[f]].call(p, p[i]);
            }
          }
        }
      } else {
        c[i] = p[i];
      }
    }
    return c;
  }

  function handleRegexp(item: string) {
    return new RegExp(item);
  }

  /**
   * 处理 ${query.name} / ${body.xxx} 变量替换
   */
  function handleStr(str: string): string {
    if (
      typeof str !== 'string' ||
      str.indexOf('{') === -1 ||
      str.indexOf('}') === -1 ||
      str.indexOf('$') === -1
    ) {
      return str;
    }

    const matchs = str.match(STR_REGEX);
    if (matchs) {
      let name = matchs[1] + (matchs[2] ? '.' + matchs[2] : '');
      if (!name) return str;
      const names = name.split(VAR_SPLIT);
      let data: any = context;

      if (typeof context[names[0]] === 'undefined') {
        return str;
      }
      for (const n of names) {
        if (data === '') return '';
        if (n in data) {
          data = data[n];
        } else {
          data = '';
        }
      }
      return data;
    }
    return str;
  }
}

export default mock;
export { Mock };
