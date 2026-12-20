// One function per API route, so pages don't build URLs themselves
import api from './api';

export const listDecisions = async (params) => (await api.get('/decisions', { params })).data;

export const getDecision = async (id) => (await api.get(`/decisions/${id}`)).data.data;

export const createDecision = async (body) => (await api.post('/decisions', body)).data.data;

export const updateDecision = async (id, body) => (await api.put(`/decisions/${id}`, body)).data.data;

export const deleteDecision = (id) => api.delete(`/decisions/${id}`);

export const changeStatus = (id, status) => api.patch(`/decisions/${id}/status`, { status });

export const supersedeDecision = (id, newDecisionId) =>
  api.post(`/decisions/${id}/supersede`, { newDecisionId });

export const relateDecision = (id, otherDecisionId) =>
  api.post(`/decisions/${id}/relate`, { otherDecisionId });

// The API returns at most 50 per request, so keep asking until the last page
export const listAllDecisions = async (params = {}) => {
  const all = [];
  let page = 1;
  let totalPages = 1;
  do {
    const result = await listDecisions({ ...params, page, limit: 50 });
    all.push(...result.data);
    totalPages = result.totalPages;
    page += 1;
  } while (page <= totalPages);
  return all;
};
