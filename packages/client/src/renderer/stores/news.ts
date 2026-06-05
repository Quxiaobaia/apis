/**
 * News / Activity log store
 */
import { create } from 'zustand';
import { newsApi } from '../services/news';
import type { YApiLog } from '@apis/shared';

interface NewsState {
  newsData: { list: YApiLog[]; total: number };
  curpage: number;

  fetchNewsData: (
    typeid: number,
    type: string,
    page?: number,
    limit?: number,
    selectValue?: string,
  ) => Promise<void>;
}

export const useNewsStore = create<NewsState>()((set) => ({
  newsData: { list: [], total: 0 },
  curpage: 1,

  fetchNewsData: async (typeid, type, page = 1, limit = 10, selectValue) => {
    const res = await newsApi.getList(typeid, type, page, limit, selectValue);
    set({
      newsData: {
        list: res.data?.list || [],
        total: res.data?.total || 0,
      },
      curpage: page,
    });
  },
}));
