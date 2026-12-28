import { useForm } from "react-hook-form";
// Removed unused useState import
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCreateGroupMutation } from "@/api/groups/useCreateGroup";
import { DUPLICATE_GROUP_NAME_MESSAGE } from "@/api/groups/duplicateGroupName";
import { GroupNameField } from "./GroupNameField";
import type { CreateGroupFormData } from "./createGroupFormData";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Users } from "lucide-react";

interface CreateGroupDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onGroupCreated: (groupSlug: string) => void;
}

export function CreateGroupDialog({
  isOpen,
  onOpenChange,
  onGroupCreated,
}: CreateGroupDialogProps) {
  const { user } = useAuth();
  const createGroupMutation = useCreateGroupMutation();
  // No local creating state needed; use createGroupMutation.isLoading
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateGroupFormData>();

  function onSubmit(data: CreateGroupFormData) {
    if (!user?.id) return;
    createGroupMutation.mutate(
      {
        name: data.name.trim(),
        description: data.description.trim() || undefined,
        userId: user.id,
      },
      {
        onSuccess: (group) => {
          if (group && group.slug) {
            reset();
            onOpenChange(false);
            onGroupCreated(group.slug);
          }
        },
        onError: (error) => {
          if (error.message === DUPLICATE_GROUP_NAME_MESSAGE) {
            setError("name", { message: error.message });
          }
        },
      },
    );
  }

  function handleOpenChange(open: boolean) {
    if (!open) {
      reset(); // Clear form when closing
    }
    onOpenChange(open);
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Users className="h-5 w-5" />
            <span>Create New Group</span>
          </DialogTitle>
          <DialogDescription>
            Create a group to share and compare votes with friends
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <GroupNameField
            userId={user?.id}
            register={register}
            error={errors.name}
          />

          <div>
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              placeholder="What's this group for?"
              rows={3}
              {...register("description")}
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting || createGroupMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || createGroupMutation.isPending}
            >
              {isSubmitting || createGroupMutation.isPending
                ? "Creating..."
                : "Create Group"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
