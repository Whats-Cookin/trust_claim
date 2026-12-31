// IMPORTANT API DESIGN NOTES - READ THIS FIRST!
// =============================================
//
// ID vs URI Usage:
// ----------------
// 1. **ALWAYS USE NUMERIC IDs** for all main API endpoints
//    - /api/graph/{id} - Use claim ID (number), NOT URI
//    - /api/claims/{id} - Use claim ID (number), NOT URI
//    - /api/reports/claim/{id} - Use claim ID (number), NOT URI
//
// 2. **URIs are only used at the database level** for Claims
//    - Claims have subject/object as URIs for linked data semantics
//    - But the API should work with numeric IDs for simplicity
//
// 3. **Nodes and Edges already have numeric IDs**
//    - Always reference them by their ID field
//    - The nodeUri is just data, not the primary identifier
//
// THIS HAS BROKEN TWICE - DON'T USE URIs IN API PATHS!
// =====================================================

import axios from '../axiosInstance'
import type {
  Claim,
  FeedResponse,
  GraphResponse,
  Credential,
  ValidationRequest,
  ClaimReportResponse,
  EntityReport
} from './types'

// Claims API - USE NUMERIC IDs
export const createClaim = (data: any) => axios.post<{ claim: Claim }>('/api/claims', data)

export const getClaim = (id: string | number) => axios.get<{ claim: Claim }>(`/api/claims/${id}`)
/** The same for whoever holds the key it was signed with. */
export const getOwnClaim = (id: string | number, key: string) =>
  axios.get<{ claim: Claim }>(`/api/claims/${id}`, { headers: { 'x-lt-request-key': key } })

export const getClaimsBySubject = (uri: string) =>
  axios.get<{ claims: Claim[] }>(`/api/claims/subject/${encodeURIComponent(uri)}`)

// Feed API
export const getFeed = (params?: { limit?: number; search?: string; page?: number }) =>
  axios.get<FeedResponse>('/api/feed', {
    params,
    timeout: 60000
  })

export const getFeedByEntity = (
  entityType: string,
  params?: {
    limit?: number
    nextPage?: string
  }
) => axios.get<FeedResponse>(`/api/feed/entity/${entityType}`, { params })

export const getTrending = (limit: number = 10) =>
  axios.get<{ topics: Array<{ topic: string; count: number; trend: string }> }>('/api/feed/trending', {
    params: { limit }
  })

// Graph API - USE NUMERIC IDs
export const getGraph = (claimId: string | number) => {
  // ALWAYS use numeric ID, not URI!
  return axios.get<GraphResponse>(`/api/graph/${claimId}`)
}

// For node expansion - matches what main branch uses
export const getNode = (nodeId: string | number, page?: number, limit?: number) => {
  const params: any = {}
  if (page) params.page = page
  if (limit) params.limit = limit
  return axios.get<any>(`/api/node/${nodeId}`, { params })
}

export const getNodeNeighbors = (nodeId: string | number, page: number = 1, limit: number = 5) =>
  axios.get<any>(`/api/node/${nodeId}/expand`, {
    params: { page, limit }
  })

// Reports API - USE NUMERIC IDs
export const getClaimReport = (claimId: string | number) =>
  axios.get<ClaimReportResponse>(`/api/reports/claim/${claimId}`)

export const submitValidation = (claimId: string | number, validation: ValidationRequest) =>
  axios.post<{ message: string; validationId: number }>(`/api/reports/claim/${claimId}/validate`, validation)

export const getEntityReport = (uri: string) =>
  axios.get<EntityReport>(`/api/reports/entity/${encodeURIComponent(uri)}`)

// Credentials API
export const submitCredential = (credential: any) =>
  axios.post<{ message: string; claimId: number; credentialUri: string }>('/api/credentials', credential)

export const getCredential = (uri: string) =>
  axios.get<{ credential: Credential }>(`/api/credentials/${encodeURIComponent(uri)}`)

// Claims this signed-in user issued, for the "your recommendations" page.
export const getMyClaims = () => axios.get<{ claims: any[] }>('/api/my/claims')

export const deleteClaim = (id: string | number) => axios.delete(`/api/claims/${id}`)

/** The account an unsigned claim can be signed with, when the signed-in person made it. */
export const accountToSign = (id: string | number) =>
  axios.get<{ account: string | null }>(`/api/claims/${id}/sign`).then(res => res.data.account)
export const signOwnClaim = (id: string | number) => axios.post(`/api/claims/${id}/sign`)
