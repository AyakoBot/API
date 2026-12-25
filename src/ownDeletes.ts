const limit = 1000;
const deleted = new Set<string>();

export const rememberDelete = (messageId: string): void => {
 deleted.add(messageId);
 if (deleted.size > limit) deleted.delete([...deleted][0]);
};

export const deletedByUs = (messageId: string): boolean => deleted.has(messageId);
