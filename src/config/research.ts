export interface ResearchReference {
  title: string;
  authors: string;
  year: number;
  url: string;
  note: string;
}

/**
 * Verified references only. Leave empty until each entry has been read and
 * checked. Never add a reference from memory.
 */
export const researchReferences: ResearchReference[] = [];
