import { useQuery } from "@tanstack/react-query";
import type { FieldError, UseFormRegister } from "react-hook-form";
import {
  DUPLICATE_GROUP_NAME_MESSAGE,
  normalizeGroupName,
} from "@/api/groups/duplicateGroupName";
import { myGroupsQuery } from "@/api/groups/useMyGroups";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface CreateGroupFormData {
  name: string;
  description: string;
}

interface GroupNameFieldProps {
  userId: string | undefined;
  register: UseFormRegister<CreateGroupFormData>;
  error: FieldError | undefined;
}

export function GroupNameField({
  userId,
  register,
  error,
}: GroupNameFieldProps) {
  const myGroups = useQuery({
    ...myGroupsQuery(userId ?? ""),
    enabled: !!userId,
  });

  return (
    <div>
      <Label htmlFor="name">Group Name</Label>
      <Input
        id="name"
        placeholder="e.g., Festival Squad, Close Friends, Work Colleagues"
        {...register("name", {
          required: "Group name is required",
          validate: isUnusedName,
        })}
      />
      {error && (
        <p className="text-destructive text-sm mt-1">{error.message}</p>
      )}
    </div>
  );

  function isUnusedName(name: string) {
    const isTaken = myGroups.data?.some(
      (group) =>
        group.is_creator &&
        normalizeGroupName(group.name) === normalizeGroupName(name),
    );
    return isTaken ? DUPLICATE_GROUP_NAME_MESSAGE : true;
  }
}
