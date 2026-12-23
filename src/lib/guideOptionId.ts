/** ID pilihan Ariya di database. ID di src/content/guide.ts hanya unik di dalam kategorinya. */
export const guideOptionId = (categoryId: string, optionId: string) => `${categoryId}.${optionId}`;
