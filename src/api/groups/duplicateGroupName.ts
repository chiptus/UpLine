export const DUPLICATE_GROUP_NAME_MESSAGE =
  "You already have a group with this name";

/** Mirrors the `groups_creator_name_unique` index. */
export function normalizeGroupName(name: string) {
  return name.trim().toLowerCase();
}

export function isDuplicateGroupNameError(error: {
  code?: string;
  message: string;
}) {
  return (
    error.code === "23505" &&
    error.message.includes("groups_creator_name_unique")
  );
}
