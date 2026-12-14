import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isSlugConflictError, SlugConflictError } from "@/lib/slug";
import { supabase } from "@/integrations/supabase/client";
import { festivalsKeys } from "./types";

async function createFestival(festivalData: {
  name: string;
  slug: string;
  description?: string;
  published?: boolean;
  logo_url?: string | null;
  timezone?: string;
  day_end_hour?: number;
}) {
  const { data, error } = await supabase
    .from("festivals")
    .insert(festivalData)
    .select()
    .single();

  if (error) {
    if (isSlugConflictError(error)) throw new SlugConflictError();
    throw error;
  }
  return data;
}

export function useCreateFestivalMutation() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: createFestival,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: festivalsKeys.root() });
      toast({
        title: "Success",
        description: "Festival created successfully",
      });
    },
    onError: (error, variables) => {
      console.error("Error creating festival:", error);
      toast({
        title: "Error",
        description:
          error instanceof SlugConflictError
            ? `A festival with the slug "${variables.slug}" already exists. Choose a different slug.`
            : "Failed to create festival",
        variant: "destructive",
      });
    },
  });
}
