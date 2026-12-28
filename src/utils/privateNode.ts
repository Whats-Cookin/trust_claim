/**
 * The address a private node has for everyone: the graph, with the node in it greyed out
 * (trust_claim_backend src/lib/shown.ts greyUri).
 */
export const isPrivateNode = (uri?: string | null): boolean => /\/explore\/node-\d+$/.test(uri ?? '')
